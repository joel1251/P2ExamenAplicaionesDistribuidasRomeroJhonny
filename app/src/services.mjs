import { invalid } from './errors.mjs';
import { validateContent, identifier } from './validation.mjs';

export class CatalogService {
  constructor({ repository, events }) { this.repository = repository; this.events = events; }
  async create(kind, body, context) {
    const data = validateContent(kind, body);
    if (kind === 'season') await this.repository.get('series', data.tv_show_id);
    const row = await this.repository.create(kind, data);
    this.events.publish({ ...context, operation: kind + '.created', entityId: row.id });
    return row;
  }
  async update(kind, id, body, context) {
    const data = validateContent(kind, body, { partial: true });
    if (kind === 'season' && data.tv_show_id != null) await this.repository.get('series', data.tv_show_id);
    const row = await this.repository.update(kind, identifier(id), data);
    this.events.publish({ ...context, operation: kind + '.updated', entityId: row.id });
    return row;
  }
  async remove(kind, id, context) {
    const row = await this.repository.remove(kind, identifier(id));
    this.events.publish({ ...context, operation: kind + '.deleted', entityId: row.id });
    return row;
  }
  async createBundle(body, context, { afterSeries } = {}) {
    if (!body || Object.keys(body).some(key => !['series', 'season'].includes(key))) throw invalid('Se requieren los objetos series y season.');
    const series = validateContent('series', body.series);
    const seasonInput = { ...body.season, tv_show_id: 1 };
    const season = validateContent('season', seasonInput);
    const result = await this.repository.transaction(async client => {
      const created = await this.repository.create('series', series, client);
      if (afterSeries) await afterSeries({ client, series: created });
      const first = await this.repository.create('season', { ...season, tv_show_id: Number(created.id) }, client);
      return { series: created, season: first, transaction: 'COMMIT' };
    }, context);
    this.events.publish({ ...context, operation: 'series_with_season.created', entityId: result.series.id, seasonId: result.season.id, transaction: 'COMMIT' });
    return result;
  }
}
