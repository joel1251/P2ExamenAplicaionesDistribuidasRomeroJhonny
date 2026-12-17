import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import pg from 'pg';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';
import { configuration } from '../../src/config.mjs';
import { createApplication } from '../../src/application.mjs';
import { createJwtVerifier } from '../../src/auth.mjs';
import { createLogger, redact } from '../../src/observability.mjs';

const base = configuration();
const testDatabase = process.env.TEST_DATABASE;
if (base.databaseOptions.host !== '127.0.0.1' || base.databaseOptions.port !== 55435 || !/^netflix_exam_test(?:_[a-z0-9]+)?$/.test(testDatabase || '')) throw new Error('La integración solo puede modificar bases netflix_exam_test del clúster exclusivo 127.0.0.1:55435.');
const prefix = 'LUMINA_TEST_' + randomUUID().slice(0, 8) + '_';
const records = [], traces = [];
let pool, config, logger, repository, service, app, server, jwksServer, keys, verifier, url, initial, finalSnapshot, reader, admin;
let movieId, seriesId, seasonId, parentId, correlationId;
const logFile = resolve('../evidence/logs/integration.ndjson');
const resultFile = resolve('../evidence/resultados/postgres-http-integration.json');
const snapshot = async () => {
  const output = {};
  for (const table of ['movie', 'tv_show', 'season', 'view_summary']) {
    output[table] = (await pool.query("SELECT count(*)::int AS count, md5(string_agg(row_to_json(t)::text,E'\\n' ORDER BY id)) AS digest FROM " + table + ' t')).rows[0];
  }
  return output;
};
const cleanFixtures = async () => {
  await pool.query('DELETE FROM view_summary WHERE movie_id IN (SELECT id FROM movie WHERE left(title,length($1))=$1) OR season_id IN (SELECT id FROM season WHERE left(title,length($1))=$1 OR tv_show_id IN (SELECT id FROM tv_show WHERE left(title,length($1))=$1))', [prefix]);
  await pool.query('DELETE FROM season WHERE left(title,length($1))=$1 OR tv_show_id IN (SELECT id FROM tv_show WHERE left(title,length($1))=$1)', [prefix]);
  await pool.query('DELETE FROM tv_show WHERE left(title,length($1))=$1', [prefix]);
  await pool.query('DELETE FROM movie WHERE left(title,length($1))=$1', [prefix]);
};
const issue = (permissions, options = {}) => new SignJWT({ permissions }).setProtectedHeader({ alg: 'RS256', kid: 'lumina-controlled-key' }).setSubject('integration|' + (permissions.includes('write:catalog') ? 'admin' : 'reader')).setIssuer(options.issuer || config.issuer).setAudience(options.audience || config.audience).setIssuedAt().setExpirationTime(options.expiration || '5m').sign(keys.privateKey);
async function request(path, { token = admin, method = 'GET', body, headers = {}, target = url } = {}) {
  const response = await fetch(target + path, { method, redirect: 'manual', headers: { ...(token ? { authorization: 'Bearer ' + token } : {}), ...(body != null ? { 'content-type': 'application/json' } : {}), ...headers }, body: body == null ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  const text = await response.text();
  let data; try { data = JSON.parse(text); } catch { data = { responseType: response.headers.get('content-type'), length: text.length }; }
  const entry = { at: new Date().toISOString(), method, path, status: response.status, requestId: response.headers.get('x-request-id'), body: redact(data) };
  traces.push(entry);
  return { status: response.status, data, headers: response.headers, entry };
}
function check(name, fn) {
  test(name, async () => {
    const started = performance.now();
    try {
      const details = await fn();
      records.push({ name, pass: true, durationMs: Math.round(performance.now() - started), details: details ?? null });
    } catch (error) {
      records.push({ name, pass: false, error: error.message });
      throw error;
    }
  });
}
before(async () => {
  pool = new pg.Pool({ ...base.databaseOptions, database: testDatabase });
  keys = await generateKeyPair('RS256');
  const jwk = { ...await exportJWK(keys.publicKey), kid: 'lumina-controlled-key', alg: 'RS256', use: 'sig' };
  jwksServer = http.createServer((req, res) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ keys: [jwk] })); });
  jwksServer.listen(0, '127.0.0.1'); await once(jwksServer, 'listening');
  config = { ...base, database: testDatabase, authConfigured: false, issuer: 'http://127.0.0.1:' + jwksServer.address().port + '/', audience: 'https://lumina-controlled-api', serviceName: 'lumina-verification', environment: 'integration-controlled-identity', logFile };
  logger = createLogger(config, { consoleOutput: false });
  verifier = createJwtVerifier(config);
  app = createApplication(config, { pool, logger, verifier });
  repository = app.locals.repository; service = app.locals.service;
  server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port;
  initial = await snapshot();
  reader = await issue(['read:catalog']);
  admin = await issue(['read:catalog', 'write:catalog']);
});
after(async () => {
  try {
    if (pool) { await cleanFixtures(); finalSnapshot = await snapshot(); }
    const delivery = logger ? await logger.flush() : null;
    writeFileSync(resultFile, JSON.stringify({ executedAt: new Date().toISOString(), verificationType: 'Real PostgreSQL and HTTP; cryptographically verified RS256 against a controlled local JWKS. No real Auth0/Google login in this suite.', database: 'netflix_exam_test', sourceDataBefore: initial, sourceDataAfter: finalSnapshot, rowsRestoredExactly: JSON.stringify(initial) === JSON.stringify(finalSnapshot), sequences: 'Identity sequences advance normally and are not reset.', total: records.length, passed: records.filter(x => x.pass).length, failed: records.filter(x => !x.pass).length, logDelivery: delivery, results: records, http: traces }, null, 2));
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (jwksServer) await new Promise(resolve => jwksServer.close(resolve));
    if (pool) await pool.end();
  }
});

