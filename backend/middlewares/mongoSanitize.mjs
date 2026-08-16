// middlewares/mongoSanitize.mjs

import sanitize from "mongo-sanitize";

export default function mongoSanitizeMiddleware(req, _res, next) {
  // Sanitize request body
  if (req.body && typeof req.body === "object") {
    const sanitizedBody = sanitize(req.body);

    Object.keys(req.body).forEach((key) => {
      delete req.body[key];
    });

    Object.assign(req.body, sanitizedBody);
  }

  // Sanitize route parameters
  if (req.params && typeof req.params === "object") {
    const sanitizedParams = sanitize(req.params);

    Object.keys(req.params).forEach((key) => {
      delete req.params[key];
    });

    Object.assign(req.params, sanitizedParams);
  }

  // DO NOT assign to req.query.
  // Express exposes req.query as a getter in the current router version.
  // Query sanitization will be handled without replacing req.query.

  next();
}