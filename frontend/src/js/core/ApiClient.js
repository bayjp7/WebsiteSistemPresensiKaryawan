/**
 * PBO P4 (Encapsulation) & P11 (Custom Exception) pada Frontend.
 */
export class ApiError extends Error {
  constructor(message, statusCode = 500, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class ApiClient {
  #baseUrl;
  #tokenKey = 'attendify_jwt_token';
  #userKey = 'attendify_user_profile';

  constructor(baseUrl = ApiClient.resolveBaseUrl()) {
    this.#baseUrl = baseUrl;
  }

  static resolveBaseUrl() {
    if (window.ATTENDIFY_API_URL && window.ATTENDIFY_API_URL.trim()) {
      return window.ATTENDIFY_API_URL.trim().replace(/\/+$/, '');
    }
    const host = window.location.hostname || 'localhost';
    const port = window.location.port;
    const isLocalHost = host === 'localhost' || host === '127.0.0.1';
    if (isLocalHost && port !== '4000') {
      return `http://${host}:4000/api`;
    }
    return `${window.location.origin}/api`;
  }

  get token() {
    return localStorage.getItem(this.#tokenKey) || sessionStorage.getItem(this.#tokenKey);
  }

  setToken(token, remember = true) {
    localStorage.removeItem(this.#tokenKey);
    sessionStorage.removeItem(this.#tokenKey);
    if (token) {
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem(this.#tokenKey, token);
    }
  }

  get cachedUser() {
    try {
      const raw = localStorage.getItem(this.#userKey) || sessionStorage.getItem(this.#userKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setUser(user, remember = true) {
    localStorage.removeItem(this.#userKey);
    sessionStorage.removeItem(this.#userKey);
    if (user) {
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem(this.#userKey, JSON.stringify(user));
    }
  }

  clearSession() {
    this.setToken(null);
    this.setUser(null);
  }

  async request(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    let response;
    try {
      response = await fetch(`${this.#baseUrl}${endpoint}`, {
        ...options,
        headers
      });
    } catch {
      throw new ApiError(
        'Tidak dapat terhubung ke server backend (http://localhost:4000). Pastikan server backend sudah dijalankan.',
        0,
        'NETWORK_ERROR'
      );
    }

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const authSkipClear = ['/auth/login', '/auth/forgot-password', '/auth/reset-password', '/auth/change-password'];
      if (response.status === 401 && !authSkipClear.includes(endpoint)) {
        this.clearSession();
      }
      throw new ApiError(
        payload?.error?.message || 'Permintaan gagal diproses.',
        response.status,
        payload?.error?.code || 'HTTP_ERROR'
      );
    }
    return payload;
  }

  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }

  post(endpoint, body) {
    return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) });
  }

  put(endpoint, body) {
    return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) });
  }

  patch(endpoint, body) {
    return this.request(endpoint, { method: 'PATCH', body: JSON.stringify(body) });
  }

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}
