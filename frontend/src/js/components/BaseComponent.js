/**
 * PBO P9 (Abstract UI Component) untuk seluruh komponen antarmuka Attendify.
 */
export class BaseComponent {
  #container;

  constructor(selectorOrElement) {
    if (new.target === BaseComponent) {
      throw new TypeError('Abstract class BaseComponent tidak dapat diinstansiasi langsung.');
    }
    this.#container =
      typeof selectorOrElement === 'string'
        ? document.querySelector(selectorOrElement)
        : selectorOrElement;
  }

  get container() {
    return this.#container;
  }

  mount(data = null) {
    if (!this.#container) return;
    this.#container.innerHTML = this.render(data);
    this.bindEvents();
  }

  /** Abstract method: wajib di-override oleh subclass */
  render(_data) {
    throw new Error('Abstract method render() wajib di-override oleh subclass.');
  }

  /** Hook method (opsional di-override) */
  bindEvents() {}
}
