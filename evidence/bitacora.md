# Bitácora verificable

## 2026-12-17T11:05:53.793692-05:00 — Inicio autorizado
Se guardaron el contexto recuperado, la matriz y las 49 capturas previstas antes de implementar. Orígenes anteriores intactos. La revisión previa fue estática; no se atribuyen sus resultados a este examen.

Asistencia IA: OpenAI Codex; herramientas PowerShell/exec, Python para lectura y escritura de documentos técnicos, y control nativo de Edge. Código futuro asistido se identificará aquí y en README, con comentarios fuente exclusivamente técnicos.

Edge: control nativo y maximización comprobados. Acceso DOM no disponible. Captura de inspección recibida como JPEG; pendiente exportación PNG nativa. PowerShell UI: automatización prohibida por la habilidad computer-use; comandos mediante exec, salidas a archivos y eventual captura manual agrupada.

## 2026-12-17T11:44:57.950378-05:00 — Base, plataforma y primera captura
PostgreSQL 18.4, clúster exclusivo runtime/postgres, puerto 55435. Importación completa: movie 12226, tv_show 4875, season 8900, view_summary 38785. Copia netflix_exam_test creada. El primer comando esperó la tubería de pg_ctl; se detuvo únicamente su proceso PowerShell y se continuó sin reinicializar. Se conservan ambos database-import*.txt.

Dependencias Node instaladas con caché en runtime; npm reportó cero vulnerabilidades. Grafana/Loki iniciado con contenedor/volumen lumina-exam independientes y digest fijado. Health y vista previa HTTP verificados; Auth0 pendiente de configuración.

Implementaciones asistidas por OpenAI Codex: app/src/{config,errors,validation,observability,events,repositories,services,auth,application,server}.mjs y app/public/{index.html,styles.css,app.js,mark.svg}; infraestructura y setup-postgres.ps1. Referencias de registros, errores, patrones y OIDC anteriores leídas sin modificar sus orígenes.

Captura 009: PNG nativo 1920x1080, exportado desde portapapeles/Paint sin escalado. Paint recordó la carpeta de autenticación y guardó por error el nuevo Sin título.png (371303 bytes, 11:37:24) allí; se trasladó exclusivamente esa nueva exportación a evidence/capturas/009_estado_sin_sesion.png, sin sustituir archivos existentes. Se comprobó ausencia del archivo accidental en el origen.

Auth0: sesión administrativa existente confirmada, formulario nuevo preparado; autorización puntual para credenciales/acceso persistente solicitada mediante pregunta asíncrona.

## 2026-12-17T12:25:32.898578-05:00 — Verificaciones y método de captura
32/32 pruebas unitarias y 41/41 verificaciones PostgreSQL/HTTP aprobaron. Integración con identidad RS256 controlada y JWKS local, claramente distinta de Auth0/Google reales. Las cuatro tablas de netflix_exam_test quedaron con igual conteo y hash fila por fila. Loki devolvió registros reales correlacionados; consulta guardada en loki-correlated-integration.json, captura de Grafana todavía pendiente.

El usuario autorizó expresamente los recursos Auth0 exclusivos de Lúmina y pidió abandonar Paint. A partir de la captura 010: PNG nativos nuevos en Pictures/Screenshots; identificar por fecha y nombre nuevo, revisar, copiar byte por byte y numerar solo la copia. Conservar originales y PNG 003/009 anteriores sin cambios. No usar PowerPoint ni editar capturas.

### 2026-12-17T17:32:11.649750+00:00 — 010_auth0_api_preparacion.png
Auth0: formulario real de creación de Lumina Streaming API, audiencia https://lumina-exam-api, RS256 y autorización por aplicación.

Formulario real con identificador https://lumina-exam-api, RS256 y autorización por aplicación; todavía no se ha pulsado Create.

Preparación de una API exclusiva. Audiencia y algoritmo coinciden con el diseño; acceso limitado por aplicación. No acredita todavía que la API haya sido creada.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (2).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T17:38:22.713839+00:00 — 011_auth0_api_creada.png
Crear la API autorizada de Lúmina y comprobar su configuración guardada.

API creada y guardada en Auth0 con audiencia https://lumina-exam-api y vigencias máxima e implícita de 300 segundos.

La URL contiene el identificador del recurso API persistente. Ambas vigencias coinciden para cumplir la restricción de Auth0 y permitir comprobar expiración real en cinco minutos.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (3).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T17:40:46.018833+00:00 — 012_auth0_rbac_permisos_jwt.png
Comprobar RBAC y la inclusión de permisos en los access tokens de la API propia del examen.

