// controllers/admin/admin.controller.mjs

import { reviewRegistration } from "../../services/admin/adminReview.service.mjs";

function getRequestMetadata(req) {
  return {
    requestId: typeof req.id === "string" ? req.id : undefined,

    ipAddress: req.ip,

    userAgent:
      typeof req.get === "function" ? req.get("user-agent") : undefined,

    source: "admin_panel",
  };
}

export async function reviewRegistrationController(req, res, next) {
  try {
    const result = await reviewRegistration({
      userId: req.validated.params.userId,

      adminId: req.auth.userId,

      decision: req.validated.body.decision,

      rejectionReason: req.validated.body.rejectionReason,

      requestMetadata: getRequestMetadata(req),
    });

    return res.status(200).json({
      success: true,

      message:
        result.review.decision === "approve"
          ? "Registration approved successfully"
          : "Registration rejected successfully",

      data: result,
    });
  } catch (err) {
    return next(err);
  }
}
