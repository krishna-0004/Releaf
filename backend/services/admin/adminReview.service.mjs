// services/admin/adminReview.service.mjs

import mongoose from "mongoose";

import User from "../../models/users.model.mjs";
import Document from "../../models/document.model.mjs";

export async function reviewRegistration({
  userId,
  adminId,
  decision,
  rejectionReason,
}) {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw Object.assign(
      new Error("Invalid user ID"),
      { status: 400 },
    );
  }

  if (
    !mongoose.Types.ObjectId.isValid(adminId)
  ) {
    throw Object.assign(
      new Error("Invalid admin identity"),
      { status: 401 },
    );
  }

  if (
    decision !== "approve" &&
    decision !== "reject"
  ) {
    throw Object.assign(
      new Error("Invalid review decision"),
      { status: 400 },
    );
  }

  if (
    decision === "reject" &&
    (!rejectionReason ||
      !rejectionReason.trim())
  ) {
    throw Object.assign(
      new Error(
        "Rejection reason is required",
      ),
      { status: 400 },
    );
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const user = await User.findById(userId)
      .session(session)
      .select(
        "_id role status profileCompleted approval industryProfile.cto.documentId recyclerProfile.cto.documentId buyerProfile.gst.documentId",
      );

    if (!user) {
      throw Object.assign(
        new Error("User not found"),
        { status: 404 },
      );
    }

    if (user.status !== "pending") {
      throw Object.assign(
        new Error(
          `Only pending registrations can be reviewed. Current status: ${user.status}`,
        ),
        { status: 409 },
      );
    }

    let documentId = null;

    if (user.role === "industry") {
      documentId =
        user.industryProfile?.cto?.documentId;
    } else if (user.role === "recycler") {
      documentId =
        user.recyclerProfile?.cto?.documentId;
    } else if (user.role === "buyer") {
      documentId =
        user.buyerProfile?.gst?.documentId;
    }

    if (!documentId) {
      throw Object.assign(
        new Error(
          "Registration document is missing",
        ),
        { status: 409 },
      );
    }

    const document =
      await Document.findOne({
        _id: documentId,
        ownerId: user._id,
        entityId: user._id,
        entityType: "User",
      })
        .session(session)
        .select(
          "_id verification.status",
        );

    if (!document) {
      throw Object.assign(
        new Error(
          "Registration document not found",
        ),
        { status: 409 },
      );
    }

    const now = new Date();

    if (decision === "approve") {
      user.status = "active";

      user.approval.reviewedBy =
        adminId;

      user.approval.reviewedAt = now;

      user.approval.rejectionReason =
        undefined;

      document.verification = {
        status: "approved",

        reviewedBy: adminId,

        reviewedAt: now,
      };
    } else {
      user.status = "rejected";

      user.approval.reviewedBy =
        adminId;

      user.approval.reviewedAt = now;

      user.approval.rejectionReason =
        rejectionReason.trim();

      document.verification = {
        status: "rejected",

        reviewedBy: adminId,

        reviewedAt: now,

        notes: rejectionReason.trim(),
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

    await session.commitTransaction();

    return {
      user: {
        id: user._id,
        role: user.role,
        status: user.status,
        profileCompleted:
          user.profileCompleted,
      },

      review: {
        decision,
        reviewedBy: adminId,
        reviewedAt: now,
        rejectionReason:
          decision === "reject"
            ? rejectionReason.trim()
            : null,
      },

      document: {
        id: document._id,
        verificationStatus:
          document.verification.status,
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