API propia del examen con Enable RBAC y Add Permissions in the Access Token activados; cambios guardados.

Auth0 aplicará los permisos de usuario a esta API e incluirá el claim permissions usado por el backend. Esta imagen muestra configuración, no un inicio de sesión real.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (4).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T12:42:06.471650-05:00 — Credenciales locales del examen
Se configuraron AUTH0_DOMAIN, AUTH0_CLIENT_ID, AUTH0_CLIENT_SECRET y AUTH0_AUDIENCE en app/.env. La credencial se transfirió entre herramientas con RSA-OAEP SHA-256; no se imprimió en claro y se retiró la clave privada efímera tras escribirla. No se reutilizaron credenciales ni archivos .env de StockFlow. El login real sigue pendiente de permisos, roles y acceso delegado.

### 2026-12-17T17:44:44.513735+00:00 — 013_auth0_scopes_catalogo.png
Definir y guardar read:catalog y write:catalog en Lumina Streaming API.

read:catalog y write:catalog guardados en Lumina Streaming API, con descripciones de consulta y administración.

Los permisos pertenecen a la audiencia exclusiva del examen. Serán asignados a roles distintos y comprobados criptográficamente en el backend.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (5).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T17:48:37.772961+00:00 — 014_auth0_acceso_delegado.png
Autorizar únicamente la aplicación Lumina Streaming Exam para acceso delegado a su API.

Lumina Streaming Exam tiene 2/2 permisos en User-Delegated Access. Sus accesos Client Access y Anonymous Access permanecen sin conceder.

La aplicación web puede solicitar únicamente read:catalog y write:catalog para su propia API. Los permisos efectivos del usuario se restringen adicionalmente con RBAC. No se concede Management API.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (6).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T17:53:23.024065+00:00 — 015_auth0_roles_catalogo.png
Crear roles propios Lumina Consulta y Lumina Administrador y asignarles permisos de la API del examen.

Rol Lumina Consulta creado con un único permiso: read:catalog de Lumina Streaming API.

La consulta queda separada de la administración en Auth0. El rol no concede permisos de otras APIs ni modificación de contenidos.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (7).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T17:55:30.242957+00:00 — 016_auth0_rol_administrador.png
Crear Lumina Administrador y asignar read:catalog y write:catalog exclusivamente para la API del examen.

Rol Lumina Administrador creado con read:catalog y write:catalog, ambos de Lumina Streaming API.

El rol administrativo incluye consulta y cambios; se diferencia del rol Lumina Consulta que solo tiene lectura. La autorización se verificará también con JWT reales.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (8).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T17:58:04.187294+00:00 — 017_auth0_google_conexion.png
Comprobar la conexión Google habilitada específicamente para Lumina Streaming Exam.

Conexiones de Lumina Streaming Exam: Google/Gmail y la conexión de usuarios Auth0 aparecen habilitadas.

Verificación de disponibilidad de Google para esta aplicación nueva. No se modificó la configuración compartida del proveedor ni las conexiones de StockFlow.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (9).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T17:59:26.864493+00:00 — 018_auth0_inicio_sesion_real.png
Abrir desde Lúmina el flujo real de Auth0, conservando la pantalla de acceso o consentimiento que efectivamente aparezca.

Pantalla Universal Login de Auth0 correspondiente a Lumina Streaming Exam, con campos vacíos y opción Continue with Google.

La interfaz proviene del dominio Auth0 real. Esta captura acredita el inicio del flujo, no que la autenticación ya haya concluido.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (10).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:04:00.636284+00:00 — 019_google_flujo_real.png
Continuar con Google desde Universal Login y registrar el selector o consentimiento real que aparezca.

Google mostro el selector real de cuentas para auth0.com; no se completo aun el inicio de sesion.

Selector obtenido desde Universal Login de Lumina. El original contiene correos de perfiles del navegador: conservarlo privado y revisar su inclusion antes de publicar evidencias.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (11).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:05:30.427798+00:00 — 020_google_consentimiento_resultado.png
Seleccionar la cuenta personal ya autenticada y observar el consentimiento o retorno real a Lumina.

Auth0 mostro Authorize App para Lumina Streaming Exam con el perfil Google institucional seleccionado.

Consentimiento real del recurso del examen; aun no demuestra retorno a la aplicacion ni permisos del catalogo.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (12).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:07:10.047689+00:00 — 021_auth0_retorno_google.png
Aceptar el consentimiento previamente autorizado y observar el retorno a localhost sin capturar codigos del callback.

Retorno real desde Google/Auth0 a localhost:3100 con nombre del perfil institucional visible. El catalogo respondio 403 porque el usuario aun no tiene permisos de esta API.

