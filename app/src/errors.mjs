export class AppError extends Error {
  constructor(status, code, message, { cause, details } = {}) {
    super(message, { cause });
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const invalid = (message, details) => new AppError(400, 'VALIDATION_ERROR', message, { details });
export const missing = () => new AppError(404, 'NOT_FOUND', 'No se encontró el contenido solicitado.');

export function normalizeError(error) {
  if (error instanceof AppError) return error;
  if (error?.type === 'entity.parse.failed') return invalid('El cuerpo debe contener JSON válido.');
  if (error?.type === 'entity.too.large') return new AppError(413, 'PAYLOAD_TOO_LARGE', 'La solicitud supera el tamaño permitido.');
  switch (error?.code) {
    case '23505': return new AppError(409, 'DUPLICATE_RESOURCE', 'Ya existe un registro que entra en conflicto con esos datos.', { cause: error });
    case '23503': return new AppError(409, 'REFERENTIAL_CONFLICT', 'La operación tiene referencias relacionadas que deben conservarse.', { cause: error });
    case '23502':
    case '23514':
    case '22P02':
    case '22007':
    case '22008': return invalid('Los datos no cumplen las restricciones del catálogo.');
    case 'ECONNREFUSED':
    case '57P01':
    case '08006':
    case '53300':
    case '57014': return new AppError(503, 'DATABASE_UNAVAILABLE', 'La información no está disponible temporalmente.', { cause: error });
    default: return new AppError(500, 'INTERNAL_ERROR', 'No fue posible completar la operación.', { cause: error });
  }
}

export function errorBody(error, requestId) {
  const safe = normalizeError(error);
  return { error: { code: safe.code, message: safe.message, requestId, ...(safe.details ? { details: safe.details } : {}) } };
}
