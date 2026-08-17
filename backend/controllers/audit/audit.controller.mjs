// controllers/audit/audit.controller.mjs

import { listAuditLogs } from "../../services/audit/audit.service.mjs";

export async function listAuditLogsController(req, res, next) {
  try {
    const result = await listAuditLogs({
      page: req.validated.query.page,

      limit: req.validated.query.limit,

      action: req.validated.query.action,

      actorUserId: req.validated.query.actorUserId,

      targetType: req.validated.query.targetType,

      targetId: req.validated.query.targetId,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}