Demuestra autenticacion federada y separacion de autorizacion. La etiqueta consulta inicial no implica permisos asignados; se corregira ese estado visual.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (13).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:09:04.295290+00:00 — 022_auth0_asignacion_consulta.png
Asignar unicamente Lumina Consulta al perfil Google autenticado y comprobar el permiso read:catalog.

Auth0 confirmo Roles have been assigned y muestra unicamente Lumina Consulta para el perfil Google institucional.

Rol exclusivo del examen con read:catalog; se requiere emitir un JWT nuevo para que incluya el permiso. No se alteraron roles de trabajos anteriores.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (14).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:11:31.131421+00:00 — 023_consulta_catalogo_autenticado.png
Obtener un nuevo JWT tras asignar Lumina Consulta y comprobar el catalogo completo en la interfaz.

El JWT real del perfil Lumina Consulta permitio GET /api/catalog HTTP 200; interfaz muestra 17.101 titulos y paginacion 1 de 1426.

Catalogo completo consultado en PostgreSQL con autenticacion Google/Auth0. El archivo del servidor conserva requestId c347be11-98b0-4572-ad9e-1b60d9d70107, rol consulta y estado 200.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (15).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:12:20.233844+00:00 — 024_jwt_claims_consulta.png
Mostrar la proyeccion segura de claims del JWT real, firma RS256, emisor, audiencia, expiracion y permiso de lectura.

Firma RS256 verificada por el backend con JWKS de Auth0; audiencia https://lumina-exam-api, read:catalog y rol consulta; token completo oculto.

JWT real de Google/Auth0 emitido 13:10:37 y con vencimiento 13:15:37 America/Guayaquil. La huella identifica la misma cuenta sin publicar el subject completo.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (16).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:12:50.138534+00:00 — 025_busqueda_series.png
Buscar Stranger Things en el catalogo completo con el rol de consulta.

Busqueda autenticada Stranger Things devolvio seis coincidencias reales, incluyendo pelicula y series, en una pagina.

Filtro por titulo ejecutado en PostgreSQL con consulta parametrizada, sin datos de StockFlow.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (17).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:13:15.271902+00:00 — 026_serie_detalles_temporadas.png
Abrir Stranger Things y consultar los detalles, las temporadas relacionadas y la actividad de view_summary.

Stranger Things, serie ID 92, muestra ocho temporadas relacionadas en NetflixDB y detalles reales. El perfil consulta no muestra controles de escritura.

Se conservan fechas nulas y numeracion del SQL docente, incluso la temporada 85; no se normalizan ni inventan metadatos del conjunto original.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (18).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:13:44.657108+00:00 — 027_temporada_actividad.png
Abrir la temporada original ID 120 y consultar su relacion con Stranger Things y las estadisticas de view_summary.

Temporada ID 120 muestra relacion con Stranger Things, 409 min y resumentes semanales reales: 18/01/2026, 2800000 visualizaciones y 18900000 horas.

Consulta relacionada season/tv_show/view_summary con perfil de lectura y JWT real de Auth0.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (19).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:14:23.251808+00:00 — 028_estadisticas_semanales.png
Abrir Tendencias y comprobar agregados y clasificacion semanal provenientes de view_summary.

Periodo semanal 12-18 octubre 2026: 180200000 visualizaciones, 572500000 horas y 40 registros; top visible Animals 30800000 y Below 21200000.

Agregacion real de view_summary, sin mezclar periodos semanales y semestrales.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (20).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:15:09.918039+00:00 — 029_estadisticas_semestrales.png
Cambiar de periodo semanal a semestral y comprobar agregados separados.

Periodo semestral 01/01/2024-30/06/2024: 23850700000 visualizaciones, 91133900000 horas y 15972 registros, con top Damsel/Lift.

Al cambiar duracion la consulta usa SEMI_ANNUALLY y otra fecha; no suma filas semanales al agregado semestral.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (21).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:18:13.950013+00:00 — 030_jwt_vencido_rechazo.png
Tras vencer naturalmente el JWT real, solicitar otro periodo estadistico y comprobar rechazo 401 sin exponer la credencial.

JWT real vencido naturalmente: solicitud /api/stats rechazada HTTP 401 TOKEN_EXPIRED a las 13:17:28, requestId 1f076b72-e39b-4d74-be15-e139771bc3d2.

La captura conserva el error real y los datos de la consulta anterior. Se corrige a continuacion la presentacion para vaciar estadisticas anteriores cuando falla la nueva consulta.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (22).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:19:17.045025+00:00 — 031_auth0_rol_administrador_usuario.png
Agregar Lumina Administrador al mismo perfil institucional para probar administracion con una nueva credencial, sin alterar los permisos de otros proyectos.

