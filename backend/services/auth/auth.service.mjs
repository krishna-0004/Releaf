// services/auth/auth.service.mjs

import User from "../../models/users.model.mjs";
import RefreshToken from "../../models/refreshToken.model.mjs";

import { AUTH_CONFIG } from "../../configs/auth.mjs";

import {
  createAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  generateTokenFamilyId,
} from "../../utils/authTokens.mjs";

/*
 * ============================================================
 * Refresh Rotation Single-Flight
 * ============================================================
 *
 * A browser can accidentally send multiple refresh requests
 * at the same time.
 *
 * Example:
 *
 * Request A -> old refresh token
 * Request B -> same old refresh token
 *
 * Without coordination:
 *
 * - A rotates successfully.
 * - B sees the old token as already rotated.
 * - B could incorrectly be treated as token theft.
 *
 * We therefore share the SAME in-flight rotation promise for
 * requests using the exact same refresh-token hash.
 *
 * IMPORTANT:
 *
 * - The raw refresh token is NEVER stored here.
 * - Only its SHA-256 hash is used as the map key.
 * - The map only exists while the operation is running.
 * - Nothing sensitive is persisted to MongoDB.
 *
 * This prevents concurrent requests handled by the same Node
 * process from being treated as token reuse.
 *
 * For a multi-instance deployment, this single-flight layer
 * should be moved to a shared Redis-based coordination layer.
 */
const refreshRotationFlights = new Map();

/*
 * Remove a completed single-flight operation.
 */
function cleanupRefreshRotationFlight(tokenHash, promise) {
  if (refreshRotationFlights.get(tokenHash) === promise) {
    refreshRotationFlights.delete(tokenHash);
  }
}

/*
 * Create a new refresh-token record.
 *
 * SECURITY:
 *
 * - Raw refresh token exists only in memory.
 * - Only SHA-256 hash is stored in MongoDB.
 * - A family ID is generated exactly once.
 */
async function createRefreshSession({ userId, familyId }) {
  const refreshToken = generateRefreshToken();

  const tokenHash = hashRefreshToken(refreshToken);

  const resolvedFamilyId = familyId || generateTokenFamilyId();

  const expiresAt = new Date(Date.now() + AUTH_CONFIG.refreshTokenExpiresInMs);

  const created = await RefreshToken.create({
    userId,

    tokenHash,

    familyId: resolvedFamilyId,

    expiresAt,
  });

  return {
    id: created._id,

    refreshToken,

    tokenHash,

    familyId: resolvedFamilyId,

    expiresAt,
  };
}

/*
 * ============================================================
 * Token Family Revocation
 * ============================================================
 *
 * Used only when genuine refresh-token reuse is detected.
 */
async function revokeTokenFamily(familyId) {
  if (typeof familyId !== "string" || !familyId) {
    return;
  }

  const now = new Date();

  await RefreshToken.updateMany(
    {
      familyId,

      revokedAt: null,
    },

    {
      $set: {
        revokedAt: now,

        reuseDetectedAt: now,
      },
    },
  );
}

/*
 * ============================================================
 * Google Login
 * ============================================================
 */
export async function loginWithGoogle({ googleUser }) {
  if (
    !googleUser ||
    googleUser.provider !== "google" ||
    typeof googleUser.providerId !== "string" ||
    !googleUser.providerId
  ) {
    throw Object.assign(new Error("Invalid Google authentication identity"), {
      status: 401,
    });
  }

  if (googleUser.emailVerified !== true) {
    throw Object.assign(new Error("Google email must be verified"), {
      status: 403,
    });
  }

  const email = googleUser.email?.trim().toLowerCase();

  if (!email) {
    throw Object.assign(new Error("Google account email is required"), {
      status: 401,
    });
  }

  const user = await User.findOne({
    "auth.provider": "google",

    "auth.providerId": googleUser.providerId,
  });

  if (!user) {
    return {
      registered: false,

      user: null,
    };
  }

  /*
   * Never allow a Google identity to silently
   * switch to another registered email.
   */
  if (user.contact.email !== email) {
    throw Object.assign(
      new Error("Google identity email does not match the registered account"),
      {
        status: 401,
      },
    );
  }

  if (user.auth.emailVerified !== true) {
    user.auth.emailVerified = true;

    await user.save();
  }

  /*
   * Only active accounts receive normal
   * application authentication.
   */
  if (user.status !== "active") {
    return {
      registered: true,
      blocked: true,
      status: user.status,
      user: null,
    };
  }

  const accessToken = createAccessToken({
    userId: user._id,
    role: user.role,
  });

  const refreshSession = await createRefreshSession({
    userId: user._id,
  });

  const lastLoginAt = new Date();

  await User.updateOne(
    { _id: user._id },

    {
      $set: {
        lastLoginAt,
      },
    },
  );

  user.lastLoginAt = lastLoginAt;

  return {
    registered: true,
    blocked: false,
    user,
    accessToken,
    refreshToken: refreshSession.refreshToken,
    refreshExpiresAt: refreshSession.expiresAt,
  };
}

