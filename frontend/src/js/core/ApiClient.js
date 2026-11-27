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

  constructor(baseUrl = 'http://localhost:4000/api') {
    this.#baseUrl = baseUrl;
  }

  get token() {
    return localStorage.getItem(this.#tokenKey);
  }

  setToken(token) {
    if (token) localStorage.setItem(this.#tokenKey, token);
    else localStorage.removeItem(this.#tokenKey);
  }

  async request(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const response = await fetch(`${this.#baseUrl}${endpoint}`, {
      ...options,
      headers
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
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

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}