Auth0 muestra Lumina Consulta y Lumina Administrador asignados al mismo perfil institucional del examen.

Verificacion secuencial de roles con la misma identidad: primero consulta, despues administrador. No se presentan como dos usuarios distintos ni se modifican permisos StockFlow.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (23).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:21:05.966599+00:00 — Sesion real y correcciones asistidas

OpenAI Codex comprobo Google/Auth0 real, JWT RS256 y read:catalog, catalogo 200, busqueda, detalles, temporadas y estadisticas; vencimiento natural 401 TOKEN_EXPIRED. Capturas 019–031. La misma identidad se probo primero como consulta y luego recibio administrador; CRUD administrativo aun pendiente.

Cambios asistidos: app/src/auth.mjs distingue sin permisos; app/public/app.js presenta errores de catalogo y limpia estadisticas previas al fallar una nueva consulta; app/test/unit/jwt.test.mjs ajusta expectativa. npm test aprobo 32/32 en unit-tests-auth0-state.txt. scripts/verify-runtime.mjs consulta PostgreSQL, HTTP anonimo y Loki sin leer archivos privados a salida. Primer intento fallo por sintaxis de string_agg, corregida; fallo original conservado en live-runtime-checks.txt y ejecucion correcta en live-runtime-checks-retry.txt/JSON. No se modificaron datos.

DevTools: intento HTTP adicional no produjo solicitudes verificables; control Edge fallo, usuario cerro DevTools y se recupero. Ningun resultado se atribuye a ese intento.

### 2026-12-17T18:21:29.005920+00:00 — 032_administrador_sesion.png
Emitir un nuevo JWT mediante Google y comprobar el panel de administracion con read:catalog/write:catalog.

Nueva sesion Google/Auth0 muestra ADMINISTRADOR y panel con listado real de peliculas y controles Crear/Ver/Editar/Eliminar.

El backend autorizo consultas con el nuevo permiso firmado; se procede a crear solo registros demostrativos propios del examen.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (24).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:22:10.080367+00:00 — 033_crud_pelicula_formulario.png
Preparar una pelicula demostrativa original del examen en el formulario administrativo autenticado.

Formulario real con titulo Lumina Horizonte Andino DEMO examen, original Andean Horizon, 105 minutos, es-EC y disponibilidad global.

Preparacion de alta por administrador con JWT real; fecha opcional vacia, sin inventar fecha de estreno ni alterar peliculas originales.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (25).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:22:49.999747+00:00 — 034_crud_pelicula_creada.png
Guardar la pelicula demostrativa y comprobar su ID y persistencia en el listado administrativo.

Alta HTTP 201: pelicula ID 12227, titulo final Lumina Horizonte Andino examen, idioma ES-EC y confirmacion Contenido creado.

Lectura inmediata desde PostgreSQL confirma persistencia del nuevo registro. El titulo final observado difiere del formulario inicial y se registra tal como fue guardado.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (26).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:23:20.623411+00:00 — 035_crud_pelicula_actualizada.png
Editar titulo y duracion de la pelicula nueva ID 12227 y verificar el resultado persistido.

PATCH HTTP 200 actualizo la pelicula 12227: titulo edicion revisada y duracion 112 minutos. Listado confirma Cambios guardados.

Consulta SQL independiente guarda id,titulo,runtime,idioma y marcas temporales en movie-12227-updated-sql.json antes de eliminar el registro demostrativo.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (27).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:23:57.584594+00:00 — 036_crud_pelicula_eliminada.png
Eliminar exclusivamente la pelicula demostrativa ID 12227 y comprobar su ausencia y el conteo original.

DELETE HTTP 200 elimino exclusivamente pelicula 12227 y el listado regreso a 12226 registros.

CRUD de movie completado con JWT real de administrador. La pelicula de prueba se retiro despues de conservar consulta SQL y capturas de alta/edicion.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (28).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:24:38.837996+00:00 — 037_crud_serie_creada.png
Cambiar a Series y crear la serie demostrativa Lumina Rutas del Ecuador desde el formulario independiente.

POST /api/series HTTP 201 creo serie ID 4876 Lumina Rutas del Ecuador examen, idioma ES-EC y titulo original Routes of Ecuador.

Alta independiente del CRUD tv_show, distinta de la operacion transaccional serie+temporada; usuario administrador autenticado por Google/Auth0.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (29).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:25:01.953413+00:00 — 038_crud_serie_actualizada.png
Editar exclusivamente la serie demostrativa ID 4876 y verificar el listado actualizado.

