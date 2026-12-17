import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPair, SignJWT } from 'jose';
import { createJwtVerifier, permissionFor, safeClaims } from '../../src/auth.mjs';

let keys, verifier;
const config = { issuer: 'https://test.invalid/', audience: 'https://lumina-test-api' };
before(async () => { keys = await generateKeyPair('RS256'); verifier = createJwtVerifier(config, { key: keys.publicKey }); });
const issue = (claims = {}, { issuer = config.issuer, audience = config.audience, expiration = '5m' } = {}) => new SignJWT({ permissions: ['read:catalog'], ...claims }).setProtectedHeader({ alg: 'RS256', kid: 'test-key' }).setSubject('controlled|reader').setIssuer(issuer).setAudience(audience).setIssuedAt().setExpirationTime(expiration).sign(keys.privateKey);
test('JWT: valida una firma RSA y devuelve permisos confiables', async () => {
  const identity = await verifier.verify(await issue());
  assert.equal(identity.role, 'consulta'); assert.equal(identity.header.alg, 'RS256');
});
test('JWT: reconoce administración mediante permiso firmado', async () => {
  assert.equal((await verifier.verify(await issue({ permissions: ['read:catalog', 'write:catalog'] }))).role, 'administrador');
});
test('JWT: rechaza audiencia equivocada', async () => {
  await assert.rejects(() => issue({}, { audience: 'another-api' }).then(value => verifier.verify(value)), { status: 401 });
});
test('JWT: rechaza emisor equivocado', async () => {
  await assert.rejects(() => issue({}, { issuer: 'https://another.invalid/' }).then(value => verifier.verify(value)), { status: 401 });
});
test('JWT: rechaza vencimiento con firma intacta', async () => {
  await assert.rejects(() => issue({}, { expiration: Math.floor(Date.now() / 1000) - 1 }).then(value => verifier.verify(value)), { code: 'TOKEN_EXPIRED' });
});
test('JWT: rechaza modificaciones en el payload', async () => {
  const token = await issue(); const parts = token.split('.'); parts[1] = Buffer.from(JSON.stringify({ sub: 'attacker' })).toString('base64url');
  await assert.rejects(() => verifier.verify(parts.join('.')), { status: 401 });
});
test('JWT: bloquea confusión de algoritmos HS256/RS256', async () => {
  const token = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject('controlled').setIssuer(config.issuer).setAudience(config.audience).setIssuedAt().setExpirationTime('5m').sign(new Uint8Array(32));
  await assert.rejects(() => verifier.verify(token), { status: 401 });
});
test('JWT: un claim role por sí solo no concede permisos', async () => {
  const identity = await verifier.verify(await issue({ permissions: [], role: 'administrador' }));
  assert.equal(identity.role, 'sin permisos'); assert.deepEqual(identity.permissions, []);
});
test('JWT: el bloqueo local rechaza exactamente la credencial cerrada', async () => {
  const token = await issue({ marker: 'logout-case' }); verifier.revoke(token);
  await assert.rejects(() => verifier.verify(token), { status: 401 });
});
test('Claims públicos: no contienen el token ni el identificador completo', async () => {
  const token = await issue(); const claims = safeClaims(await verifier.verify(token));
  assert.equal(claims.signatureVerified, true);
  assert.ok(!JSON.stringify(claims).includes(token)); assert.ok(!JSON.stringify(claims).includes('controlled|reader'));
});
test('Permisos: lectura y escritura requieren capacidades distintas', () => {
  assert.equal(permissionFor('GET'), 'read:catalog'); assert.equal(permissionFor('DELETE'), 'write:catalog');
});
