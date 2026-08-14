// mongoSanitize
import sanitize from "mongo-sanitize";

export default function mongoSanitizeMiddleware(req, _res, next) {
  if (req.body) {
    req.body = sanitize(req.body);
  }

  if (req.params) {
    req.params = sanitize(req.params);
  }

  next();
}
