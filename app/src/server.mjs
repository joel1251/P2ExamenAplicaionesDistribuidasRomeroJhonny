import pg from 'pg';
import { configuration } from './config.mjs';
import { createLogger } from './observability.mjs';
import { createApplication } from './application.mjs';

const config = configuration();
const logger = createLogger(config);
const pool = new pg.Pool(config.databaseOptions);
pool.on('error', () => logger.log('ERROR', 'database.pool_error', { result: 'error' }));
await pool.query('SELECT 1');
const app = createApplication(config, { pool, logger });
const server = app.listen(config.port, '127.0.0.1', () => logger.log('INFO', 'service.started', { port: config.port, database: config.database, authConfigured: config.authConfigured, result: 'ready' }));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  server.close(async () => { await logger.flush(); await pool.end(); process.exit(0); });
});
