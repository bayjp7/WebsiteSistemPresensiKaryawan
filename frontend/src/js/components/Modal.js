import { BaseComponent } from './BaseComponent.js';
import { Formatters } from '../core/Formatters.js';

/**
 * Komponen Modal reusable 1:1 Figma (Layar 03B, 04 Modal, 08B Modal).
 * (extends BaseComponent - PBO P5 & P9)
 */
export class Modal extends BaseComponent {
  #title = '';
  #subtitle = '';
  #bodyHtml = '';
  #wide = false;
  #onMounted = null;

  constructor(selector = '#modal-root') {
    super(selector);
  }

  open({ title, subtitle = '', bodyHtml, wide = false, onMounted = null }) {
    this.#title = title;
    this.#subtitle = subtitle;
    this.#bodyHtml = bodyHtml;
    this.#wide = Boolean(wide);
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
        <div class="modal-dialog ${this.#wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true">
          <div class="card-header" style="align-items:flex-start;margin-bottom:18px;">
            <div>
              <h2 class="card-title" style="font-size:17px;font-weight:700;">${Formatters.escapeHtml(this.#title)}</h2>
              ${this.#subtitle ? `<p class="card-subtitle">${Formatters.escapeHtml(this.#subtitle)}</p>` : ''}
            </div>
            <button type="button" class="modal-close-circle" id="modal-close-btn" aria-label="Tutup">×</button>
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
