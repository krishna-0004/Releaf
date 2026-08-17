// middlewares/validate.mjs
import mongoose from "mongoose";

export function validate(schema) {
  return (req, res, next) => {
    try {
      req.validated = req.validated || {};

      if (schema.body) {
        req.validated.body = schema.body.parse(req.body ?? {});
      } else if (!schema.query && !schema.params) {
        req.validated.body = schema.parse(req.body ?? {});
      }

      if (schema.query) {
        req.validated.query = schema.query.parse(req.query ?? {});
      }

      if (schema.params) {
        req.validated.params = schema.params.parse(req.params ?? {});
      }

      return next();
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors:
          err.issues?.map((issue) => ({
            path: issue.path,
            message: issue.message,
          })) ?? [],
      });
    }
  };
}

export function validateObjectIdParam(paramName) {
  return (req, res, next) => {
    const value = req.params?.[paramName];

    if (
      typeof value !== "string" ||
      !mongoose.Types.ObjectId.isValid(value)
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid ${paramName}`,
      });
    }

    return next();
  };
}