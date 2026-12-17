import { invalid } from './errors.mjs';

export function identifier(value) {
  const text = String(value);
  if (!/^[1-9]\d*$/.test(text) || !Number.isSafeInteger(Number(text))) throw invalid('El identificador debe ser un entero positivo.');
  return Number(text);
}

function text(value, field, max, required = false) {
  if (value == null && !required) return null;
  if (typeof value !== 'string') throw invalid('El campo ' + field + ' debe ser texto.');
  const clean = value.trim();
  if ((required && !clean) || clean.length > max) throw invalid('Longitud inválida para ' + field + '.');
  return clean || null;
}

function integer(value, field, { min = 0, nullable = true } = {}) {
  if ((value == null || value === '') && nullable) return null;
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min) throw invalid('Valor entero inválido para ' + field + '.');
  return value;
}

function date(value) {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw invalid('La fecha debe usar AAAA-MM-DD.');
  const d = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(d.valueOf()) || d.toISOString().slice(0, 10) !== value) throw invalid('La fecha no existe.');
  return value;
}

export function validateContent(kind, body, { partial = false } = {}) {
  if (!['movie', 'series', 'season'].includes(kind)) throw invalid('Tipo de contenido no válido.');
  if (!body || Array.isArray(body) || typeof body !== 'object') throw invalid('Se requiere un objeto JSON.');
  const common = ['title', 'original_title', 'release_date'];
  const allowed = new Set(kind === 'season' ? [...common, 'runtime', 'season_number', 'tv_show_id'] : [...common, 'available_globally', 'locale', ...(kind === 'movie' ? ['runtime'] : [])]);
  for (const key of Object.keys(body)) if (!allowed.has(key)) throw invalid('Campo no admitido: ' + key + '.');
  const output = {};
  if (!partial || Object.hasOwn(body, 'title')) output.title = text(body.title, 'title', 255, true);
  for (const key of ['original_title', 'release_date']) if (!partial || Object.hasOwn(body, key)) output[key] = key === 'release_date' ? date(body[key]) : text(body[key], key, 255);
  if (kind !== 'season') {
    if (!partial || Object.hasOwn(body, 'locale')) output.locale = text(body.locale, 'locale', 10);
    if (!partial || Object.hasOwn(body, 'available_globally')) {
      if (body.available_globally != null && typeof body.available_globally !== 'boolean') throw invalid('available_globally debe ser booleano.');
      output.available_globally = body.available_globally ?? null;
    }
  }
  if (kind !== 'series' && (!partial || Object.hasOwn(body, 'runtime'))) output.runtime = integer(body.runtime, 'runtime');
  if (kind === 'season') {
    if (!partial || Object.hasOwn(body, 'season_number')) output.season_number = integer(body.season_number, 'season_number');
    if (!partial || Object.hasOwn(body, 'tv_show_id')) output.tv_show_id = integer(body.tv_show_id, 'tv_show_id', { min: 1, nullable: false });
  }
  if (!Object.keys(output).length) throw invalid('No hay campos para actualizar.');
  return output;
}

export function pagination(query) {
  const parse = (value, fallback, max) => {
    if (value == null) return fallback;
    if (!/^[1-9]\d*$/.test(String(value)) || Number(value) > max) throw invalid('Paginación inválida.');
    return Number(value);
  };
  const q = typeof query.q === 'string' ? query.q.trim() : '';
  if (query.q != null && typeof query.q !== 'string') throw invalid('La búsqueda debe ser texto.');
  if (q.length > 120) throw invalid('La búsqueda supera 120 caracteres.');
  return { q, page: parse(query.page, 1, 100000), limit: parse(query.limit, 12, 48) };
}

export function statisticsQuery(query) {
  const duration = query.duration || 'WEEKLY';
  if (!['WEEKLY', 'SEMI_ANNUALLY'].includes(duration)) throw invalid('Periodo estadístico no admitido.');
  return { duration, endDate: query.end_date ? date(query.end_date) : null };
}