PATCH /api/series/4876 HTTP 200 guardo el titulo Lumina Rutas del Ecuador edicion revisada y el listado lo confirma.

Actualizacion independiente de tv_show con JWT real de administrador; se conserva el ID para asociar una temporada nueva.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (30).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:26:03.365531+00:00 — 039_crud_temporada_creada.png
Abrir la serie nueva 4876, anadir su primera temporada mediante CRUD season y comprobar la relacion.

POST /api/seasons HTTP 201 creo temporada 8901, Rutas del Ecuador Sierra temporada 1, 180 minutos y tv_show_id 4876.

Alta independiente de season desde los detalles de la serie nueva; relacion existente seleccionada antes del guardado. No altera temporadas docentes.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (31).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:27:28.103643+00:00 — 040_crud_temporada_actualizada.png
Renovar la sesion si es necesario, editar temporada 8901 y verificar titulo y duracion actualizados.

PATCH /api/seasons/8901 HTTP 200 guardo titulo Sierra edicion revisada y 195 minutos; listado conserva serie #4876 / temporada 1.

Actualizacion real del tercer CRUD; se mantiene la clave foranea al padre y el numero de temporada.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (32).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:28:07.891374+00:00 — 041_integridad_serie_con_temporada_409.png
Intentar eliminar la serie demostrativa 4876 mientras conserva temporada 8901 y comprobar rechazo por integridad referencial.

DELETE /api/series/4876 rechazo HTTP 409 REFERENTIAL_CONFLICT, PostgreSQL SQLSTATE 23503; la serie sigue visible y la temporada se conserva.

Error real de integridad con JWT Auth0 administrador, requestId 0c55eb71-b9e7-4f41-b3d4-744af168f9aa. No es una simulacion ni un fallo de autenticacion.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (33).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:28:44.557832+00:00 — 042_crud_temporada_eliminada.png
Eliminar solamente la temporada demostrativa 8901 y comprobar el retorno al conjunto original de temporadas.

DELETE /api/seasons/8901 HTTP 200 retiro la temporada demostrativa; listado vuelve a 8900 registros.

CRUD season completado con JWT real. Primero se retira el hijo para permitir despues eliminar la serie propia sin violar claves foraneas.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (34).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:29:33.520069+00:00 — 043_crud_serie_eliminada.png
Eliminar la serie demostrativa 4876, ahora sin temporadas, y comprobar la eliminacion autorizada.

DELETE /api/series/4876 HTTP 200 elimino la serie nueva tras retirar su temporada; listado vuelve a 4875 registros.

Los tres CRUD quedan comprobados con Google/Auth0 real: movie 12227, tv_show 4876 y season 8901 creados, leidos, actualizados y eliminados; originales preservados.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (35).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:30:02.337457+00:00 — 044_transaccion_serie_temporada_formulario.png
Preparar la operacion de negocio que crea una serie y su primera temporada en una unica transaccion.

Formulario de negocio preparado con serie Lumina Memorias de la Mitad del Mundo y primera temporada Ecuador historias que conectan, 240 minutos.

Dos entidades relacionadas se enviaran juntas a POST /api/series-with-season; datos demostrativos originales del examen, ajenos a StockFlow.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (36).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:30:49.369751+00:00 — 045_transaccion_commit_real.png
Ejecutar la operacion de negocio autenticada y comprobar COMMIT y ambas filas relacionadas.

POST /api/series-with-season HTTP 201 hizo COMMIT: serie 4877 y temporada 8902 relacionadas, 240 minutos, visibles en detalle.

Traza real a00b43bb-3383-4520-b587-277e62f56f26 contiene transaction.begin y transaction.commit. Datos demostrativos del examen conservados temporalmente para probar persistencia.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (37).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:33:07.707009+00:00 — 046_grafana_loki_consulta_real.png
Abrir Grafana del contenedor exclusivo del examen y consultar los logs reales recibidos por Loki.

Grafana Explore, fuente Loki, consulta service_name lumina-streaming devolvio 188 lineas: 173 info y 15 warning, con eventos reales de la aplicacion.

Consulta visual efectiva sobre el stack exclusivo del examen, no solo configuracion ni lectura de archivo local; las respuestas Loki de respaldo se guardan en evidence/resultados.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (38).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:34:27.524657+00:00 — 047_grafana_correlacion_jwt_vencido.png
Filtrar por requestId del JWT Auth0 vencido y mostrar recepcion, rechazo, error y finalizacion HTTP 401 en Grafana.

Grafana devolvio cuatro logs del mismo requestId 1f076b72-e39b-4d74-be15-e139771bc3d2: request.received, authentication.rejected, request.error y request.completed; HTTP 401 TOKEN_EXPIRED.

