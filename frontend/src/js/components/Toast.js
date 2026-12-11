/**
 * Notifikasi Toast sederhana berbasis OOP.
 */
export class Toast {
  static #stack = null;

  static #ensureStack() {
    if (!Toast.#stack) {
      Toast.#stack = document.createElement('div');
      Toast.#stack.className = 'toast-stack';
      document.body.appendChild(Toast.#stack);
    }
    return Toast.#stack;
  }

  static show(message, type = 'success', durationMs = 4000) {
    const stack = Toast.#ensureStack();
    const el = document.createElement('div');
    el.className = `toast-item ${type}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, durationMs);
  }

  static success(msg) {
    Toast.show(msg, 'success');
  }

  static error(msg) {
    Toast.show(msg, 'error', 5500);
  }

  static warning(msg) {
    Toast.show(msg, 'warning', 4500);
  }
}
