// csrf.mjs
import { verifyCsrf } from "../utils/csrf.mjs";

export function csrfProtect(req, res, next) {
  const writeMethods = ["POST", "PATCH", "PUT", "DELETE"];
  if (!writeMethods.includes(req.method)) return next();

  if (!verifyCsrf(req)) {
    return res.status(403).json({ message: "Invalid CSRF token" });
  }

  next();
}
