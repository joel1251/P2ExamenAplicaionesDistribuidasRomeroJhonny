# Arquitectura del examen

## Componentes y responsabilidades

| Componente | Responsabilidad |
|---|---|
| public/app.js, index.html, styles.css | Catálogo, navegación, formularios, render seguro y estado de sesión en memoria |
| application.mjs | Composición Express, rutas, contexto requestId y manejador de errores |
| auth.mjs | OIDC Auth0, JWT/JWKS RS256, autorización y protección CSRF |
| validation.mjs | Tipos, rangos, fechas, campos admitidos e identificadores |
| services.mjs | Reglas de negocio y coordinación de la operación serie + temporada |
| repositories.mjs | Consultas PostgreSQL parametrizadas y transacción en una conexión |
| events.mjs | Publicación de eventos y observador de auditoría |
| observability.mjs | Registro NDJSON, redacción y exportación OTLP |
| PostgreSQL | Persistencia, identidad, restricciones y transacciones |
| Grafana/Loki | Ingesta OTLP, búsqueda y correlación efectiva de logs |

Navegador → Express → guard JWT → servicio → repositorio → PostgreSQL. En autenticación, Express usa Authorization Code con el proveedor Auth0, que integra Google; el secreto permanece en backend. El navegador conserva el access token en memoria para enviar Authorization, nunca en localStorage.

## SOLID y patrón

SRP: validación, autenticación, persistencia, negocio y transporte HTTP tienen módulos separados. CatalogService coordina reglas de negocio; no construye SQL ni envía HTTP.

DIP: CatalogService recibe repository y events por constructor; la composición concreta ocurre en createApplication. Las pruebas inyectan colaboradores y un verificador con JWKS controlado sin modificar el servicio de producción.

Observer: EventBus mantiene suscriptores; AuditObserver reacciona a operaciones confirmadas y escribe auditoría. La publicación ocurre tras completar el trabajo y COMMIT. Un fallo del observador se registra y no transforma una transacción ya confirmada en un supuesto fallo de negocio.

## ACID

La operación POST /api/series-with-season valida ambas entidades y ejecuta BEGIN, INSERT tv_show, INSERT season con el ID generado y COMMIT usando el mismo cliente del pool. Ante fallo ejecuta ROLLBACK y libera el cliente en finally.

- Atomicidad: la prueba provoca un SQLSTATE 23502 después de la primera escritura; al terminar quedan cero filas parciales.
- Consistencia: claves foráneas y validaciones; el borrado real de una serie con temporada devuelve 409 y conserva las filas.
- Aislamiento: una segunda conexión no observa la inserción sin COMMIT; después sí.
- Durabilidad: los datos confirmados se recuperaron desde otra conexión y después de reiniciar el backend. No se afirma haber realizado un reinicio físico del motor en esa comprobación.

## Errores y observabilidad

Los errores incluyen code, message y requestId. Se traducen validación a 400, credencial a 401, permisos/CSRF a 403, ausencia a 404, conflictos PostgreSQL a 409 y fallos internos a 500 seguro. La disponibilidad de PostgreSQL se distingue mediante 503.

El mismo requestId acompaña recepción, error, transacción, auditoría y finalización. Se registran método, ruta sin query sensible, estado, duración y huella de identidad; se redactan secretos, cookies y tokens. NDJSON local y OTLP permiten conservar respaldo y consultar en Loki.

## Alcance operativo

Entorno académico local con puertos loopback y Grafana anónimo de consulta. Las sesiones y la lista de revocación son locales al proceso; no constituyen infraestructura distribuida de sesión ni revocación global. El JWT caduca en cinco minutos y exige nuevo inicio. No se implementó distribución de video porque el alcance docente es el catálogo y su administración.

