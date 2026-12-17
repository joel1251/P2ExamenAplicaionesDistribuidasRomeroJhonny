export class EventBus {
  #observers = new Set();
  constructor(onObserverError = () => {}) { this.onObserverError = onObserverError; }
  subscribe(observer) {
    if (typeof observer?.notify !== 'function') throw new TypeError('El observador debe implementar notify.');
    this.#observers.add(observer);
    return () => this.#observers.delete(observer);
  }
  publish(event) {
    const immutable = Object.freeze({ ...event });
    for (const observer of this.#observers) {
      try { observer.notify(immutable); }
      catch (error) { this.onObserverError(error, immutable); }
    }
  }
}

export class AuditObserver {
  constructor(logger) { this.logger = logger; }
  notify(event) { this.logger.log('INFO', event.operation, { ...event, result: 'committed' }); }
}
