import test from 'node:test';
import assert from 'node:assert/strict';
import { identifier, pagination, validateContent, statisticsQuery } from '../../src/validation.mjs';
import { AppError, errorBody, normalizeError } from '../../src/errors.mjs';
import { EventBus, AuditObserver } from '../../src/events.mjs';
import { CatalogService } from '../../src/services.mjs';
import { redact, redactText } from '../../src/observability.mjs';

test('Identificadores: rechaza inyección, negativos, decimales y números no seguros', () => {
  for (const id of ['1 OR 1=1', '-1', '0', '1.5', '9007199254740993']) assert.throws(() => identifier(id), { status: 400 });
  assert.equal(identifier('27'), 27);
});
test('Validación: normaliza espacios sin alterar campos opcionales nulos', () => {
  const row = validateContent('movie', { title: '  Lúmina  ', runtime: 90, available_globally: false });
  assert.equal(row.title, 'Lúmina'); assert.equal(row.original_title, null); assert.equal(row.runtime, 90);
});
test('Validación: impide sobreasignación de permisos, IDs y campos internos', () => {
  for (const key of ['role', 'permissions', 'id', 'created_date', 'forceFailure']) assert.throws(() => validateContent('series', { title: 'Serie', [key]: 'admin' }), { status: 400 });
});
test('Validación: rechaza fechas inexistentes, títulos vacíos y cadenas demasiado largas', () => {
  for (const body of [{ title: '' }, { title: 'x'.repeat(256) }, { title: 'X', release_date: '2026-02-30' }, { title: 'X', release_date: '17/12/2026' }]) assert.throws(() => validateContent('series', body), { status: 400 });
});
test('Validación: conserva una fecha bisiesta real', () => assert.equal(validateContent('movie', { title: 'X', release_date: '2024-02-29' }).release_date, '2024-02-29'));
test('Validación: temporadas requieren una asociación numérica y admiten especiales número cero', () => {
  assert.throws(() => validateContent('season', { title: 'X' }), { status: 400 });
  assert.equal(validateContent('season', { title: 'Especial', tv_show_id: 1, season_number: 0 }).season_number, 0);
});
test('Validación: rechaza booleanos y duraciones enviados con tipos incorrectos', () => {
  assert.throws(() => validateContent('movie', { title: 'X', runtime: '90' }), { status: 400 });
  assert.throws(() => validateContent('movie', { title: 'X', available_globally: 'true' }), { status: 400 });
  assert.throws(() => validateContent('movie', { title: 'X', runtime: -1 }), { status: 400 });
});
test('PATCH: permite cambios parciales y rechaza cambios vacíos', () => {
  assert.deepEqual(validateContent('movie', { runtime: 120 }, { partial: true }), { runtime: 120 });
  assert.throws(() => validateContent('movie', {}, { partial: true }), { status: 400 });
});
test('Paginación: limita tamaño, longitud y tipo de búsqueda', () => {
  assert.deepEqual(pagination({}), { page: 1, limit: 12, q: '' });
  for (const query of [{ limit: 1000 }, { page: -1 }, { q: 'x'.repeat(121) }, { q: [] }]) assert.throws(() => pagination(query), { status: 400 });
});
test('Estadísticas: separa semanas y semestres; rechaza periodos inventados', () => {
  assert.equal(statisticsQuery({ duration: 'SEMI_ANNUALLY' }).duration, 'SEMI_ANNUALLY');
  assert.throws(() => statisticsQuery({ duration: 'YEARLY' }), { status: 400 });
});
test('Excepciones: restricciones únicas y foráneas producen conflicto', () => {
  assert.equal(normalizeError({ code: '23505' }).status, 409);
  assert.equal(normalizeError({ code: '23503' }).code, 'REFERENTIAL_CONFLICT');
});
test('Excepciones: validación y falta de disponibilidad tienen categorías diferentes', () => {
  assert.equal(normalizeError({ code: '23502' }).status, 400);
  assert.equal(normalizeError({ code: 'ECONNREFUSED' }).status, 503);
});
test('Excepciones: la respuesta pública omite pila, SQL y causa interna', () => {
  const result = errorBody(new Error('postgresql://user:PRIVATE@host/db'), 'request-123');
  assert.equal(result.error.code, 'INTERNAL_ERROR');
  assert.equal(result.error.requestId, 'request-123');
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE|stack|postgresql/);
});
test('Redacción: protege secretos en objetos anidados y listas', () => {
  const result = redact({ nested: { password: 'PRIVATE', access_token: 'PRIVATE', csrf: 'PRIVATE' }, headers: { authorization: 'Bearer PRIVATE' } });
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE/);
});
test('Redacción: protege cadenas de conexión y credenciales en texto libre', () => {
  const value = redactText('Bearer abc.def.ghi postgresql://u:PRIVATE@localhost/db password=\"PRIVATE\"');
  assert.doesNotMatch(value, /PRIVATE|abc.def.ghi/);
});
test('Observer: un evento llega a todos los observadores sin permitir su mutación', () => {
  const seen = []; const bus = new EventBus();
  bus.subscribe({ notify: event => seen.push(event) }); bus.subscribe({ notify: event => assert.ok(Object.isFrozen(event)) });
  bus.publish({ operation: 'movie.created', entityId: '3' });
  assert.equal(seen.length, 1);
});
test('Observer: retirar una suscripción evita nuevas notificaciones', () => {
  let calls = 0; const bus = new EventBus(); const stop = bus.subscribe({ notify: () => calls++ });
  stop(); bus.publish({}); assert.equal(calls, 0);
});
test('Observer: un fallo de auditoría no convierte un COMMIT en fracaso de negocio', () => {
  let failures = 0; let delivered = 0; const bus = new EventBus(() => failures++);
  bus.subscribe({ notify: () => { throw new Error('fallo'); } }); bus.subscribe({ notify: () => delivered++ });
  bus.publish({ operation: 'movie.created' }); assert.equal(failures, 1); assert.equal(delivered, 1);
});
test('DIP: servicio utiliza repositorio y observador inyectados', async () => {
  const received = []; const service = new CatalogService({ repository: { create: async (kind, data) => ({ ...data, id: '99' }) }, events: { publish: event => received.push(event) } });
  await service.create('movie', { title: 'Prueba' }, { requestId: 'abc' });
  assert.equal(received[0].operation, 'movie.created'); assert.equal(received[0].requestId, 'abc');
});
test('Transacción: no publica confirmación si la persistencia falla', async () => {
  let events = 0; const service = new CatalogService({ repository: { transaction: async () => { throw new AppError(500, 'FAIL', 'Fallo'); } }, events: { publish: () => events++ } });
  await assert.rejects(() => service.createBundle({ series: { title: 'Serie' }, season: { title: 'Primera' } }, {}));
  assert.equal(events, 0);
});
test('Auditoría: registra la operación y su resultado confirmado', () => {
  let entry; new AuditObserver({ log: (...args) => { entry = args; } }).notify({ operation: 'season.updated', requestId: 'req' });
  assert.equal(entry[1], 'season.updated'); assert.equal(entry[2].result, 'committed');
});
