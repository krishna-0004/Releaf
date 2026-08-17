// services/admin/adminReview.service.mjs

import mongoose from "mongoose";

import User from "../../models/users.model.mjs";
import Document from "../../models/document.model.mjs";

import { createNotification } from "../notification/notification.service.mjs";

import { createAuditLog } from "../audit/audit.service.mjs";

function createError(message, status) {
  return Object.assign(new Error(message), { status });
}

function getRegistrationDocumentId(user) {
  if (user.role === "industry") {
    return user.industryProfile?.cto?.documentId;
  }

  if (user.role === "recycler") {
    return user.recyclerProfile?.cto?.documentId;
  }

  if (user.role === "buyer") {
    return user.buyerProfile?.gst?.documentId;
  }

  return null;
}

function getDocumentType(role) {
  if (role === "industry" || role === "recycler") {
    return "cto";
  }

  if (role === "buyer") {
    return "gst_certificate";
  }

  return null;
}

export async function reviewRegistration({
  userId,
  adminId,
  decision,
  rejectionReason,
  requestMetadata,
}) {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw createError("Invalid user ID", 400);
  }

  if (!mongoose.Types.ObjectId.isValid(adminId)) {
    throw createError("Invalid admin identity", 401);
  }

  if (decision !== "approve" && decision !== "reject") {
    throw createError("Invalid review decision", 400);
  }

  const normalizedReason =
    typeof rejectionReason === "string" ? rejectionReason.trim() : "";

  if (decision === "reject" && !normalizedReason) {
    throw createError("Rejection reason is required", 400);
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const user = await User.findById(userId)
      .session(session)
      .select(
        [
          "_id",
          "role",
          "status",
          "profileCompleted",
          "contact.email",
          "company.name",
          "approval",
          "industryProfile.cto.documentId",
          "recyclerProfile.cto.documentId",
          "buyerProfile.gst.documentId",
        ].join(" "),
      );

    if (!user) {
      throw createError("User not found", 404);
    }

    if (user.status !== "pending") {
      throw createError(
        `Only pending registrations can be reviewed. Current status: ${user.status}`,
        409,
      );
    }

    const documentId = getRegistrationDocumentId(user);

    if (!documentId) {
      throw createError("Registration document is missing", 409);
    }

    const expectedDocumentType = getDocumentType(user.role);

    const document = await Document.findOne({
      _id: documentId,

      ownerId: user._id,

      entityId: user._id,

      entityType: "User",

      type: expectedDocumentType,
    })
      .session(session)
      .select(
        [
          "_id",
          "ownerId",
          "entityId",
          "entityType",
          "type",
          "verification.status",
        ].join(" "),
      );

    if (!document) {
      throw createError("Registration document not found", 409);
    }

    const previousStatus = user.status;

    const now = new Date();

    const nextStatus = decision === "approve" ? "active" : "rejected";

    user.status = nextStatus;

    user.approval = user.approval || {};

    user.approval.reviewedBy = adminId;

    user.approval.reviewedAt = now;

    if (decision === "approve") {
      user.approval.rejectionReason = undefined;

      document.verification = {
        status: "approved",

        reviewedBy: adminId,

        reviewedAt: now,
      };
    } else {
      user.approval.rejectionReason = normalizedReason;

      document.verification = {
        status: "rejected",

        reviewedBy: adminId,

        reviewedAt: now,

        notes: normalizedReason,
      };
    }

    await user.save({
      session,

      validateModifiedOnly: true,
    });

    await document.save({
      session,

      validateModifiedOnly: true,
    });

    /* ---------------------------------------------------------------------- */
    /* Audit                                                                   */
    /* ---------------------------------------------------------------------- */

    await createAuditLog({
      actor: {
        userId: adminId,
        role: "admin",
      },

      action: decision === "approve" ? "user_approved" : "user_rejected",

      target: {
        type: "User",
        id: user._id,
      },

      description:
        decision === "approve"
          ? "Admin approved a pending user registration."
          : "Admin rejected a pending user registration.",

      changes: {
        fields: [
          "status",
          "approval.reviewedBy",
          "approval.reviewedAt",
          ...(decision === "reject" ? ["approval.rejectionReason"] : []),
        ],

        before: {
          status: previousStatus,
        },

        after: {
          status: nextStatus,
        },
      },

      ...(decision === "reject"
        ? {
            reason: normalizedReason,
          }
        : {}),

      request: requestMetadata,

      metadata: {
        documentId: document._id.toString(),

        documentType: document.type,

        decision,
      },

      occurredAt: now,

      session,
    });

    /* ---------------------------------------------------------------------- */
    /* User Notification                                                       */
    /* ---------------------------------------------------------------------- */

    if (decision === "approve") {
      await createNotification({
        userId: user._id,

        type: "account",

        event: "account_approved",

        title: "Registration approved",

        message:
          "Your ReLeaf registration has been approved. You can now access the platform.",

        source: {
          type: "User",
          id: user._id,
        },

        priority: "high",

        actionUrl: "/dashboard",

        metadata: {
          role: user.role,
        },

        occurredAt: now,

        idempotencyKey: `USER:${user._id}:ACCOUNT_APPROVED`,

        session,
      });
    } else {
      await createNotification({
        userId: user._id,

        type: "account",

        event: "account_rejected",

        title: "Registration requires changes",

        message: `Your ReLeaf registration was rejected. Reason: ${normalizedReason}`,

        source: {
          type: "User",
          id: user._id,
        },

        priority: "high",

        actionUrl: "/register?mode=resubmit",

        metadata: {
          role: user.role,
        },

        occurredAt: now,

        idempotencyKey: `USER:${user._id}:ACCOUNT_REJECTED:${now.getTime()}`,

        session,
      });
    }

    await session.commitTransaction();

    return {
      user: {
        id: user._id,

        role: user.role,

        status: user.status,

        profileCompleted: user.profileCompleted,
      },

      review: {
        decision,

        reviewedBy: adminId,

        reviewedAt: now,

        rejectionReason: decision === "reject" ? normalizedReason : null,
      },

      document: {
        id: document._id,

        verificationStatus: document.verification.status,
      },
    };
  } catch (err) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw err;
  } finally {
    await session.endSession();
  }
}
