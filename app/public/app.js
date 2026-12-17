const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const number = value => new Intl.NumberFormat('es-EC').format(Number(value || 0));
const iso = value => value ? String(value).slice(0, 10) : '';
const date = value => value ? new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' }).format(new Date(value)) : 'Sin fecha';
const endpoint = kind => ({ movie: 'movies', series: 'series', season: 'seasons' })[kind];
const noun = kind => ({ movie: 'película', series: 'serie', season: 'temporada' })[kind];
const state = { token: null, csrf: '', user: null, kind: 'all', page: 1, total: 0, featured: [], adminKind: 'movie', adminPage: 1, adminRows: [], edit: null, view: 'explore' };
let toastTimer;

function notify(message, { error = false, requestId } = {}) {
  const toast = $('#toast');
  toast.classList.toggle('error', error);
  toast.innerHTML = escape(message) + (requestId ? '<small>Referencia: ' + escape(requestId) + '</small>' : '');
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 9000);
}
async function api(path, options = {}) {
  const headers = { ...options.headers };
  if (state.token) headers.authorization = 'Bearer ' + state.token;
  if (options.body && typeof options.body !== 'string') { headers['content-type'] = 'application/json'; options.body = JSON.stringify(options.body); }
  const response = await fetch(path, { ...options, headers });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error?.message || 'No se pudo completar la operación.');
    error.requestId = response.headers.get('x-request-id');
    error.status = response.status;
    throw error;
  }
  return data;
}
function fail(error) { notify(error.message, { error: true, requestId: error.requestId }); }
function art(title) { return [...String(title)].reduce((sum, char) => sum + char.codePointAt(0), 0) % 8; }
function card(item, index) {
  const kind = item.kind || 'movie';
  const label = kind === 'movie' ? 'Película' : 'Serie';
  return '<button class="card" data-detail="' + escape(kind) + '" data-id="' + escape(item.id) + '" aria-label="Ver ' + escape(item.title) + '"><span class="poster art-' + art(item.title) + '"><span class="poster-number">LÚMINA / ' + String(index + 1).padStart(2, '0') + '</span><span class="type-tag">' + label + '</span><span class="poster-symbol">✦</span><span class="poster-title">' + escape(item.title) + '</span></span><span class="card-title">' + escape(item.title) + '</span><span class="card-meta"><span>' + label + ' · ' + escape(item.locale?.toUpperCase() || 'CATÁLOGO') + '</span><span>' + (item.release_date ? new Date(item.release_date).getUTCFullYear() : '—') + '</span></span></button>';
}

