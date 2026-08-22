// middlewares/auth.mjs
import { verifyAccessToken } from "../utils/authTokens.mjs";
import User from "../models/users.model.mjs";

export async function requireAuth(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (
      typeof authorization !== "string" ||
      !/^Bearer\s+/i.test(authorization)
    ) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = authorization
      .replace(/^Bearer\s+/i, "")
      .trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const payload = verifyAccessToken(token);

    if (
      payload.type !== "access" ||
      typeof payload.sub !== "string" ||
      !payload.sub
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
    }

    const user = await User.findById(payload.sub).select(
      "_id role status profileCompleted contact.email company.name auth.emailVerified",
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is not active",
      });
    }

    req.auth = {
      userId: user._id.toString(),
      role: user.role,
      tokenId: payload.jti,
    };

    req.user = user;

    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }
}
export async function requireRegistrationStatusAuth(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (
      typeof authorization !== "string" ||
      !/^Bearer\s+/i.test(authorization)
    ) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = authorization
      .replace(/^Bearer\s+/i, "")
      .trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const payload = verifyAccessToken(token);

    if (
      payload.type !== "access" ||
      typeof payload.sub !== "string" ||
      !payload.sub
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
    }

    const user = await User.findById(payload.sub).select(
      "_id role status profileCompleted contact.email company.name auth.emailVerified",
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    req.auth = {
      userId: user._id.toString(),
      role: user.role,
      tokenId: payload.jti,
    };

    req.user = user;

    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }
}

export function requireRole(...allowedRoles) {
  const roles = new Set(allowedRoles);

  return (req, res, next) => {
    if (!req.auth || !roles.has(req.auth.role)) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions",
      });
    }

    return next();
  };
}