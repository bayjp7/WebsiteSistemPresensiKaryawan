import { BaseComponent } from './BaseComponent.js';
import { Formatters } from '../core/Formatters.js';

/**
 * Komponen Modal reusable (extends BaseComponent - PBO P5 & P9).
 */
export class Modal extends BaseComponent {
  #title = '';
  #bodyHtml = '';
  #onMounted = null;

  constructor(selector = '#modal-root') {
    super(selector);
  }

  open({ title, bodyHtml, onMounted = null }) {
    this.#title = title;
    this.#bodyHtml = bodyHtml;
    this.#onMounted = onMounted;
    this.mount();
  }

  close() {
    if (this.container) {
      this.container.innerHTML = '';
    }
  }

  render() {
    return `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-dialog" role="dialog" aria-modal="true">
          <div class="card-header">
            <h2 class="card-title">${Formatters.escapeHtml(this.#title)}</h2>
            <button type="button" class="btn-secondary btn-sm" id="modal-close-btn">Tutup</button>
          </div>
          <div id="modal-body">${this.#bodyHtml}</div>
        </div>
      </div>
    `;
  }

  bindEvents() {
    const backdrop = this.container.querySelector('#modal-backdrop');
    const closeBtn = this.container.querySelector('#modal-close-btn');
    closeBtn?.addEventListener('click', () => this.close());
    backdrop?.addEventListener('click', (e) => {
      if (e.target === backdrop) this.close();
    });
    if (typeof this.#onMounted === 'function') {
      this.#onMounted(this.container.querySelector('#modal-body'), this);
    }
  }
}