check('01 · Importación: conteos reales de las cuatro tablas', async () => {
  assert.deepEqual(Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, v.count])), { movie: 12226, tv_show: 4875, season: 8900, view_summary: 38785 });
  return initial;
});
check('02 · Vista previa y salud usan PostgreSQL real', async () => {
  assert.equal((await request('/health', { token: null })).status, 200);
  const response = await request('/api/public/featured', { token: null });
  assert.equal(response.data.items.length, 8); assert.equal(response.data.counts.summaries, 38785);
});
check('03 · API sin credencial devuelve 401', async () => {
  const response = await request('/api/catalog', { token: null });
  assert.equal(response.status, 401); assert.equal(response.data.error.requestId, response.entry.requestId);
});
check('04 · JWT lector accede a dos recursos protegidos', async () => {
  for (const path of ['/api/catalog', '/api/stats']) assert.equal((await request(path, { token: reader })).status, 200);
});
check('05 · Perfil consulta no puede crear, actualizar ni eliminar', async () => {
  for (const [method, path] of [['POST', '/api/movies'], ['PATCH', '/api/movies/1'], ['DELETE', '/api/movies/1']]) assert.equal((await request(path, { token: reader, method, body: method === 'DELETE' ? undefined : { title: prefix + 'forbidden' } })).status, 403);
});
check('06 · Claims proyectados proceden de firma verificada y omiten el token', async () => {
  const response = await request('/api/auth/claims');
  assert.equal(response.status, 200); assert.equal(response.data.signatureVerified, true); assert.equal(response.data.algorithm, 'RS256');
  assert.ok(!JSON.stringify(response.data).includes(admin));
});
check('07 · JWT alterado es rechazado', async () => {
  const parts = reader.split('.'); parts[1] = Buffer.from('{"sub":"forged","permissions":["write:catalog"]}').toString('base64url');
  assert.equal((await request('/api/catalog', { token: parts.join('.') })).status, 401);
});
check('08 · JWT vencido es rechazado con firma válida', async () => {
  const expired = await issue(['read:catalog'], { expiration: Math.floor(Date.now() / 1000) - 2 });
  const response = await request('/api/catalog', { token: expired });
  assert.equal(response.status, 401); assert.equal(response.data.error.code, 'TOKEN_EXPIRED');
});
check('09 · Emisor y audiencia incorrectos son rechazados', async () => {
  for (const options of [{ issuer: 'https://foreign.invalid/' }, { audience: 'another-api' }]) assert.equal((await request('/api/catalog', { token: await issue(['read:catalog'], options) })).status, 401);
});
check('10 · Un JWT firmado sin permisos no obtiene acceso', async () => {
  assert.equal((await request('/api/catalog', { token: await issue([]) })).status, 403);
});
check('11 · Catálogo completo y paginación determinista', async () => {
  const first = await request('/api/catalog?limit=12&page=1'); const second = await request('/api/catalog?limit=12&page=2');
  assert.equal(first.status, 200); assert.equal(first.data.total, 17101); assert.equal(first.data.items.length, 12);
  assert.ok(!first.data.items.some(a => second.data.items.some(b => a.kind === b.kind && a.id === b.id)));
});
check('12 · Búsqueda por título y filtro de series', async () => {
  const response = await request('/api/catalog?' + new URLSearchParams({ kind: 'series', q: 'Fool Me Once' }));
  assert.ok(response.data.items.length > 0); assert.ok(response.data.items.every(row => row.kind === 'series' && row.title.toLowerCase().includes('fool me once')));
});
check('13 · Búsqueda parametrizada resiste SQL y trata comodines como texto', async () => {
  assert.equal((await request('/api/catalog?' + new URLSearchParams({ q: "' OR 1=1--" }))).data.total, 0);
  const response = await request('/api/catalog?' + new URLSearchParams({ q: '%' }));
  assert.ok(response.data.items.every(row => row.title.includes('%')));
});
check('14 · Detalle de película, serie y temporadas vinculadas', async () => {
  const show = (await pool.query('SELECT t.id FROM tv_show t WHERE EXISTS (SELECT 1 FROM season s WHERE s.tv_show_id=t.id) ORDER BY t.id LIMIT 1')).rows[0];
  const detail = await request('/api/series/' + show.id);
  assert.equal(detail.status, 200); assert.ok(detail.data.seasons.length > 0);
  const season = await request('/api/seasons/' + detail.data.seasons[0].id);
  assert.equal(season.data.series.id, show.id);
  assert.equal((await request('/api/movies/1')).status, 200);
});
check('15 · Estadísticas concuerdan con SUM de view_summary en el mismo periodo', async () => {
  for (const duration of ['WEEKLY', 'SEMI_ANNUALLY']) {
    const response = await request('/api/stats?duration=' + duration);
    assert.equal(response.status, 200);
    const expected = (await pool.query('SELECT COALESCE(sum(views),0)::text AS views,COALESCE(sum(hours_viewed),0)::text AS hours FROM view_summary WHERE duration=$1 AND end_date=$2', [duration, response.data.summary.end_date])).rows[0];
    assert.equal(response.data.summary.views, expected.views); assert.equal(response.data.summary.hours_viewed, expected.hours);
  }
});
check('16 · CRUD película: crear y confirmar fila SQL', async () => {
  const response = await request('/api/movies', { method: 'POST', body: { title: prefix + 'movie', runtime: 100, locale: 'es', available_globally: true, release_date: '2026-12-17' } });
  assert.equal(response.status, 201); movieId = response.data.id;
  assert.equal((await pool.query('SELECT title FROM movie WHERE id=$1', [movieId])).rows[0].title, prefix + 'movie');
  return { movieId };
});
check('17 · CRUD película: consultar', async () => assert.equal((await request('/api/movies/' + movieId)).data.title, prefix + 'movie'));
check('18 · CRUD película: actualizar y confirmar fila SQL', async () => {
  const response = await request('/api/movies/' + movieId, { method: 'PATCH', body: { title: prefix + 'movie_updated', runtime: 121 } });
  assert.equal(response.status, 200); assert.equal((await pool.query('SELECT runtime FROM movie WHERE id=$1', [movieId])).rows[0].runtime, '121');
});
check('19 · CRUD película: eliminar y comprobar ausencia', async () => {
  assert.equal((await request('/api/movies/' + movieId, { method: 'DELETE' })).status, 200);
  assert.equal((await request('/api/movies/' + movieId)).status, 404);
});
check('20 · CRUD serie: crear', async () => {
  const response = await request('/api/series', { method: 'POST', body: { title: prefix + 'series', locale: 'es' } });
  assert.equal(response.status, 201); seriesId = response.data.id; return { seriesId };
});
check('21 · CRUD serie: consultar', async () => assert.equal((await request('/api/series/' + seriesId)).data.title, prefix + 'series'));
check('22 · CRUD serie: actualizar', async () => {
  assert.equal((await request('/api/series/' + seriesId, { method: 'PATCH', body: { title: prefix + 'series_updated' } })).status, 200);
  assert.equal((await pool.query('SELECT title FROM tv_show WHERE id=$1', [seriesId])).rows[0].title, prefix + 'series_updated');
});
check('23 · CRUD serie: eliminar', async () => {
  assert.equal((await request('/api/series/' + seriesId, { method: 'DELETE' })).status, 200);
  assert.equal((await request('/api/series/' + seriesId)).status, 404);
});
check('24 · CRUD temporada: crear con serie existente', async () => {
  parentId = (await request('/api/series', { method: 'POST', body: { title: prefix + 'parent' } })).data.id;
  const response = await request('/api/seasons', { method: 'POST', body: { title: prefix + 'season', tv_show_id: Number(parentId), season_number: 1, runtime: 360 } });
  assert.equal(response.status, 201); seasonId = response.data.id;
  assert.equal((await pool.query('SELECT tv_show_id FROM season WHERE id=$1', [seasonId])).rows[0].tv_show_id, parentId);
});
check('25 · CRUD temporada: consultar y verificar asociación', async () => assert.equal((await request('/api/seasons/' + seasonId)).data.series.id, parentId));
check('26 · CRUD temporada: actualizar', async () => {
  const response = await request('/api/seasons/' + seasonId, { method: 'PATCH', body: { title: prefix + 'season_updated', season_number: 2 } });
  assert.equal(response.status, 200); assert.equal(response.data.season_number, 2);
});
check('27 · CRUD temporada: eliminar', async () => {
  assert.equal((await request('/api/seasons/' + seasonId, { method: 'DELETE' })).status, 200);
  assert.equal((await request('/api/seasons/' + seasonId)).status, 404);
});
check('28 · Integridad: temporada sin serie existente no se crea', async () => {
  assert.equal((await request('/api/seasons', { method: 'POST', body: { title: prefix + 'orphan', tv_show_id: 99999999 } })).status, 404);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM season WHERE title=$1', [prefix + 'orphan'])).rows[0].n, 0);
});
check('29 · Integridad: eliminar película con estadísticas devuelve 409', async () => {
  const movie = (await request('/api/movies', { method: 'POST', body: { title: prefix + 'referenced' } })).data;
  await pool.query("INSERT INTO view_summary(created_date,modified_date,start_date,end_date,duration,hours_viewed,views,movie_id) VALUES(now(),now(),'2026-12-14','2026-12-20','WEEKLY',100,50,$1)", [movie.id]);
  const response = await request('/api/movies/' + movie.id, { method: 'DELETE' });
  assert.equal(response.status, 409); assert.equal(response.data.error.code, 'REFERENTIAL_CONFLICT');
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM movie WHERE id=$1', [movie.id])).rows[0].n, 1);
});
check('30 · Integridad: eliminar serie con temporada devuelve 409', async () => {
  await request('/api/seasons', { method: 'POST', body: { title: prefix + 'dependent', tv_show_id: Number(parentId), season_number: 1 } });
  assert.equal((await request('/api/series/' + parentId, { method: 'DELETE' })).status, 409);
});
check('31 · Validación: fechas imposibles y campos de rol devuelven 400', async () => {
  for (const body of [{ title: prefix + 'date', release_date: '2026-02-30' }, { title: prefix + 'role', role: 'administrador' }]) assert.equal((await request('/api/movies', { method: 'POST', body })).status, 400);
});
check('32 · Errores: recurso inexistente 404 y parámetros inválidos 400', async () => {
  assert.equal((await request('/api/movies/99999999')).status, 404);
  assert.equal((await request('/api/movies/0')).status, 400);
  assert.equal((await request('/api/catalog?limit=10000')).status, 400);
  assert.equal((await request('/api/stats?duration=INVALID')).status, 400);
});
check('33 · JSON malformado no filtra el contenido privado enviado', async () => {
  const response = await request('/api/movies', { method: 'POST', body: '{"password":"NEVER_LOG_LUMINA_SECRET",' });
  assert.equal(response.status, 400);
  assert.doesNotMatch(JSON.stringify(response.data), /NEVER_LOG_LUMINA_SECRET/);
  assert.doesNotMatch(readFileSync(logFile, 'utf8'), /NEVER_LOG_LUMINA_SECRET/);
});
check('34 · COMMIT: serie y primera temporada se guardan juntas', async () => {
  const response = await request('/api/series-with-season', { method: 'POST', body: { series: { title: prefix + 'bundle_commit' }, season: { title: prefix + 'bundle_first', season_number: 1 } } });
  assert.equal(response.status, 201); assert.equal(response.data.transaction, 'COMMIT');
  assert.equal(response.data.season.tv_show_id, response.data.series.id);
  const count = (await pool.query('SELECT (SELECT count(*)::int FROM tv_show WHERE id=$1) AS series,(SELECT count(*)::int FROM season WHERE id=$2 AND tv_show_id=$1) AS seasons', [response.data.series.id, response.data.season.id])).rows[0];
  assert.deepEqual(count, { series: 1, seasons: 1 });
  return { ...count, requestId: response.entry.requestId, transaction: 'COMMIT' };
});
check('35 · ROLLBACK: fallo SQL real tras primera escritura no deja filas parciales', async () => {
  const requestId = randomUUID(); let allocatedId;
  await assert.rejects(() => service.createBundle({ series: { title: prefix + 'bundle_rollback' }, season: { title: prefix + 'never_committed' } }, { requestId, verificationType: 'controlled_sql_failure' }, {
    afterSeries: async ({ client, series }) => { allocatedId = series.id; await client.query('INSERT INTO season(created_date,modified_date,title,tv_show_id) VALUES(now(),now(),NULL,$1)', [series.id]); }
  }), { code: '23502' });
  const count = (await pool.query('SELECT (SELECT count(*)::int FROM tv_show WHERE id=$1) AS series,(SELECT count(*)::int FROM season WHERE tv_show_id=$1) AS seasons', [allocatedId])).rows[0];
  assert.deepEqual(count, { series: 0, seasons: 0 });
  const logs = readFileSync(logFile, 'utf8').trim().split('\n').map(line => JSON.parse(line)).filter(row => row.requestId === requestId);
  assert.ok(logs.some(row => row.operation === 'transaction.rollback'));
  assert.ok(!logs.some(row => row.operation === 'series_with_season.created'));
  return { ...count, requestId, sqlstate: '23502', transaction: 'ROLLBACK', auditSuccessPublished: false };
});
check('36 · Aislamiento: otra conexión no observa filas sin COMMIT', async () => {
  const requestId = randomUUID(); let id, during;
  await repository.transaction(async client => {
    id = (await repository.create('series', { title: prefix + 'isolation' }, client)).id;
    during = (await pool.query('SELECT count(*)::int AS n FROM tv_show WHERE id=$1', [id])).rows[0].n;
    assert.equal(during, 0); return id;
  }, { requestId });
  const afterCommit = (await pool.query('SELECT count(*)::int AS n FROM tv_show WHERE id=$1', [id])).rows[0].n;
  assert.equal(afterCommit, 1); return { requestId, visibleBeforeCommit: during, visibleAfterCommit: afterCommit };
});
check('37 · HTTP 500 controlado oculta la causa y genera logs reales', async () => {
  const faultService = Object.create(service);
  faultService.create = async () => { throw new Error('PRIVATE_INTERNAL_LUMINA_FAILURE'); };
  const faultApp = createApplication(config, { pool, logger, verifier, serviceOverride: faultService });
  const faultServer = faultApp.listen(0, '127.0.0.1'); await once(faultServer, 'listening');
  try {
    const response = await request('/api/movies', { method: 'POST', body: { title: prefix + 'fault' }, target: 'http://127.0.0.1:' + faultServer.address().port });
    assert.equal(response.status, 500); assert.equal(response.data.error.code, 'INTERNAL_ERROR');
    assert.doesNotMatch(JSON.stringify(response.data), /PRIVATE_INTERNAL|stack/);
    correlationId = response.entry.requestId;
    return { verificationType: 'controlled_internal_dependency_failure', requestId: correlationId, status: 500 };
  } finally { await new Promise(resolve => faultServer.close(resolve)); }
});
check('38 · Archivos privados y código fuente no son accesibles por HTTP', async () => {
  for (const path of ['/.env', '/.git/config', '/src/auth.mjs']) assert.equal((await request(path, { token: null })).status, 404);
});
check('39 · Logout exige CSRF y elimina la sesión local', async () => {
  assert.equal((await request('/auth/logout', { method: 'POST', token: null })).status, 403);
  const session = await request('/auth/session', { token: null });
  const cookie = session.headers.get('set-cookie').split(';')[0];
  assert.equal(session.headers.get('referrer-policy'), 'same-origin');
  for (const origin of ['https://foreign.invalid', 'null']) {
    assert.equal((await request('/auth/logout', { method: 'POST', token: null, headers: { cookie, origin, 'x-csrf-token': session.data.csrf } })).status, 403);
  }
  assert.equal((await request('/auth/logout', { method: 'POST', token: null, headers: { cookie }, body: { csrf: 'é'.repeat(session.data.csrf.length) } })).status, 403);
  const result = await request('/auth/logout', { method: 'POST', token: null, headers: { cookie, origin: new URL(config.baseURL).origin, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ csrf: session.data.csrf }).toString() });
  assert.equal(result.status, 302); assert.equal(result.headers.get('location'), '/');
  return { providerLoginPerformed: false, localSessionDestroyed: true, nativeFormWithSameOrigin: true, foreignAndOpaqueOriginsRejected: true, multibyteInvalidCredentialRejected: true };
});
check('40 · Loki recibe y devuelve la operación HTTP correlacionada', async () => {
  const delivery = await logger.flush();
  assert.ok(delivery.accepted > 0);
  const query = '{service_name="lumina-verification"} | json | requestId="' + correlationId + '"';
  const params = new URLSearchParams({ query, start: String(BigInt(Date.now() - 600000) * 1000000n), end: String(BigInt(Date.now() + 1000) * 1000000n), limit: '1000' });
  let response, matching = [];
  for (let attempt = 0; attempt < 12; attempt++) {
    const result = await fetch('http://127.0.0.1:3103/loki/api/v1/query_range?' + params);
    assert.equal(result.status, 200);
    response = await result.json();
    matching = response.data.result.flatMap(stream => stream.values.map(([timestamp, line]) => ({ timestamp, record: JSON.parse(line) })));
    if (matching.some(x => x.record.operation === 'request.completed')) break;
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  assert.ok(matching.some(x => x.record.operation === 'request.received'));
  assert.ok(matching.some(x => x.record.operation === 'request.error' && x.record.statusCode === 500));
  assert.ok(matching.some(x => x.record.operation === 'request.completed'));
  writeFileSync(resolve('../evidence/resultados/loki-correlated-integration.json'), JSON.stringify({ queriedAt: new Date().toISOString(), query, delivery, requestId: correlationId, response }, null, 2));
  return { query, requestId: correlationId, returnedLogs: matching.length, delivery, note: 'Consulta HTTP real contra Loki; captura de Grafana pendiente por separado.' };
});
check('41 · Limpieza: las cuatro tablas quedan idénticas fila por fila', async () => {
  await cleanFixtures(); const afterCleanup = await snapshot(); assert.deepEqual(afterCleanup, initial);
  return { rowsRestoredExactly: true, afterCleanup };
});