async function loadCatalog() {
  let result;
  if (state.token) {
    const params = new URLSearchParams({ kind: state.kind, q: $('#search').value.trim(), page: state.page, limit: 12 });
    try { result = await api('/api/catalog?' + params); }
    catch (error) {
      $('#catalogSummary').textContent = error.status === 403 ? 'Acceso al catálogo no autorizado' : 'No se pudo cargar el catálogo';
      $('#catalogGrid').innerHTML = '<div class="empty">' + escape(error.message) + (error.status === 403 ? ' Solicita el perfil de consulta y vuelve a iniciar sesión.' : '') + '</div>';
      $('#previousPage').disabled = true;
      $('#nextPage').disabled = true;
      throw error;
    }
  } else {
    const q = $('#search').value.trim().toLocaleLowerCase();
    const items = state.featured.filter(item => (state.kind === 'all' || item.kind === state.kind) && item.title.toLocaleLowerCase().includes(q));
    result = { items, total: items.length, page: 1, limit: 12 };
  }
  state.total = result.total;
  $('#catalogGrid').innerHTML = result.items.map(card).join('') || '<div class="empty">No encontramos historias con ese título. Prueba otra búsqueda.</div>';
  $('#catalogSummary').textContent = state.token ? number(result.total) + ' historias · Catálogo completo' : 'Una selección para empezar';
  $('#pageLabel').textContent = 'Página ' + result.page + ' de ' + Math.max(1, Math.ceil(result.total / result.limit));
  $('#previousPage').disabled = result.page <= 1;
  $('#nextPage').disabled = result.page * result.limit >= result.total;
}
async function showView(view) {
  if (view !== 'explore' && !state.token) { notify('Inicia sesión para explorar esta sección.'); return; }
  if (view === 'admin' && state.user?.role !== 'administrador') { notify('Tu perfil tiene acceso de consulta.', { error: true }); return; }
  state.view = view;
  for (const name of ['explore', 'stats', 'admin']) $('#' + name + 'View').hidden = name !== view;
  $$('.nav-button').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  if (view === 'stats') await loadStats();
  if (view === 'admin') await loadAdmin();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function showDetail(kind, id) {
  if (!state.token) { notify('Inicia sesión para ver los detalles y las temporadas.'); return; }
  const row = await api('/api/' + endpoint(kind) + '/' + id);
  const type = kind === 'movie' ? 'PELÍCULA' : kind === 'series' ? 'SERIE' : 'TEMPORADA';
  let html = '<div class="detail-banner art-' + art(row.title) + '"><div class="eyebrow">' + type + ' / LÚMINA</div><h2>' + escape(row.title) + '</h2><div class="detail-meta"><span>' + escape(row.original_title || 'Título original no registrado') + '</span><span>' + escape(row.locale?.toUpperCase() || 'CATÁLOGO') + '</span><span>ID ' + escape(row.id) + '</span></div></div><div class="detail-body"><div class="detail-grid"><div><span>Estreno</span><strong>' + date(row.release_date) + '</strong></div><div><span>' + (kind === 'series' ? 'Temporadas' : 'Duración') + '</span><strong>' + (kind === 'series' ? row.seasons.length : row.runtime == null ? 'No registrada' : number(row.runtime) + ' min') + '</strong></div><div><span>Última actualización</span><strong>' + date(row.modified_date) + '</strong></div></div>';
  if (row.series) html += '<p class="lead">Una temporada de <strong>' + escape(row.series.title) + '</strong>.</p>';
  if (row.seasons) {
    html += '<div class="section-title"><h2>Temporadas</h2>' + (state.user?.role === 'administrador' ? '<button class="button subtle compact" data-new-season="' + escape(row.id) + '">+ Añadir</button>' : '') + '</div>';
    html += row.seasons.map(season => '<div class="season-row"><span class="season-number">' + escape(season.season_number ?? '—') + '</span><div><strong>' + escape(season.title) + '</strong><small>ID ' + escape(season.id) + ' · ' + date(season.release_date) + ' · ' + (season.runtime == null ? 'Duración no registrada' : number(season.runtime) + ' min') + '</small></div><button class="action-button" data-detail="season" data-id="' + escape(season.id) + '">Ver ↗</button></div>').join('') || '<p class="lead">Esta serie todavía no tiene temporadas registradas.</p>';
  }
  if (row.summaries.length) html += '<h3>Actividad registrada</h3><p class="lead">Resúmenes recientes de NetflixDB, diferenciados por periodo.</p><div class="table-wrap"><table><thead><tr><th>Cierre</th><th>Periodo</th><th>Visualizaciones</th><th>Horas</th></tr></thead><tbody>' + row.summaries.map(summary => '<tr><td>' + date(summary.end_date) + '</td><td>' + (summary.duration === 'WEEKLY' ? 'Semanal' : 'Semestral') + '</td><td>' + number(summary.views) + '</td><td>' + number(summary.hours_viewed) + '</td></tr>').join('') + '</tbody></table></div>';
  html += '</div>';
  $('#detailContent').innerHTML = html;
  if (!$('#detailDialog').open) $('#detailDialog').showModal();
}
async function loadStats(preservePeriod = false) {
  const query = new URLSearchParams({ duration: $('#duration').value });
  if (preservePeriod && $('#period').value) query.set('end_date', $('#period').value);
  let data;
  try { data = await api('/api/stats?' + query); }
  catch (error) {
    $('#period').innerHTML = '';
    $('#statsPeriod').textContent = 'Consulta no disponible';
    $('#statsTotals').innerHTML = '';
    $('#topChart').innerHTML = '<p class="lead">' + escape(error.message) + '</p>';
    throw error;
  }
  const selected = iso(data.summary.end_date);
  $('#period').innerHTML = data.periods.map(period => '<option value="' + iso(period) + '"' + (iso(period) === selected ? ' selected' : '') + '>' + date(period) + '</option>').join('');
  $('#statsPeriod').textContent = data.summary.start_date ? date(data.summary.start_date) + ' — ' + date(data.summary.end_date) : 'Sin datos para este periodo';
  $('#statsTotals').innerHTML = [[data.summary.views, 'visualizaciones'], [data.summary.hours_viewed, 'horas vistas'], [data.summary.records, 'registros del periodo']].map(([value, label]) => '<div class="stat-box"><strong>' + number(value) + '</strong><span>' + label + '</span></div>').join('');
  const maximum = Math.max(...data.top.map(row => row.views || 0), 1);
  $('#topChart').innerHTML = data.top.map((row, i) => '<div class="chart-row"><span class="chart-rank">' + String(i + 1).padStart(2, '0') + '</span><span class="chart-name">' + escape(row.title) + '<small>' + escape(row.series_title || 'Película') + '</small></span><div class="chart-track"><div class="chart-fill w-' + Math.max(1, Math.ceil((row.views || 0) / maximum * 10)) + '"></div></div><span class="right">' + number(row.views) + '</span></div>').join('') || '<p class="lead">No hay resúmenes para esta selección.</p>';
}
async function loadAdmin() {
  const kind = state.adminKind;
  const params = new URLSearchParams({ q: $('#adminSearch').value.trim(), page: state.adminPage, limit: 12 });
  const data = await api('/api/' + endpoint(kind) + '?' + params);
  state.adminRows = data.items;
  $('#createButton').textContent = '+ Crear ' + noun(kind);
  $('#adminExtraHeading').textContent = kind === 'season' ? 'Serie / temporada' : 'Idioma';
  $('#adminRows').innerHTML = data.items.map(row => '<tr><td class="table-id">' + escape(row.id) + '</td><td class="table-title">' + escape(row.title) + '</td><td>' + (kind === 'season' ? '#' + escape(row.tv_show_id) + ' / ' + escape(row.season_number ?? '—') : escape(row.locale?.toUpperCase() || '—')) + '</td><td>' + date(row.modified_date) + '</td><td class="right"><button class="action-button" data-detail="' + kind + '" data-id="' + escape(row.id) + '">Ver</button><button class="action-button" data-edit="' + escape(row.id) + '">Editar</button><button class="action-button danger" data-delete="' + escape(row.id) + '">Eliminar</button></td></tr>').join('') || '<tr><td colspan="5" class="empty">No hay registros que coincidan.</td></tr>';
  $('#adminPageLabel').textContent = 'Página ' + data.page + ' · ' + number(data.total) + ' registros';
  $('#adminPrevious').disabled = data.page <= 1;
  $('#adminNext').disabled = data.page * data.limit >= data.total;
}
function field(name, label, value, { type = 'text', required = false, full = false, max = 255 } = {}) {
  return '<label' + (full ? ' class="full"' : '') + '>' + label + '<input name="' + name + '" type="' + type + '" value="' + escape(value) + '"' + (required ? ' required' : '') + (type === 'number' ? ' min="0" step="1"' : ' maxlength="' + max + '"') + '></label>';
}
async function seriesOptions(q = '', selected = '') {
  const data = await api('/api/series?' + new URLSearchParams({ q, limit: 48 }));
  let options = data.items.map(row => '<option value="' + escape(row.id) + '"' + (String(row.id) === String(selected) ? ' selected' : '') + '>' + escape(row.title) + ' · #' + escape(row.id) + '</option>').join('');
  if (selected && !data.items.some(row => String(row.id) === String(selected))) {
    const row = await api('/api/series/' + selected);
    options = '<option value="' + escape(row.id) + '" selected>' + escape(row.title) + ' · #' + escape(row.id) + '</option>' + options;
  }
  $('#seriesSelect').innerHTML = '<option value="">Seleccionar serie…</option>' + options;
}
async function openEditor(kind, row = {}) {
  state.edit = { kind, id: row.id || null };
  $('#editTitle').textContent = (row.id ? 'Editar ' : 'Crear ') + noun(kind);
  $('#editError').textContent = '';
  let html = field('title', 'Título', row.title || '', { required: true, full: true }) + field('original_title', 'Título original', row.original_title || '', { full: true }) + field('release_date', 'Fecha de estreno', iso(row.release_date), { type: 'date' });
  if (kind !== 'series') html += field('runtime', 'Duración total (minutos)', row.runtime ?? '', { type: 'number' });
  if (kind === 'season') html += field('season_number', 'Número de temporada', row.season_number ?? 1, { type: 'number' }) + '<label class="full">Buscar una serie existente<input id="seriesLookup" placeholder="Escribe un título para filtrar…" autocomplete="off"></label><label class="full">Serie asociada<select id="seriesSelect" name="tv_show_id" required></select></label>';
  else html += field('locale', 'Idioma / región', row.locale || '', { max: 10 }) + '<label class="check-label full"><input name="available_globally" type="checkbox"' + (row.available_globally ? ' checked' : '') + '>Disponible globalmente</label>';
  $('#editFields').innerHTML = html;
  if (kind === 'season') {
    await seriesOptions('', row.tv_show_id || '');
    let timer;
    $('#seriesLookup').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => seriesOptions($('#seriesLookup').value).catch(fail), 350); });
  }
  $('#editDialog').showModal();
}
async function saveEditor(event) {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  try {
    const form = new FormData(event.target);
    const { kind, id } = state.edit;
    const body = { title: form.get('title'), original_title: form.get('original_title') || null, release_date: form.get('release_date') || null };
    if (kind !== 'season') { body.locale = form.get('locale') || null; body.available_globally = form.has('available_globally'); }
    if (kind !== 'series') body.runtime = form.get('runtime') === '' ? null : Number(form.get('runtime'));
    if (kind === 'season') { body.season_number = form.get('season_number') === '' ? null : Number(form.get('season_number')); body.tv_show_id = Number(form.get('tv_show_id')); }
    const row = await api('/api/' + endpoint(kind) + (id ? '/' + id : ''), { method: id ? 'PATCH' : 'POST', body });
    $('#editDialog').close();
    notify((id ? 'Cambios guardados' : 'Contenido creado') + ' · #' + row.id + ' · ' + row.title);
    await loadAdmin();
    await refreshCounts();
  } catch (error) { $('#editError').textContent = error.message + (error.requestId ? ' Referencia: ' + error.requestId : ''); }
  finally { button.disabled = false; }
}
async function removeItem(id) {
  const row = state.adminRows.find(item => String(item.id) === String(id));
  if (!row || !window.confirm('¿Eliminar «' + row.title + '»? Si tiene registros relacionados, la operación se rechazará para conservarlos.')) return;
  const removed = await api('/api/' + endpoint(state.adminKind) + '/' + id, { method: 'DELETE' });
  notify('Contenido eliminado · #' + removed.id + ' · ' + removed.title);
  await loadAdmin();
  await refreshCounts();
}
async function refreshCounts() {
  const data = await api('/api/public/featured');
  state.featured = data.items;
  $('#movieCount').textContent = number(data.counts.movies);
  $('#seriesCount').textContent = number(data.counts.series);
  $('#seasonCount').textContent = number(data.counts.seasons);
}

