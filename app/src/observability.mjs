import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const secretKey = /password|passwd|contrasena|contraseña|authorization|cookie|secret|token|csrf|api[_-]?key|connection.?string/i;
export function redactText(value) {
  return String(value)
    .replace(/\b(?:Bearer|Basic)\s+[\w.\-+=/]+/gi, '[credencial omitida]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[JWT omitido]')
    .replace(/(postgres(?:ql)?:\/\/[^:\s]+:)[^@\s]+/gi, '$1***')
    .replace(/(["']?(?:password|secret|token|api[_-]?key|authorization)["']?\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;}&]+)/gi, '$1***')
    .slice(0, 1500);
}
export function redact(value, depth = 0) {
  if (depth > 6) return '[estructura omitida]';
  if (typeof value === 'string') return redactText(value);
  if (Array.isArray(value)) return value.slice(0, 50).map(item => redact(item, depth + 1));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, secretKey.test(key) ? '***' : redact(item, depth + 1)]));
  return value;
}

export function createLogger(config, { consoleOutput = true } = {}) {
  const file = resolve(config.logFile);
  mkdirSync(dirname(file), { recursive: true });
  const pending = new Set();
  const delivery = { accepted: 0, failed: 0 };
  const severity = { DEBUG: 5, INFO: 9, WARN: 13, ERROR: 17 };
  const attribute = (key, value) => ({ key, value: typeof value === 'number' ? { doubleValue: value } : { stringValue: String(value) } });
  async function send(record) {
    const attributes = Object.entries(record).filter(([k, v]) => !['@timestamp', 'level', 'service', 'operation'].includes(k) && v != null && typeof v !== 'object').map(([k, v]) => attribute(k, v));
    const payload = { resourceLogs: [{ resource: { attributes: [attribute('service.name', config.serviceName), attribute('deployment.environment.name', config.environment)] }, scopeLogs: [{ scope: { name: 'lumina-catalog' }, logRecords: [{ timeUnixNano: String(BigInt(Date.parse(record['@timestamp'])) * 1000000n), severityNumber: severity[record.level] || 9, severityText: record.level, body: { stringValue: JSON.stringify(record) }, attributes }] }] }] };
    try {
      const response = await fetch(config.otlpURL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(3000) });
      if (!response.ok) throw new Error('OTLP rechazado');
      delivery.accepted++;
    } catch { delivery.failed++; }
  }
  return {
    file, delivery,
    log(level, operation, data = {}) {
      const record = { ...redact(data), '@timestamp': new Date().toISOString(), level, service: config.serviceName, environment: config.environment, operation, result: data.result || (level === 'ERROR' ? 'error' : 'success') };
      appendFileSync(file, JSON.stringify(record) + '\n', 'utf8');
      if (consoleOutput) console.log(JSON.stringify(record));
      if (config.otlpURL) {
        const task = send(record);
        pending.add(task);
        task.finally(() => pending.delete(task));
      }
      return record;
    },
    async flush() { await Promise.allSettled([...pending]); return { ...delivery }; }
  };
}
