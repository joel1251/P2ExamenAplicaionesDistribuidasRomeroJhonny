import { missing } from './errors.mjs';

const entities = Object.freeze({
  movie: { table: 'movie', columns: ['title', 'original_title', 'release_date', 'runtime', 'available_globally', 'locale'] },
  series: { table: 'tv_show', columns: ['title', 'original_title', 'release_date', 'available_globally', 'locale'] },
  season: { table: 'season', columns: ['title', 'original_title', 'release_date', 'runtime', 'season_number', 'tv_show_id'] }
});
const escapeLike = text => text.replace(/[!%_]/g, '!$&');

export class CatalogRepository {
  constructor(pool, logger) { this.pool = pool; this.logger = logger; }
  definition(kind) {
    const entity = entities[kind];
    if (!entity) throw new TypeError('Entidad desconocida.');
    return entity;
  }
  async list(kind, { q = '', page = 1, limit = 12, seriesId } = {}) {
    const { table } = this.definition(kind);
    const params = ['%' + escapeLike(q) + '%'];
    let where = "title ILIKE $1 ESCAPE '!'";
    if (seriesId != null && kind === 'season') { params.push(seriesId); where += ' AND tv_show_id=$' + params.length; }
    const count = await this.pool.query('SELECT count(*)::int AS total FROM ' + table + ' WHERE ' + where, params);
    const values = [...params, limit, (page - 1) * limit];
    const result = await this.pool.query('SELECT *, ' + "'" + kind + "' AS kind FROM " + table + ' WHERE ' + where + ' ORDER BY id DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2), values);
    return { items: result.rows, total: count.rows[0].total, page, limit };
  }
  async catalog({ q = '', page = 1, limit = 12, kind = 'all' }) {
    if (kind !== 'all') return this.list(kind, { q, page, limit });
    const union = "(SELECT id,title,original_title,release_date,locale,available_globally,'movie'::text AS kind FROM movie UNION ALL SELECT id,title,original_title,release_date,locale,available_globally,'series'::text AS kind FROM tv_show) AS content";
    const filter = " WHERE title ILIKE $1 ESCAPE '!'";
    const query = ['%' + escapeLike(q) + '%'];
    const count = await this.pool.query('SELECT count(*)::int AS total FROM ' + union + filter, query);
    const result = await this.pool.query('SELECT * FROM ' + union + filter + ' ORDER BY id DESC, kind LIMIT $2 OFFSET $3', [...query, limit, (page - 1) * limit]);
    return { items: result.rows, total: count.rows[0].total, page, limit };
  }
  async get(kind, id, client = this.pool) {
    const { table } = this.definition(kind);
    const row = (await client.query('SELECT * FROM ' + table + ' WHERE id=$1', [id])).rows[0];
    if (!row) throw missing();
    return { ...row, kind };
  }
  async details(kind, id) {
    const row = await this.get(kind, id);
    if (kind === 'series') row.seasons = (await this.pool.query('SELECT * FROM season WHERE tv_show_id=$1 ORDER BY season_number NULLS LAST,id', [id])).rows;
    if (kind === 'season') row.series = await this.get('series', row.tv_show_id);
    const condition = kind === 'movie' ? 'v.movie_id=$1' : kind === 'season' ? 'v.season_id=$1' : 'v.season_id IN (SELECT id FROM season WHERE tv_show_id=$1)';
    row.summaries = (await this.pool.query('SELECT v.* FROM view_summary v WHERE ' + condition + ' ORDER BY end_date DESC, duration LIMIT 8', [id])).rows;
    return row;
  }
  async create(kind, data, client = this.pool) {
    const def = this.definition(kind);
    const columns = def.columns.filter(key => Object.hasOwn(data, key));
    const values = columns.map(key => data[key]);
    const sql = 'INSERT INTO ' + def.table + ' (created_date,modified_date,' + columns.join(',') + ') VALUES (clock_timestamp(),clock_timestamp(),' + columns.map((_, i) => '$' + (i + 1)).join(',') + ') RETURNING *';
    return (await client.query(sql, values)).rows[0];
  }
  async update(kind, id, data) {
    const def = this.definition(kind);
    const columns = def.columns.filter(key => Object.hasOwn(data, key));
    const values = columns.map(key => data[key]);
    values.push(id);
    const result = await this.pool.query('UPDATE ' + def.table + ' SET ' + columns.map((key, i) => key + '=$' + (i + 1)).join(',') + ',modified_date=clock_timestamp() WHERE id=$' + values.length + ' RETURNING *', values);
    if (!result.rowCount) throw missing();
    return result.rows[0];
  }
  async remove(kind, id) {
    const { table } = this.definition(kind);
    const result = await this.pool.query('DELETE FROM ' + table + ' WHERE id=$1 RETURNING id,title', [id]);
    if (!result.rowCount) throw missing();
    return result.rows[0];
  }
  async transaction(work, context) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      this.logger.log('INFO', 'transaction.begin', { ...context, result: 'started' });
      const result = await work(client);
      await client.query('COMMIT');
      this.logger.log('INFO', 'transaction.commit', { ...context, result: 'committed' });
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      this.logger.log('WARN', 'transaction.rollback', { ...context, result: 'rolled_back', sqlstate: error.code || null });
      throw error;
    } finally { client.release(); }
  }
  async counts() {
    return (await this.pool.query('SELECT (SELECT count(*)::int FROM movie) AS movies,(SELECT count(*)::int FROM tv_show) AS series,(SELECT count(*)::int FROM season) AS seasons,(SELECT count(*)::int FROM view_summary) AS summaries')).rows[0];
  }
  async featured() {
    const movies = await this.pool.query("SELECT id,title,locale,release_date,'movie'::text AS kind FROM movie WHERE title IN ('The Mother','Extraction 2','Leave the World Behind','The Killer') ORDER BY id LIMIT 4");
    const shows = await this.pool.query("SELECT id,title,locale,release_date,'series'::text AS kind FROM tv_show WHERE title IN ('Bridgerton','Fool Me Once','The Gentlemen','ONE PIECE') ORDER BY id LIMIT 4");
    return { items: [...movies.rows, ...shows.rows], counts: await this.counts() };
  }
  async statistics({ duration = 'WEEKLY', endDate = null }) {
    const periods = (await this.pool.query('SELECT DISTINCT end_date FROM view_summary WHERE duration=$1 ORDER BY end_date DESC LIMIT 30', [duration])).rows.map(row => row.end_date);
    const dateValue = endDate || periods[0];
    const values = [duration, dateValue];
    const summary = (await this.pool.query('SELECT count(*)::int AS records,COALESCE(sum(hours_viewed),0)::text AS hours_viewed,COALESCE(sum(views),0)::text AS views,min(start_date) AS start_date,max(end_date) AS end_date FROM view_summary WHERE duration=$1 AND end_date=$2', values)).rows[0];
    const top = (await this.pool.query('SELECT v.id,v.views,v.hours_viewed,v.view_rank,v.start_date,v.end_date,COALESCE(m.title,s.title) AS title,t.title AS series_title,CASE WHEN v.movie_id IS NOT NULL THEN ' + "'movie' ELSE 'season' END AS kind FROM view_summary v LEFT JOIN movie m ON m.id=v.movie_id LEFT JOIN season s ON s.id=v.season_id LEFT JOIN tv_show t ON t.id=s.tv_show_id WHERE v.duration=$1 AND v.end_date=$2 ORDER BY v.views DESC NULLS LAST,v.hours_viewed DESC,v.id LIMIT 10", values)).rows;
    return { duration, periods, summary, top };
  }
}
