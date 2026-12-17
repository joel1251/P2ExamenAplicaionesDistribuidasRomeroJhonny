Repositorio público: [P2ExamenAplicaionesDistribuidasRomeroJhonny](https://github.com/joel1251/P2ExamenAplicaionesDistribuidasRomeroJhonny)

<div align="center">
  <img src="app/public/mark.svg" alt="Emblema de Lúmina" width="88" />
  <h1>LÚMINA</h1>
  <p><strong>Historias que conectan</strong></p>
  <h3>Examen práctico · Segundo parcial · Aplicaciones Distribuidas</h3>
  <p><strong>Romero Jhonny</strong></p>
  <p>Catálogo de streaming · Identidad federada · Transacciones · Observabilidad</p>
  <p><a href="#inicio-rápido">Inicio rápido</a> · <a href="#pruebas-y-reproducción">Pruebas</a> · <a href="docs/ARQUITECTURA.md">Arquitectura</a> · <a href="docs/GUIA_CAPTURAS.md">Evidencias</a></p>
</div>

---

## El proyecto

Examen práctico de Aplicaciones Distribuidas. Base docente NetflixDB, PostgreSQL, Node.js/Express, Auth0 + Google y Grafana/Loki. Interfaz propia en HTML/CSS/JavaScript, con recursos SVG y composiciones CSS originales. Los trabajos anteriores se consultaron como referencia técnica y permanecieron intactos.

| Área | Tecnología y propósito |
| :--- | :--- |
| **Interfaz** | HTML, CSS y JavaScript; catálogo y administración |
| **Backend** | Node.js 22 y Express 5; API REST y validación |
| **Persistencia** | PostgreSQL 18; integridad y SQL parametrizado |
| **Seguridad** | Auth0 + Google, OAuth 2.0 / OIDC y JWT RS256 |
| **Diseño** | SRP, DIP y patrón Observer para auditoría |
| **Transacciones** | Serie + primera temporada con COMMIT / ROLLBACK |
| **Observabilidad** | Grafana / Loki y correlación por `requestId` |

### Resultados registrados

| Verificación | Resultado |
| :--- | :---: |
| Pruebas unitarias | **32 / 32** |
| Integración con HTTP y PostgreSQL | **41 / 41** |
| Reproducción desde ZIP y base nueva | **Aprobada** |
| Código publicado frente al probado | **Hashes coincidentes** |
| Secretos reales detectados en la copia revisada | **0** |
| Capturas originales al cierre técnico | **54 PNG · 1920 × 1080** |

> Resultados de ejecuciones guardadas del **17 de diciembre de 2026**. La integración utiliza un JWKS local controlado; el inicio real con Google/Auth0 se comprobó por separado.

## Inicio rápido

Requisitos: **Node.js 22.12 o superior**, **PostgreSQL 18** y **Docker con Compose** para observabilidad. Los scripts están orientados a Windows y PowerShell.

```powershell
git clone https://github.com/joel1251/P2ExamenAplicaionesDistribuidasRomeroJhonny.git
cd P2ExamenAplicaionesDistribuidasRomeroJhonny
npm --prefix app ci
powershell -NoProfile -File scripts/setup-postgres.ps1
docker compose -f infra/observabilidad/compose.yml up -d
```

Completa los parámetros privados de Auth0 en `app/.env`, siguiendo [Auth0 y permisos](#auth0-y-permisos). Después inicia la aplicación:

```powershell
cd app
npm start
```

### Organización

```text
app/
  public/                 Interfaz y recursos originales
  src/                    API, seguridad, servicios y repositorios
  test/                   Pruebas unitarias e integración
database/
  originales/             SQL docente y procedencia
  demo-lumina.sql          Demostración adicional idempotente
infra/observabilidad/      Stack local Grafana / Loki
scripts/                  Preparación y verificaciones
docs/                     Arquitectura, matrices y guía de capturas
evidence/                 Bitácora y referencia SQL publicable
```

Las capturas privadas, credenciales y archivos de ejecución permanecen en la carpeta local del examen. La asistencia de IA se declara en este README y en la bitácora.

---

## Funcionalidades verificadas

- Catálogo paginado, búsqueda por título, filtros de películas/series, detalles y temporadas relacionadas.
- Estadísticas semanales y semestrales de view_summary, con selección de fecha y clasificación.
- CRUD completos de movie, tv_show y season, con validación, SQL parametrizado y protección de integridad.
- Login real Google mediante Auth0, JWT RS256 verificado en backend con JWKS, emisor, audiencia y vencimiento; permisos de lectura/escritura y cierre de sesión.
- Creación de serie y primera temporada en una transacción con COMMIT/ROLLBACK; Observer de auditoría tras confirmar.
- Logs NDJSON + OTLP consultados realmente en Grafana/Loki y correlacionados mediante requestId.
- Respuestas de error uniformes, sin secretos, tokens completos ni trazas internas en el cuerpo HTTP.

No se requiere reproducir video: la plataforma administra y consulta el catálogo del conjunto docente.

## Entorno reproducible

Se verificó con Node.js 22.18.0, npm 10.9.3 y PostgreSQL 18.4 en Windows. Dependencias fijadas por package-lock.json; imagen de observabilidad fijada por digest en el archivo Compose. El script local presupone PostgreSQL en C:\Program Files\PostgreSQL\18\bin y puertos disponibles 3100, 3101, 3103, 4320 y 55435.

Desde esta raíz:

    npm --prefix app ci
    powershell -NoProfile -File scripts/setup-postgres.ps1
    docker compose -f infra/observabilidad/compose.yml up -d

El instalador crea un clúster exclusivo en runtime/postgres, usuario lumina_owner y bases netflix_exam / netflix_exam_test. Importa el SQL original solo si la base no existe y conserva la configuración existente. Genera contraseñas aleatorias y secretos de sesión privados en runtime/database-private.json y app/.env; no se publican. No utiliza instalaciones o bases de trabajos anteriores.

Completar localmente los parámetros Auth0 de app/.env y ejecutar:

    cd app
    npm start

Aplicación: http://localhost:3100  
Grafana: http://127.0.0.1:3101  
Loki: http://127.0.0.1:3103  
OTLP: http://127.0.0.1:4320/v1/logs

La selección pública muestra ocho títulos; el catálogo completo y sus API requieren JWT. La aplicación enlaza a Universal Login y a la conexión Google autorizada para esta aplicación.

## Auth0 y permisos

Configurar una Regular Web Application y una API exclusiva:

| Parámetro | Valor |
|---|---|
| Callback | http://localhost:3100/auth/callback |
| Logout permitido | http://localhost:3100 |
| Identificador de API / audiencia | https://lumina-exam-api |
| Algoritmo | RS256 |
| Vida del access token utilizada | 300 segundos |
| API RBAC | Activado |
| Incluir permissions en access token | Activado |
| Lumina Consulta | read:catalog |
| Lumina Administrador | read:catalog y write:catalog |

Habilitar Google para la aplicación, asignar al usuario únicamente el rol del examen que corresponda y obtener un JWT nuevo después de modificar roles. Dominio, client ID y client secret se introducen en el .env privado; no se incluyen valores privados en el repositorio. No se necesita Management API ni acceso de máquina a máquina.

El backend obtiene los permisos del claim firmado permissions; un campo role aportado por el cliente no concede privilegios. La misma identidad institucional se probó primero con consulta y luego con administrador: no se presenta como dos usuarios diferentes.

El cierre termina las sesiones de Lúmina y Auth0; la cuenta Google del navegador puede permanecer abierta. Se comprobó que Auth0 vuelve a pedir autenticación tras el cierre. Los JWT duran cinco minutos y después se debe iniciar sesión otra vez. La revocación implementada es local al proceso, no una revocación global de Auth0. Las sesiones locales usan memoria; reiniciar el servidor exige renovarlas. PostgreSQL conserva los datos.

## Datos y persistencia

Original docente importado sin mezclar StockFlow:

| Tabla | Filas originales |
|---|---:|
| movie | 12.226 |
| tv_show | 4.875 |
| season | 8.900 |
| view_summary | 38.785 |

Se respetaron las fechas nulas, títulos, duplicados y relaciones del SQL original. No se impusieron restricciones nuevas que invalidaran el conjunto docente. Los tres scripts de motores se analizaron; la importación usa exclusivamente netflixdb-postgres.sql, cuya procedencia y hash se conservan en database/originales.

En la ejecución del examen se creó además una demostración propia: «Lúmina: Memorias de la Mitad del Mundo» con una primera temporada, «Ecuador: historias que conectan». Los conteos actuales son 12.226 / 4.876 / 8.901 / 38.785. Las cuatro tablas originales conservan sus filas y digest; la pareja nueva persistió después de reiniciar el backend. El SQL opcional database/demo-lumina.sql reproduce esa demostración después de preparar las bases originales; PostgreSQL asigna los IDs y pueden diferir de los números históricos de las capturas.

## API y arquitectura

Arquitectura y responsabilidades: docs/ARQUITECTURA.md.

| Acceso | Rutas |
|---|---|
| Público | GET /health, GET /api/public/featured |
| Lectura autenticada | GET /api/catalog, /api/stats, /api/me, /api/auth/claims |
| CRUD | GET/POST /api/movies, /api/series, /api/seasons |
| Registro individual | GET/PATCH/DELETE /api/{movies,series,seasons}/:id |
| Negocio transaccional | POST /api/series-with-season |

Todas las rutas /api salvo /api/public/featured requieren Bearer JWT; GET requiere read:catalog y las escrituras write:catalog. Se conservan únicamente claims seguros para la pantalla de sesión. Los formularios de sesión requieren CSRF y origen permitido. La política de referencia same-origin permite el formulario legítimo sin aceptar Origin:null.

## Pruebas y reproducción

Desde app, después de preparar app/.env:

    npm test
    npm run test:integration

Resultados verificados: 32/32 pruebas unitarias y 41/41 de integración. Estas últimas usan PostgreSQL y HTTP reales, con firmas RS256 y JWKS local controlado; NO equivalen a un inicio real en Auth0. Las capturas y trazas del navegador documentan por separado Google/Auth0 real, lectura, administración, expiración y cierre.

La suite modifica únicamente netflix_exam_test en el puerto 55435 y comprueba que todas sus filas originales queden idénticas tras limpiar sus propios registros. Las secuencias avanzan normalmente. Incluye CRUD, permisos, JWT inválido/vencido, errores 400/401/403/404/409/500, COMMIT, ROLLBACK tras la primera escritura, aislamiento y correlación real en Loki. El 500 y el fallo que provoca ROLLBACK se inducen solo en dependencias de prueba, sin rutas públicas para forzar fallos.

Verificación adicional de solo lectura desde esta raíz:

    node --env-file=app/.env scripts/verify-runtime.mjs

Consulta conteos, digest de las semillas, datos demostrativos persistidos, HTTP público/protegido y logs nuevos correlacionados en Loki; guarda un JSON con fecha. Conserva la referencia main-seed-baseline-before-ui-crud.json.

Para ejecutar con transcripción PowerShell:

    powershell -NoProfile -File scripts/verify-terminal.ps1 -Stage Unit
    powershell -NoProfile -File scripts/verify-terminal.ps1 -Stage Integration
    powershell -NoProfile -File scripts/verify-terminal.ps1 -Stage Database

Las transcripciones reales están en evidence/resultados. El usuario tomó manualmente las capturas de PowerShell con Windows+ImprPant: 056 unitarias, 057 integración y 058 PostgreSQL/persistencia. Se revisaron contenido, fecha, resolución y hash antes de copiar sus PNG originales. El control nativo no expuso esa ventana para fotografiarla automáticamente.

## Observabilidad y evidencias

En Grafana → Explore → Loki:

    {service_name="lumina-streaming"} | json
    {service_name="lumina-streaming"} | json | requestId="ID_DE_LA_RESPUESTA"

Para los casos controlados de integración se usa service_name="lumina-verification". Reutilizar un requestId realmente devuelto y ajustar el rango de tiempo de la consulta. No confundir esos casos con la sesión real del proveedor.

Las capturas locales originales, manifiesto, bitácora, respuestas HTTP y consultas SQL se conservan en evidence. La guía relaciona cada PNG con su procedimiento, resultado y requisito. Los PNG no se redimensionaron ni retocaron. Desde la captura 010 se usan Windows+ImprPant y copia byte a byte desde Pictures/Screenshots; los originales se conservan. La captura 050 registra un fallo de cierre y la 051 su corrección: ambas permanecen.

Las imágenes originales pueden contener datos visibles del perfil o del selector de cuentas; no forman parte de la copia de código para publicación. El repositorio público contiene solo la copia revisada sin secretos. El informe institucional lo elabora el estudiante.

## Asistencia de inteligencia artificial

Implementación y revisiones asistidas por OpenAI Codex: app/src/*.mjs; app/public/index.html, styles.css, app.js y mark.svg; pruebas unitarias y de integración; scripts de preparación, verificación, capturas y configuración local; Compose y documentos técnicos. Se utilizaron PowerShell/exec, Node.js, Python y control nativo de Microsoft Edge. Antigravity no modificó los recursos nuevos durante esta implementación; los trabajos previos sirvieron como referencia.

El detalle de cambios, fallos reales, correcciones, comandos y herramientas está centralizado en evidence/bitacora.md y este README. No se atribuye el código generado por IA al estudiante ni se inventan reflexiones personales.

Corrección técnica consultada: [MDN: efecto de Referrer-Policy sobre Origin](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy).


## Cierre de verificación

54 capturas originales locales (hasta061; saltos documentados).056 unitarias32/32,057 integración41/41,058 persistencia PostgreSQL,059 reproducción limpia desde ZIP/base nueva y060 publicación pública. Código de aplicación publicado idéntico por SHA256 al ejecutado en la reproducción; cero secretos reales detectados. Pruebas con JWKS controlado y login real Google/Auth0 diferenciados. Índice técnico completo: docs/GUIA_CAPTURAS.md. Las imágenes privadas y credenciales permanecen fuera del repositorio. El informe lo elabora el estudiante.

La captura061 documenta el repositorio con apellido Romero;060 conserva la publicacion inicial. Total actualizado:54PNG originales.

