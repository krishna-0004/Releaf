// middlewares/csrf.mjs
import { verifyCsrf } from "../utils/csrf.mjs";

const WRITE_METHODS = new Set([
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

export function csrfProtect(req, res, next) {
  if (!WRITE_METHODS.has(req.method)) {
    return next();
  }

  if (!verifyCsrf(req)) {
    return res.status(403).json({
      success: false,
      message: "Invalid CSRF token",
    });
  }

  return next();
}