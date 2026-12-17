import express from 'express';
import helmet from 'helmet';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { AppError, missing, normalizeError, errorBody } from './errors.mjs';
import { identifier, pagination, statisticsQuery } from './validation.mjs';
import { createJwtVerifier, jwtGuard, mountAuthentication, safeClaims } from './auth.mjs';
import { CatalogRepository } from './repositories.mjs';
import { CatalogService } from './services.mjs';
import { EventBus, AuditObserver } from './events.mjs';

export function createApplication(config, { pool, logger, verifier = createJwtVerifier(config), serviceOverride } = {}) {
  if (!config.sessionSecret || config.sessionSecret.length < 32) throw new Error('Configura SESSION_SECRET con al menos 32 caracteres.');
  const app = express();
  const repository = new CatalogRepository(pool, logger);
  const events = new EventBus((error, event) => logger.log('ERROR', 'audit.delivery_failed', { requestId: event.requestId, result: 'error' }));
  events.subscribe(new AuditObserver(logger));
  const service = serviceOverride || new CatalogService({ repository, events });
  app.locals.repository = repository;
  app.locals.service = service;
  app.locals.events = events;
  app.disable('x-powered-by');
  app.use(helmet({ referrerPolicy: { policy: 'same-origin' }, strictTransportSecurity: config.production ? undefined : false, contentSecurityPolicy: { directives: { 'default-src': ["'self'"], 'script-src': ["'self'"], 'style-src': ["'self'"], 'img-src': ["'self'", 'data:'], 'form-action': ["'self'", ...(config.issuer ? [config.issuer] : [])], 'upgrade-insecure-requests': config.production ? [] : null } } }));
  app.use((req, res, next) => {
    req.context = { requestId: randomUUID(), method: req.method, route: req.path };
    res.set('x-request-id', req.context.requestId);
    res.set('cache-control', 'no-store');
    const started = performance.now();
    const tracked = req.path.startsWith('/api/') || req.path.startsWith('/auth/') || req.path === '/health';
    if (tracked) {
      logger.log('INFO', 'request.received', { ...req.context, result: 'started' });
      res.once('finish', () => logger.log(res.statusCode >= 500 ? 'ERROR' : res.statusCode >= 400 ? 'WARN' : 'INFO', 'request.completed', { ...req.context, statusCode: res.statusCode, durationMs: Math.round((performance.now() - started) * 100) / 100, result: res.statusCode >= 400 ? 'rejected' : 'success' }));
    }
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  app.use(express.urlencoded({ extended: false, limit: '4kb' }));
  mountAuthentication(app, config, verifier, logger);
  app.get('/health', async (req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', service: config.serviceName, database: config.database, authenticationConfigured: config.authConfigured });
  });
  app.get('/api/public/featured', async (req, res) => res.json(await repository.featured()));
  app.use('/api', jwtGuard(verifier, logger));
  app.get('/api/me', (req, res) => res.json({ subjectFingerprint: req.identity.subjectHash, role: req.identity.role, permissions: req.identity.permissions }));
  app.get('/api/auth/claims', (req, res) => res.json(safeClaims(req.identity)));
  app.get('/api/catalog', async (req, res) => {
    const kind = req.query.kind || 'all';
    if (!['all', 'movie', 'series'].includes(kind)) throw new AppError(400, 'VALIDATION_ERROR', 'Filtro de catálogo no válido.');
    res.json(await repository.catalog({ ...pagination(req.query), kind }));
  });
  app.get('/api/stats', async (req, res) => res.json(await repository.statistics(statisticsQuery(req.query))));
  app.post('/api/series-with-season', async (req, res) => res.status(201).json(await service.createBundle(req.body, req.context)));
  for (const [route, kind] of [['movies', 'movie'], ['series', 'series'], ['seasons', 'season']]) {
    app.get('/api/' + route, async (req, res) => {
      const options = pagination(req.query);
      if (req.query.series_id != null) options.seriesId = identifier(req.query.series_id);
      res.json(await repository.list(kind, options));
    });
    app.get('/api/' + route + '/:id', async (req, res) => res.json(await repository.details(kind, identifier(req.params.id))));
    app.post('/api/' + route, async (req, res) => res.status(201).json(await service.create(kind, req.body, req.context)));
    app.patch('/api/' + route + '/:id', async (req, res) => res.json(await service.update(kind, identifier(req.params.id), req.body, req.context)));
    app.delete('/api/' + route + '/:id', async (req, res) => res.json(await service.remove(kind, identifier(req.params.id), req.context)));
  }
  app.use(express.static(fileURLToPath(new URL('../public/', import.meta.url)), { dotfiles: 'deny', index: 'index.html' }));
  app.use((req, res, next) => next(missing()));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const normalized = normalizeError(error);
    logger.log(normalized.status >= 500 ? 'ERROR' : 'WARN', 'request.error', { ...req.context, statusCode: normalized.status, code: normalized.code, errorClass: error.name || 'Error', sqlstate: /^[0-9A-Z]{5}$/.test(error.code || '') ? error.code : null, result: 'error' });
    if (normalized.status === 401) res.set('www-authenticate', 'Bearer');
    res.status(normalized.status).json(errorBody(normalized, req.context?.requestId));
  });
  return app;
}