Correlacion real del JWT Google/Auth0 vencido. line_format solo proyecta campos para legibilidad; el JSON original se conserva en live-runtime-checks.json.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (39).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:35:25.254435+00:00 — 048_grafana_integridad_sql_409.png
Consultar en Grafana el error real de clave foranea al intentar borrar serie 4876 con temporada relacionada.

Grafana muestra tres logs correlacionados del DELETE /api/series/4876; request.error HTTP 409 REFERENTIAL_CONFLICT y SQLSTATE 23503.

Consulta real de la misma operacion capturada en interfaz, identificada por 0c55eb71-b9e7-4f41-b3d4-744af168f9aa. line_format proyecta campos y preserva origen Loki.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (40).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:36:27.806320+00:00 — 049_grafana_commit_auditoria.png
Consultar en Grafana el requestId del COMMIT autentico de serie 4877 y temporada 8902, incluida la auditoria Observer.

Grafana devuelve cinco eventos de a00b43bb-3383-4520-b587-277e62f56f26: recepcion, BEGIN, COMMIT, series_with_season.created y finalizacion HTTP 201.

Auditoria Observer emitida tras COMMIT real de la operacion autenticada; correlacion visible de principio a fin, sin credenciales ni tokens.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (41).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:38:30.003952+00:00 — 050_cierre_sesion_real.png
Cerrar sesion de Lumina y Auth0 desde la interfaz y comprobar regreso al estado sin autenticacion.

Primer cierre real rechazado HTTP 403 CSRF_REJECTED, requestId e53d6b2c-1fa6-4a25-874d-c941a94cb69e; la sesion no se da por cerrada.

Fallo conservado para diagnostico. Se revisa la politica Referrer-Policy y validacion del formulario antes de verificar nuevamente el cierre federado.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (42).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:42:06.667310+00:00 — 051_cierre_sesion_corregido.png
Reiniciar sesion tras corregir Referrer-Policy y comprobar cierre real local/Auth0 con formulario protegido por CSRF.

Logout real corregido: POST /auth/logout HTTP 302, evento authentication.logout y regreso a localhost con Iniciar sesion y sin perfil administrador.

Referrer-Policy same-origin permite el formulario legitimo y se mantienen CSRF y rechazo de origen ajeno/opaco. Captura 050 conserva el fallo anterior; 051 demuestra el estado corregido. RequestId c652f426-aa24-4db5-bd12-68ef33cd1310.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (43).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:50:16.336634+00:00 — 052_grafana_rollback_controlado.png
Consultar en Grafana el ROLLBACK de la prueba PostgreSQL con fallo SQL real tras la primera escritura; identidad JWKS controlada, no login Auth0.

Grafana muestra BEGIN y ROLLBACK con SQLSTATE 23502, requestId cf2ee0b0-6c9c-4119-b419-206cdc2c54a8.

Fallo inyectado en una dependencia exclusiva de la suite: SQL real tras insertar la serie, cero series/temporadas al terminar y sin auditoria de exito. Identidad JWKS controlada; no se presenta como login Auth0 ni incidente espontaneo.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (44).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:51:27.626013+00:00 — 053_grafana_error_500_controlado.png
Consultar el HTTP 500 inducido en dependencia de prueba, su respuesta segura y los eventos realmente recibidos por Loki.

Grafana muestra tres eventos correlacionados a7adee99-966b-4851-8e94-45f043407031: recepcion, request.error HTTP 500 INTERNAL_ERROR y finalizacion HTTP 500.

Fallo interno inducido exclusivamente en dependencia de prueba; HTTP y entrega Loki reales. La fuente (45).png no se copio porque aun mostraba resultados anteriores durante actualizacion; ambas fuentes originales permanecen intactas.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (46).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:52:55.322475+00:00 — 054_http_endpoint_protegido_sin_credencial.png
Abrir directamente /api/catalog en Edge despues del logout y comprobar respuesta JSON 401 con requestId.

Solicitud directa independiente a GET /api/catalog devuelve JSON UNAUTHENTICATED, HTTP 401 confirmado por el servidor, requestId 6e8f9604-be82-4308-90d9-5fed1dcf1b53.

Endpoint protegido comprobado sin Authorization despues de logout. /api/stats tambien responde 401 en los respaldos de verify-runtime.mjs; no se expone token alguno.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (47).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T18:55:12.348550+00:00 — 055_auth0_exige_login_tras_cierre.png
Iniciar un nuevo flujo tras logout y comprobar que Auth0 solicita autenticacion de nuevo, sin seleccionar cuenta ni completar otra sesion.

