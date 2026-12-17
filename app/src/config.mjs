export function configuration(env = process.env) {
  const domain = (env.AUTH0_DOMAIN || '').trim();
  if (domain && !/^[a-zA-Z0-9.-]+$/.test(domain)) throw new Error('AUTH0_DOMAIN debe ser un dominio, sin ruta.');
  const port = Number(env.PORT || 3100);
  const baseURL = env.BASE_URL || 'http://localhost:' + port;
  const config = {
    port, baseURL, production: env.NODE_ENV === 'production',
    database: env.PGDATABASE || 'netflix_exam',
    databaseOptions: {
      host: env.PGHOST || '127.0.0.1', port: Number(env.PGPORT || 55435),
      user: env.PGUSER || 'lumina_owner', password: env.PGPASSWORD,
      database: env.PGDATABASE || 'netflix_exam', max: 10,
      connectionTimeoutMillis: 5000, idleTimeoutMillis: 10000,
      statement_timeout: 10000, application_name: 'lumina-streaming'
    },
    auth0Domain: domain, clientID: env.AUTH0_CLIENT_ID || '',
    clientSecret: env.AUTH0_CLIENT_SECRET || '',
    audience: env.AUTH0_AUDIENCE || 'https://lumina-exam-api',
    issuer: domain ? 'https://' + domain + '/' : '',
    sessionSecret: env.SESSION_SECRET || '',
    oidcSecret: env.AUTH0_SESSION_SECRET || '',
    serviceName: env.SERVICE_NAME || 'lumina-streaming',
    environment: env.APP_ENV || 'examen',
    logFile: env.LOG_FILE || '../evidence/logs/application.ndjson',
    otlpURL: env.OTLP_LOGS_URL || ''
  };
  config.authConfigured = Boolean(domain && config.clientID && config.clientSecret && config.oidcSecret);
  return config;
}