/*
 * ============================================================
 * Internal Refresh Rotation
 * ============================================================
 *
 * This function performs the actual security-sensitive
 * rotation.
 *
 * It must NOT contain any concurrency grace period.
 *
 * If an already-rotated token reaches this function,
 * it is reuse and the family is revoked.
 */
async function performRefreshRotation(rawRefreshToken, tokenHash) {
  const token = await RefreshToken.findOne({
    tokenHash,
  })
    .select("+tokenHash +replacedByTokenHash")
    .lean();

  if (!token) {
    throw Object.assign(new Error("Invalid refresh token"), {
      status: 401,
    });
  }

  const now = new Date();

  /*
   * Expiration is not reuse.
   */
  if (token.expiresAt <= now) {
    throw Object.assign(new Error("Refresh token expired"), {
      status: 401,
    });
  }

  /*
   * If this token already has a replacement,
   * it has already been consumed.
   *
   * Any request reaching this point with that
   * token is genuine reuse.
   */
  if (token.replacedByTokenHash) {
    await revokeTokenFamily(token.familyId);

    throw Object.assign(new Error("Refresh token reuse detected"), {
      status: 401,

      code: "REFRESH_TOKEN_REUSE",
    });
  }

  /*
   * A revoked token without a replacement
   * is invalid.
   *
   * This normally represents logout or
   * administrative session revocation.
   */
  if (token.revokedAt) {
    throw Object.assign(new Error("Refresh token revoked"), {
      status: 401,
    });
  }

  /*
   * Always re-check the account before issuing
   * another authentication pair.
   */
  const user = await User.findById(token.userId)
    .select(
      [
        "_id",
        "role",
        "status",
        "profileCompleted",
        "company",
        "contact.personName",
        "contact.email",
        "address",
        "industryProfile.industryId",
        "industryProfile.sector",
        "industryProfile.pollutionCategory",
        "recyclerProfile.recoveryTechnologies",
        "recyclerProfile.processingCapacity",
        "buyerProfile.productsWanted",
      ].join(" "),
    )
    .lean();

  if (!user) {
    await RefreshToken.updateOne(
      {
        _id: token._id,

        revokedAt: null,

        replacedByTokenHash: null,
      },

      {
        $set: {
          revokedAt: now,
        },
      },
    );

    throw Object.assign(new Error("User no longer exists"), {
      status: 401,
    });
  }

  if (user.status !== "active") {
    await RefreshToken.updateOne(
      {
        _id: token._id,

        revokedAt: null,

        replacedByTokenHash: null,
      },

      {
        $set: {
          revokedAt: now,
        },
      },
    );

    throw Object.assign(new Error("Account is not active"), {
      status: 403,
    });
  }

  /*
   * Generate the replacement BEFORE consuming
   * the old token.
   *
   * This guarantees that a database failure during
   * token creation does not leave the old token
   * revoked without a replacement.
   */
  const replacement = await createRefreshSession({
    userId: user._id,

    familyId: token.familyId,
  });

  /*
   * ATOMIC ROTATION
   *
   * Exactly one request can successfully change:
   *
   * revokedAt: null
   * replacedByTokenHash: null
   *
   * into the consumed state.
   */
  const claimed = await RefreshToken.updateOne(
    {
      _id: token._id,

      revokedAt: null,

      replacedByTokenHash: null,

      expiresAt: {
        $gt: now,
      },
    },

    {
      $set: {
        revokedAt: now,

        lastUsedAt: now,

        replacedByTokenHash: replacement.tokenHash,
      },
    },
  );

  /*
   * The atomic claim failed.
   *
   * This should normally only happen if another
   * process/request rotated or revoked the token
   * between our read and atomic update.
   *
   * The replacement created by THIS request was
   * never returned to a client, so delete it.
   */
  if (claimed.modifiedCount !== 1) {
    await RefreshToken.deleteOne({
      _id: replacement.id,
    }).catch(() => {
      /*
       * Cleanup failure must not alter the
       * security decision below.
       */
    });

    /*
     * Re-read the original token.
     */
    const latest = await RefreshToken.findById(token._id)
      .select("+replacedByTokenHash")
      .lean();

    /*
     * If it now has a replacement, another
     * request successfully consumed it.
     *
     * IMPORTANT:
     *
     * We do NOT classify this as legitimate
     * concurrency here.
     *
     * Genuine concurrency is handled by the
     * single-flight layer BEFORE this function
     * is entered.
     */
    if (latest?.replacedByTokenHash) {
      await revokeTokenFamily(token.familyId);

      throw Object.assign(new Error("Refresh token reuse detected"), {
        status: 401,

        code: "REFRESH_TOKEN_REUSE",
      });
    }

    throw Object.assign(new Error("Refresh token is no longer valid"), {
      status: 401,
    });
  }

  /*
   * The old token has now been consumed
   * successfully.
   *
   * Only now issue the access token.
   */
  const accessToken = createAccessToken({
    userId: user._id,

    role: user.role,
  });

  return {
    accessToken,

    refreshToken: replacement.refreshToken,

    refreshExpiresAt: replacement.expiresAt,

    user,
  };
}