Despues del logout real, un nuevo /auth/login muestra Universal Login con campos vacios y Continue with Google; Auth0 ya no devuelve automaticamente la sesion anterior.

Confirma cierre de la sesion del intermediario Auth0. No cierra la cuenta Google del navegador. No se completo otro login y Lumina queda sin autenticacion.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (48).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T19:00:03.503313+00:00 — Verificacion funcional y captura final de autenticacion

Tres CRUD con Google/Auth0 real completados y demos retiradas; COMMIT conserva serie4877/temporada8902. Grafana consulto realmente logs principales y controlados: capturas046–049,052–053. Cierre fallo050, se corrigio Referrer-Policy same-origin y CSRF por bytes; pruebas posteriores32/32y41/41. Capturas051y055verifican cierre y nueva autenticacion requerida. 054muestra401independiente.

Asistencia OpenAI Codex: application.mjs/auth.mjs y caso39integracion corregidos; setup-postgres.ps1 ahora restaura variables PG del llamador con try/finally (fallo de StageDatabase preservado y reintento aprobado); verify-runtime.mjs consulta semillas/datos/HTTP/Loki y verify-terminal.ps1 transcribe ejecuciones. Pruebas de reproduccion admiten solo namespace netflix_exam_test en el cluster propio, para usar una base nueva sin tocar la existente.

PowerShell Unit32/32ejecutado y transcrito; StageDatabase aprobado en powershell-database-20261217-134725-447.txt. La ventana no fue expuesta por CUA aunque WindowsTerminal estaba presente; no hay PNG de terminal. No se copio source45porque contenia resultados anteriores de Grafana; se conservo y se uso46correcta. Integridad de48PNGverificada con PIL y SHA256; originales nuevos conservados.

### 2026-12-17T19:10:48.848444+00:00 — 056_powershell_unitarias_32.png
Usuario abre Windows PowerShell maximizado, ejecuta verify-terminal.ps1 -Stage Unit y toma Windows+ImprPant al terminar.

Captura manual del usuario: npm test, tests 32, pass 32, fail 0, finalizado 14:05:33 -05:00; VERIFICACION APROBADA.

Ventana maximizada, PNG 1920x1080 legible, sin paneles ni secretos. Respaldo visible powershell-unit-20261217-140529-203.txt. Original conservado.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (49).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T19:10:49.157421+00:00 — 058_powershell_sql_persistencia.png
Usuario ejecuta verify-terminal.ps1 -Stage Database y captura conteos, digest, datos personalizados persistidos y HTTP.

Captura manual: PostgreSQL 12226/4876/8901/38785, semillas intactas True; serie4877/temporada8902,240min; health y featured200, catalog/stats401, cuatro logs Loki; final 14:07:47 -05:00 aprobado.

Se elige la captura SQL mas reciente; source50 tambien era SQL y no se copia como integracion. El acento del titulo se mostro con decodificacion Windows; JSON conserva UTF8 y se corrige Get-Content -Encoding UTF8 para futuras lecturas. Respaldo powershell-database-20261217-140743-220.txt.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (51).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T19:12:40.251079+00:00 — 057_powershell_integracion_41.png
Usuario ejecuta en la misma ventana verify-terminal.ps1 -Stage Integration y captura el resumen real de pruebas, COMMIT, ROLLBACK y aislamiento.

Captura manual: tests41,pass41,fail0; Integracion41/41; filas originales restauradas True; COMMIT1/1, ROLLBACK0/0 con23502, aislamiento0antes/1despues; final14:11:06-05:00 aprobado.

Ventana PowerShell maximizada y texto legible,1920x1080. Respaldo powershell-integration-20261217-141058-048.txt. La pantalla distingue expresamente JWKS controlado de login real Google/Auth0. Original preservado;056y058se mantienen.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (52).png. Copia SHA-256 idéntica; PNG 1920x1080.

### 2026-12-17T19:14:33.215130+00:00 — Capturas manuales verificadas y revisión de entrega

Usuario tomó PNG nativos:056unitarias32/32,057integración41/41,058SQL/persistencia. Fuentes49,52y51respectivamente; fechas y contenido inspeccionados, SHA256idéntico,1920x1080, originales preservados. Source50eraSQLduplicado y no se atribuyó a integración. Se corrigió lectura UTF8 en verify-terminal.ps1 para Windows PowerShell5; no cambió la base ni las imágenes.

Copia de publicación inicial creada por prepare-delivery.py: excluye .env,claves,runtime,node_modules,fotosylogs. El primer escaneo detectó dos URI sintéticas con contraseña literal PRIVATE en una prueba de redacción; se clasificaron explícitamente como fixtures, conservando bloqueo para credenciales reales. Cero secretos locales coincidentes ni JWT completos. Reproducción independiente aún en curso; no publicada.

