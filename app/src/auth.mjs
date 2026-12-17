import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify } from 'jose';
import session from 'express-session';
import oidc from 'express-openid-connect';
import { AppError } from './errors.mjs';

export const fingerprint = value => createHash('sha256').update(String(value)).digest('hex').slice(0, 12);
export const permissionFor = method => ['GET', 'HEAD', 'OPTIONS'].includes(method) ? 'read:catalog' : 'write:catalog';

export function createJwtVerifier(config, { key } = {}) {
  const jwks = key || (config.issuer ? createRemoteJWKSet(new URL('.well-known/jwks.json', config.issuer), { timeoutDuration: 5000 }) : null);
  const revoked = new Set();
  return {
    revoke(token) { if (token) revoked.add(createHash('sha256').update(token).digest('hex')); },
    async verify(token) {
      if (!jwks || revoked.has(createHash('sha256').update(token).digest('hex'))) throw new AppError(401, 'INVALID_TOKEN', 'La credencial no es válida o ya terminó su sesión.');
      try {
        const result = await jwtVerify(token, jwks, { algorithms: ['RS256'], issuer: config.issuer, audience: config.audience, requiredClaims: ['sub', 'iss', 'aud', 'iat', 'exp'] });
        const permissions = Array.isArray(result.payload.permissions) ? result.payload.permissions.filter(p => ['read:catalog', 'write:catalog'].includes(p)) : [];
        return { subject: result.payload.sub, subjectHash: fingerprint(result.payload.sub), permissions, role: permissions.includes('write:catalog') ? 'administrador' : permissions.includes('read:catalog') ? 'consulta' : 'sin permisos', claims: result.payload, header: result.protectedHeader };
      } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError(401, error?.code === 'ERR_JWT_EXPIRED' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN', 'La credencial no es válida o ha vencido.');
      }
    }
  };
}

export function jwtGuard(verifier, logger) {
  return async (req, res, next) => {
    try {
      const authorization = req.get('authorization') || '';
      const match = /^Bearer ([A-Za-z0-9._~-]+)$/.exec(authorization);
      if (!match) throw new AppError(401, 'UNAUTHENTICATED', 'Inicia sesión para acceder a este recurso.');
      const identity = await verifier.verify(match[1]);
      if (!identity.permissions.includes(permissionFor(req.method))) throw new AppError(403, 'FORBIDDEN', 'Tu perfil no tiene permiso para realizar esta operación.');
      req.identity = identity;
      req.context.subjectHash = identity.subjectHash;
      req.context.role = identity.role;
      next();
    } catch (error) {
      logger.log('WARN', error.status === 403 ? 'access.denied' : 'authentication.rejected', { ...req.context, statusCode: error.status || 401, result: 'rejected', code: error.code || 'INVALID_TOKEN' });
      next(error);
    }
  };
}

export function safeClaims(identity) {
  const p = identity.claims;
  return { algorithm: identity.header.alg, keyId: identity.header.kid || null, issuer: p.iss, audience: p.aud, subjectFingerprint: identity.subjectHash, issuedAt: p.iat, expiresAt: p.exp, permissions: identity.permissions, role: identity.role, signatureVerified: true };
}

export function mountAuthentication(app, config, verifier, logger) {
  app.use(session({ name: 'lumina.browser', secret: config.sessionSecret, resave: false, saveUninitialized: false, cookie: { httpOnly: true, secure: config.production, sameSite: 'lax', maxAge: 3600000 } }));
  app.use((req, res, next) => { req.session.csrf ||= randomBytes(32).toString('base64url'); next(); });
  if (config.authConfigured) {
    app.use(oidc.auth({
      issuerBaseURL: config.issuer, baseURL: config.baseURL, clientID: config.clientID,
      clientSecret: config.clientSecret, secret: config.oidcSecret,
      authRequired: false, auth0Logout: true,
      authorizationParams: { response_type: 'code', audience: config.audience, scope: 'openid profile email read:catalog write:catalog' },
      routes: { login: false, logout: false, callback: '/auth/callback' },
      session: { name: 'lumina.oidc', cookie: { secure: config.production, sameSite: 'Lax' } },
      transactionCookie: { name: 'lumina.transaction' },
      afterCallback: async (req, res, authSession) => {
        logger.log('INFO', 'authentication.succeeded', { ...req.context, provider: authSession.user?.sub?.split('|')[0] || 'auth0', result: 'success' });
        return authSession;
      }
    }));
  }
  function csrf(req, res, next) {
    const supplied = req.get('x-csrf-token') || req.body?.csrf;
    const expected = req.session.csrf;
    const origin = req.get('origin');
    const originInvalid = Boolean(origin && origin !== new URL(config.baseURL).origin);
    const tokenValid = typeof supplied === 'string' && Buffer.byteLength(supplied) === Buffer.byteLength(expected) && timingSafeEqual(Buffer.from(supplied), Buffer.from(expected));
    if (originInvalid || !tokenValid) {
      logger.log('WARN', 'csrf.rejected', { ...req.context, reason: originInvalid ? 'origin' : 'credential', originState: !origin ? 'absent' : origin === 'null' ? 'opaque' : originInvalid ? 'other-origin' : 'same-origin', result: 'rejected' });
      return next(new AppError(403, 'CSRF_REJECTED', 'La sesión de la página cambió. Vuelve a cargarla.'));
    }
    next();
  }
  app.get('/auth/login', async (req, res) => {
    if (!config.authConfigured) throw new AppError(503, 'AUTH_NOT_CONFIGURED', 'El acceso se está preparando. Intenta más tarde.');
    const params = req.query.provider === 'google' ? { connection: 'google-oauth2' } : {};
    logger.log('INFO', 'authentication.started', { ...req.context, provider: req.query.provider === 'google' ? 'google' : 'auth0', result: 'started' });
    await res.oidc.login({ returnTo: '/', authorizationParams: params });
  });
  app.get('/auth/session', async (req, res) => {
    let identity = null;
    if (req.oidc?.isAuthenticated() && req.oidc.accessToken?.access_token) {
      try { identity = await verifier.verify(req.oidc.accessToken.access_token); } catch { identity = null; }
    }
    res.json({ authenticated: Boolean(identity), available: config.authConfigured, csrf: req.session.csrf, user: identity ? { name: req.oidc.user.name || 'Mi cuenta', role: identity.role, permissions: identity.permissions } : null });
  });
  app.post('/auth/access-token', csrf, async (req, res) => {
    if (!req.oidc?.isAuthenticated() || !req.oidc.accessToken?.access_token) throw new AppError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar.');
    await verifier.verify(req.oidc.accessToken.access_token);
    res.json({ access_token: req.oidc.accessToken.access_token, token_type: 'Bearer' });
  });
  app.post('/auth/logout', csrf, async (req, res, next) => {
    verifier.revoke(req.oidc?.accessToken?.access_token);
    logger.log('INFO', 'authentication.logout', { ...req.context, result: 'success' });
    req.session.destroy(async error => {
      if (error) return next(error);
      res.clearCookie('lumina.browser', { httpOnly: true, secure: config.production, sameSite: 'lax' });
      if (req.oidc?.isAuthenticated()) {
        try { return await res.oidc.logout({ returnTo: config.baseURL }); } catch (logoutError) { return next(logoutError); }
      }
      res.redirect('/');
    });
  });
}