/*
 * ============================================================
 * Public Refresh Rotation
 * ============================================================
 *
 * This is the concurrency-safe entry point.
 *
 * Multiple requests carrying the exact same refresh
 * token share one Promise.
 *
 * Therefore:
 *
 * Request A:
 *   creates replacement
 *
 * Request B:
 *   receives the EXACT SAME result
 *
 * No second refresh-token branch is created.
 * No family is revoked.
 * No raw refresh token is persisted.
 */
export async function rotateRefreshToken(rawRefreshToken) {
  if (typeof rawRefreshToken !== "string" || rawRefreshToken.length < 40) {
    throw Object.assign(new Error("Invalid refresh token"), {
      status: 401,
    });
  }

  const tokenHash = hashRefreshToken(rawRefreshToken);

  /*
   * If this exact refresh token is already
   * being rotated by this Node process,
   * return the same in-flight result.
   */
  const existingFlight = refreshRotationFlights.get(tokenHash);

  if (existingFlight) {
    return existingFlight;
  }

  /*
   * Create the single rotation Promise.
   *
   * IMPORTANT:
   *
   * The Promise itself is stored temporarily.
   * The raw token is NOT stored.
   */
  const rotationPromise = performRefreshRotation(rawRefreshToken, tokenHash);

  refreshRotationFlights.set(tokenHash, rotationPromise);

  /*
   * Always remove the in-flight entry after
   * completion.
   *
   * This prevents memory leaks and ensures
   * future requests are evaluated normally.
   */
  rotationPromise.then(
    () => {
      cleanupRefreshRotationFlight(tokenHash, rotationPromise);
    },
    () => {
      cleanupRefreshRotationFlight(tokenHash, rotationPromise);
    },
  );

  return rotationPromise;
}

/*
 * ============================================================
 * Logout
 * ============================================================
 */
export async function revokeRefreshToken(rawRefreshToken) {
  if (typeof rawRefreshToken !== "string") {
    return;
  }

  const tokenHash = hashRefreshToken(rawRefreshToken);

  await RefreshToken.updateOne(
    {
      tokenHash,

      revokedAt: null,
    },

    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );
}

/*
 * ============================================================
 * Logout All Sessions
 * ============================================================
 */
export async function revokeAllUserSessions(userId) {
  await RefreshToken.updateMany(
    {
      userId,

      revokedAt: null,
    },

    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );
}
