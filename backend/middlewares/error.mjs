// middlewares/error.mjs

import mongoose from "mongoose";

export default function errorHandler(err, _req, res, _next) {
  console.error(err);

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
  }

   if (err?.code === 11000) {
    const fields = Object.keys(
      err.keyPattern || err.keyValue || {}
    );

    return res.status(409).json({
      success: false,
      message: "A record with the provided value already exists",

      ...(process.env.NODE_ENV !== "production" && fields.length
        ? { fields }
        : {}),
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      success: false,
      message: "Invalid resource identifier",
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      success: false,
      message: "Database validation failed",

      ...(process.env.NODE_ENV !== "production"
        ? {
            errors: Object.values(err.errors).map((error) => ({
              field: error.path,
              message: error.message,
            })),
          }
        : {}),
    });
  }

  if (
    Number.isInteger(err?.status) &&
    err.status >= 400 &&
    err.status < 500
  ) {
    return res.status(err.status).json({
      success: false,
      message: err.message || "Request failed",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
}