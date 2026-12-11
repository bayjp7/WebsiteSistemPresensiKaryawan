/**
 * BaseController OOP untuk menyatukan wrapper async dan format respons standar API.
 */
export class BaseController {
  handle(fn) {
    return async (req, res, next) => {
      try {
        await fn.call(this, req, res, next);
      } catch (err) {
        next(err);
      }
    };
  }

  ok(res, data, message = null, status = 200) {
    const payload = { success: true, data };
    if (message) payload.message = message;
    return res.status(status).json(payload);
  }
}