document.addEventListener('click', event => {
  const view = event.target.closest('[data-view]');
  const detail = event.target.closest('[data-detail]');
  const edit = event.target.closest('[data-edit]');
  const remove = event.target.closest('[data-delete]');
  const season = event.target.closest('[data-new-season]');
  if (view) showView(view.dataset.view).catch(fail);
  if (detail) showDetail(detail.dataset.detail, detail.dataset.id).catch(fail);
  if (edit) openEditor(state.adminKind, state.adminRows.find(row => String(row.id) === edit.dataset.edit)).catch(fail);
  if (remove) removeItem(remove.dataset.delete).catch(fail);
  if (season) { $('#detailDialog').close(); openEditor('season', { tv_show_id: season.dataset.newSeason }).catch(fail); }
  if (event.target.closest('.close-dialog,[data-close]')) event.target.closest('dialog').close();
  if (event.target.closest('#sessionButton')) api('/api/auth/claims').then(claims => {
    const rows = [['Firma', claims.signatureVerified ? 'Verificada' : 'No verificada'], ['Algoritmo', claims.algorithm], ['Emisor', claims.issuer], ['Audiencia', Array.isArray(claims.audience) ? claims.audience.join(' · ') : claims.audience], ['Identidad (huella)', claims.subjectFingerprint], ['Emitido', new Date(claims.issuedAt * 1000).toLocaleString('es-EC')], ['Vence', new Date(claims.expiresAt * 1000).toLocaleString('es-EC')], ['Perfil', claims.role], ['Permisos', claims.permissions.join(' · ')]];
    $('#claimsContent').innerHTML = rows.map(([key, value]) => '<div><span>' + escape(key) + '</span><strong>' + escape(value) + '</strong></div>').join('');
    $('#sessionDialog').showModal();
  }).catch(fail);
});
$$('[data-kind]').forEach(button => button.addEventListener('click', () => { state.kind = button.dataset.kind; state.page = 1; $$('[data-kind]').forEach(chip => chip.classList.toggle('selected', chip === button)); loadCatalog().catch(fail); }));
$('#searchForm').addEventListener('submit', event => { event.preventDefault(); state.page = 1; loadCatalog().catch(fail); });
$('#previousPage').addEventListener('click', () => { state.page--; loadCatalog().catch(fail); });
$('#nextPage').addEventListener('click', () => { state.page++; loadCatalog().catch(fail); });
$('#duration').addEventListener('change', () => loadStats().catch(fail));
$('#period').addEventListener('change', () => loadStats(true).catch(fail));
$('#adminKind').addEventListener('change', event => { state.adminKind = event.target.value; state.adminPage = 1; loadAdmin().catch(fail); });
$('#adminSearchForm').addEventListener('submit', event => { event.preventDefault(); state.adminPage = 1; loadAdmin().catch(fail); });
$('#adminPrevious').addEventListener('click', () => { state.adminPage--; loadAdmin().catch(fail); });
$('#adminNext').addEventListener('click', () => { state.adminPage++; loadAdmin().catch(fail); });
$('#createButton').addEventListener('click', () => openEditor(state.adminKind).catch(fail));
$('#editForm').addEventListener('submit', saveEditor);
$('#bundleButton').addEventListener('click', () => { $('#bundleError').textContent = ''; $('#bundleDialog').showModal(); });
$('#bundleForm').addEventListener('submit', async event => {
  event.preventDefault(); event.submitter.disabled = true;
  try {
    const values = new FormData(event.target);
    const row = await api('/api/series-with-season', { method: 'POST', body: { series: { title: values.get('seriesTitle'), locale: values.get('locale') || null, release_date: values.get('releaseDate') || null, available_globally: false }, season: { title: values.get('seasonTitle'), season_number: Number(values.get('seasonNumber')), runtime: values.get('runtime') === '' ? null : Number(values.get('runtime')) } } });
    $('#bundleDialog').close(); event.target.reset();
    notify('Serie #' + row.series.id + ' y temporada #' + row.season.id + ' guardadas juntas · COMMIT');
    await loadAdmin(); await refreshCounts(); await showDetail('series', row.series.id);
  } catch (error) { $('#bundleError').textContent = error.message + (error.requestId ? ' Referencia: ' + error.requestId : ''); }
  finally { event.submitter.disabled = false; }
});

async function start() {
  await refreshCounts();
  const session = await api('/auth/session');
  state.csrf = session.csrf;
  if (session.authenticated) {
    const result = await api('/auth/access-token', { method: 'POST', headers: { 'x-csrf-token': state.csrf } });
    state.token = result.access_token; state.user = session.user;
    $('#welcomeBanner').hidden = true;
    $('#adminNav').hidden = state.user.role !== 'administrador';
    $('#accountArea').innerHTML = '<button id="sessionButton" class="avatar" aria-label="Información de sesión">' + escape(state.user.name.slice(0, 1).toUpperCase()) + '</button><div><div class="account-name">' + escape(state.user.name) + '</div><div class="role-badge">' + escape(state.user.role) + '</div></div><form action="/auth/logout" method="post"><input type="hidden" name="csrf" value="' + escape(state.csrf) + '"><button class="link-button" type="submit">Salir ↗</button></form>';
  } else if (!session.available) {
    $$('a[href^="/auth/login"]').forEach(anchor => anchor.addEventListener('click', event => { event.preventDefault(); notify('El acceso se está preparando. Puedes explorar la selección inicial.'); }));
  }
  await loadCatalog();
}
start().catch(fail);
