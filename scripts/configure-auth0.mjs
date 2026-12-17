import { generateKeyPairSync, privateDecrypt, constants } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const privateFile = resolve(root, 'runtime/auth0-transfer-private.pem');
const publicFile = resolve(root, 'runtime/auth0-transfer-public.txt');
if (process.argv[2] === 'init') {
  if (!existsSync(privateFile)) {
    const pair = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'der' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
    writeFileSync(privateFile, pair.privateKey, { mode: 0o600 });
    writeFileSync(publicFile, pair.publicKey.toString('base64'));
  }
  console.log(JSON.stringify({ publicKeySPKI: readFileSync(publicFile, 'utf8'), algorithm: 'RSA-OAEP SHA-256', destination: 'app/.env; private key remains in ignored runtime' }));
} else if (process.argv[2] === 'apply') {
  const secret = privateDecrypt({ key: readFileSync(privateFile), padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, Buffer.from(process.argv[3], 'base64')).toString('utf8');
  if (secret.length < 32 || secret.length > 128 || /[\r\n]/.test(secret)) throw new Error('Formato de credencial inesperado.');
  const values = { AUTH0_DOMAIN: 'dev-1lkfogcjjgvpum7e.us.auth0.com', AUTH0_CLIENT_ID: 'FQo1adgR0CHHiWGdEe2UlyXp4HdLGbz0', AUTH0_CLIENT_SECRET: secret, AUTH0_AUDIENCE: 'https://lumina-exam-api' };
  const envFile = resolve(root, 'app/.env');
  let contents = readFileSync(envFile, 'utf8');
  for (const [name, value] of Object.entries(values)) {
    const pattern = new RegExp('^' + name + '=.*$', 'm');
    contents = pattern.test(contents) ? contents.replace(pattern, () => name + '=' + value) : contents + '\n' + name + '=' + value;
  }
  writeFileSync(envFile, contents, { mode: 0o600 });
  unlinkSync(privateFile);
  writeFileSync(resolve(root, 'evidence/resultados/auth0-local-configuration.json'), JSON.stringify({ configuredAt: new Date().toISOString(), domain: values.AUTH0_DOMAIN, clientID: values.AUTH0_CLIENT_ID, audience: values.AUTH0_AUDIENCE, secretStoredPrivately: true, transfer: 'RSA-OAEP SHA-256; plaintext never printed; ephemeral private key removed' }, null, 2));
  console.log('Auth0 configurado en app/.env; credencial privada omitida y clave efímera retirada.');
} else throw new Error('Uso: init o apply <cifrado>');
