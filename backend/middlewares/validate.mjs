// middlewares/validate.mjs
import mongoose from "mongoose";

export function validate(schema) {
  return (req, res, next) => {
    try {
      req.validated = req.validated || {};

      // BODY
      if (schema.body) {
        req.validated.body = schema.body.parse(req.body ?? {});
      } else if (!schema.query && !schema.params) {
        // backward compatibility (body-only schemas)
        req.validated.body = schema.parse(req.body ?? {});
      }

      // QUERY
      if (schema.query) {
        req.validated.query = schema.query.parse(req.query ?? {});
      }

      // PARAMS
      if (schema.params) {
        req.validated.params = schema.params.parse(req.params ?? {});
      }

      next();
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: err.errors ?? err.message,
      });
    }
  };
}

export function validateObjectIdParam(paramName) {
  return (req, res, next) => {
    const val = req.params?.[paramName];

    if (!mongoose.Types.ObjectId.isValid(val)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ${paramName}`,
      });
    }

    next();
  };
}
