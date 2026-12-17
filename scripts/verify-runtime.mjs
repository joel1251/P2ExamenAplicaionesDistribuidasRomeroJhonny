import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import pg from '../app/node_modules/pg/lib/index.js';
import { configuration } from '../app/src/config.mjs';

const config = configuration();
assert.equal(config.databaseOptions.host, '127.0.0.1');
assert.equal(config.databaseOptions.port, 55435);
assert.equal(config.database, 'netflix_exam');
const pool = new pg.Pool(config.databaseOptions);
const result = { executedAt: new Date().toISOString(), database: config.database, type: 'live_read_only_checks', queries: [], http: [], logs: {} };
try {
  for (const table of ['movie', 'tv_show', 'season', 'view_summary']) {
    const sql = 'SELECT count(*)::int AS rows,md5(string_agg(md5(row_to_json(t)::text), \'\' ORDER BY id)) AS digest FROM ' + table + ' t';
    const data = (await pool.query(sql)).rows[0];
    result.queries.push({ sql, table, ...data });
  }
  const baseline = JSON.parse(readFileSync(new URL('../evidence/resultados/main-seed-baseline-before-ui-crud.json', import.meta.url), 'utf8'));
  result.seedIntegrity = [];
  for (const [table, maximumId] of [['movie',12226],['tv_show',4875],['season',8900],['view_summary',38785]]) {
    const sql = 'SELECT count(*)::int AS rows,md5(string_agg(md5(row_to_json(t)::text), \'\' ORDER BY id)) AS digest FROM ' + table + ' t WHERE id <= $1';
    const actual = (await pool.query(sql, [maximumId])).rows[0];
    const previous = baseline.queries.find(row => row.table === table);
    assert.equal(actual.rows, previous.rows);
    assert.equal(actual.digest, previous.digest);
    result.seedIntegrity.push({ table, sql, parameters: [maximumId], ...actual, unchanged: true });
  }
  const demoSQL = 'SELECT t.id AS series_id,t.title AS series_title,s.id AS season_id,s.title AS season_title,s.runtime,s.season_number,s.tv_show_id FROM tv_show t JOIN season s ON s.tv_show_id=t.id WHERE t.title=$1';
  result.persistedDemonstration = { sql: demoSQL, parameters: ['Lúmina: Memorias de la Mitad del Mundo'], rows: (await pool.query(demoSQL, ['Lúmina: Memorias de la Mitad del Mundo'])).rows };
  for (const duration of ['WEEKLY', 'SEMI_ANNUALLY']) {
    const sql = 'SELECT end_date,count(*)::int AS records,sum(views)::text AS views,sum(hours_viewed)::text AS hours_viewed FROM view_summary WHERE duration=$1 GROUP BY end_date ORDER BY end_date DESC LIMIT 1';
    result.queries.push({ sql, parameters: [duration], result: (await pool.query(sql, [duration])).rows });
  }
  for (const path of ['/health', '/api/public/featured', '/api/catalog', '/api/stats']) {
    const response = await fetch('http://localhost:3100' + path);
    const body = await response.json();
    result.http.push({ method: 'GET', path, status: response.status, requestId: response.headers.get('x-request-id'), body: path.includes('featured') ? { count: body.items.length, counts: body.counts } : body });
    assert.equal(response.status, path.startsWith('/api/') && !path.includes('/public/') ? 401 : 200);
  }
  const historicalRequest = process.argv[2];
  const requestId = historicalRequest || result.http.find(row => row.path === '/api/catalog').requestId;
  const query = '{service_name="lumina-streaming"} | json | requestId="' + requestId + '"';
  const params = new URLSearchParams({ query, start: String(BigInt(Date.now() - 7200000) * 1000000n), end: String(BigInt(Date.now()) * 1000000n), limit: '100', direction: 'forward' });
  let entries = [], httpStatus;
  for (let attempt = 0; attempt < 10; attempt++) {
    const response = await fetch('http://127.0.0.1:3103/loki/api/v1/query_range?' + params);
    httpStatus = response.status;
    assert.equal(httpStatus, 200);
    const data = await response.json();
    entries = data.data.result.flatMap(stream => stream.values.map(([timestamp, line]) => ({ timestamp, ...JSON.parse(line) })));
    if (entries.some(row => row.operation === 'request.completed')) break;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  result.logs = { requestId, query, httpStatus, entries };
  assert.ok(entries.some(row => row.operation === 'authentication.rejected' && row.code === (historicalRequest ? 'TOKEN_EXPIRED' : 'UNAUTHENTICATED')));
  assert.ok(entries.some(row => row.operation === 'request.completed' && row.statusCode === 401));
  console.log('PostgreSQL: conteos y digest guardados; estadisticas semanales/semestrales consultadas.');
  console.table(result.queries.filter(row => row.table).map(({ table, rows, digest }) => ({ table, rows, digest })));
  console.log('Integridad: las cuatro tablas originales conservan todas sus filas y digest.');
  console.table(result.persistedDemonstration.rows);
  console.table(result.http.map(({ method, path, status, requestId }) => ({ method, path, status, requestId })));
  console.table(entries.map(({ operation, statusCode, code, requestId }) => ({ operation, statusCode, code, requestId })));
  console.log('Loki: ' + entries.length + ' logs reales correlacionados; ' + (historicalRequest ? 'JWT Auth0 vencido.' : 'solicitud nueva sin credencial.'));
} finally {
  const filename = 'live-runtime-checks-' + result.executedAt.replace(/[:.]/g, '-') + '.json';
  writeFileSync(new URL('../evidence/resultados/' + filename, import.meta.url), JSON.stringify(result, null, 2));
  await pool.end();
}

