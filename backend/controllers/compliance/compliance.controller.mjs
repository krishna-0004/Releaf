// backend/controllers/compliance/compliance.controller.mjs

import { getComplianceEarlyWarning } from "../../services/compliance/compliance.service.mjs";

/* ========================================================================== */
/* Compliance Early Warning                                                    */
/* ========================================================================== */

export async function getEarlyWarning(req, res, next) {
  try {
    const result = await getComplianceEarlyWarning({
      auth: req.auth,
    });

    return res.status(200).json({
      success: true,

      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
