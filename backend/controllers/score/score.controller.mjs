// controllers/score/score.controller.mjs

import {
  getMeasurementScore,
  getLatestMeasurementScore,
  getScoreHistory,
} from "../../services/score/score.service.mjs";

/* ========================================================================== */
/* Latest Score                                                                */
/* ========================================================================== */

export async function getLatestScore(req, res, next) {
  try {
    const result =
      await getLatestMeasurementScore({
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

/* ========================================================================== */
/* Score History                                                               */
/* ========================================================================== */

export async function getHistory(req, res, next) {
  try {
    const result =
      await getScoreHistory({
        auth: req.auth,
        query: req.validated.query,
      });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

/* ========================================================================== */
/* Specific Measurement Score                                                  */
/* ========================================================================== */

export async function getScore(req, res, next) {
  try {
    const result =
      await getMeasurementScore({
        auth: req.auth,
        measurementId:
          req.validated.params.measurementId,
      });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}