### 2026-12-17T19:29:17.656713+00:00 — 059_reproduccion_limpia_zip_postgresql.png
Usuario ejecuta verify-terminal.ps1 -Stage Reproduction y captura verificacion actual SHA256 del ZIP extraido,39archivos,base nueva y resultados reales32/32y41/41.

32/32 unitarias; 41/41 integracion; SHA256 del ZIP coincide; 39 archivos identicos; base nueva; .env ausente; VERIFICACION APROBADA.

Reproduccion independiente desde ZIP con PostgreSQL nuevo. La pantalla distingue pruebas previamente ejecutadas de la comprobacion actual de integridad y separa JWKS controlado del login real.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (53).png. Copia SHA-256 idéntica; PNG 1920x1080.

## Reproducción limpia y publicación autorizada — 2026-12-17T19:29:59.798298+00:00

ZIP independiente extraído, npm ci sin vulnerabilidades; base nueva netflix_exam_test_repro1914; 32/32 unitarias y 41/41 integración con PostgreSQL real/JWKS controlado. Datos originales restaurados exactamente. SQL demostrativo idempotente aplicado dos veces. Respaldo: evidence/resultados/reproduction-validation.json y reproduction-*.txt. Captura059 revisada; original Screenshots/(53).png intacto.

Revisión de secretos: 0 hallazgos reales; dos URI con contraseña literal PRIVATE son fixtures sintéticos de redacción en domain.test.mjs. Se excluyen .env, runtime, dependencias, logs y todas las fotografías. Autorización expresa del usuario para publicar únicamente el examen. Repositorio creado: https://github.com/joel1251/lumina-streaming-exam. La publicación de código se verificará con GitHub.

### 2026-12-17T19:39:28.141415+00:00 — 060_repositorio_publico_github.png
Edge maximizado muestra repositorio publico autorizado, codigo e instrucciones del examen despues de revisar secretos.

Repositorio joel1251/lumina-streaming-exam visible como Public, rama main, commit a3eb4c6, carpetas del examen y enlace directo al inicio del README.

Publicacion autorizada exclusivamente del examen tras auditoria sin secretos. No se incluyen .env, runtime, logs, dependencias ni capturas con datos de perfiles. Asistencia IA identificada en README, bitacora y autor del commit.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (54).png. Copia SHA-256 idéntica; PNG 1920x1080.

## Cierre de evidencias — 2026-12-17T19:40:12.740747+00:00

53PNG verificados1920x1080, todos coinciden con manifiesto; originales nuevos conservados.059 y060 completan reproducción y publicación. GitHub confirmó isPrivate=false, main y carpetas exclusivas del examen. Repositorio: https://github.com/joel1251/lumina-streaming-exam . Asistencia de OpenAI Codex declarada; autor del commit OpenAI Codex, sin atribuir implementación al estudiante. Incidencia auxiliar Git por ruta larga resuelta con core.longpaths local al repositorio; no se cambió configuración global. El SQL docente conserva sus bytes/espacios originales. Guía, plan de49 y matriz actualizados por contenido real. Informe institucional pendiente del estudiante; no se generó Word/PDF.

## Repositorio con apellido solicitado por el estudiante
OpenAI Codex actualizó la presentación del README con Romero Jhonny, emblema local, tablas, enlaces y clonación. Destino autorizado: https://github.com/joel1251/P2ExamenAplicaionesDistribuidasRomeroJhonny . El código de aplicación permanece igual; no se repitieron las pruebas. Captura060 conserva la publicación inicial y permanece intacta. La asistencia IA continúa declarada.

### 2026-12-17T19:46:20.572667+00:00 — 061_repositorio_romero_jhonny_publico.png
Edge maximizado muestra el nuevo repositorio P2ExamenAplicaionesDistribuidasRomeroJhonny, URL, Public y codigo publicado.

Nuevo repositorio P2ExamenAplicaionesDistribuidasRomeroJhonny visible como Public, URL completa, rama main, codigo y README con el nuevo enlace.

La evidencia061 documenta el repositorio solicitado con el apellido Romero.060 permanece como registro historico de la publicacion inicial. PNG original1920x1080 sin edicion, original conservado.

Original conservado: C:\Users\JR\Pictures\Screenshots\Captura de pantalla (55).png. Copia SHA-256 idéntica; PNG 1920x1080.

Cierre actualizado:54PNG; evidencia061 revisada muestra el nuevo repositorio con apellido Romero. Original Screenshots/(55).png conservado, SHA256 identico.060 permanece intacta. README y guia actualizados.
