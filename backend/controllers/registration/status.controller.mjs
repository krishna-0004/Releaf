// controllers/registration/status.controller.mjs

import User from "../../models/users.model.mjs";

export async function getRegistrationStatus(req, res, next) {
  try {
    const email = req.registrationAuth?.email?.trim().toLowerCase();

    if (!email) {
      return res.status(401).json({
        success: false,
        message: "Registration authentication required",
      });
    }

    const user = await User.findOne({
      "contact.email": email,
    })
      .select(
        [
          "_id",
          "role",
          "status",
          "profileCompleted",
          "profileCompletedAt",
          "company.name",
          "company.legalName",
          "contact.personName",
          "contact.email",
          "approval.reviewedAt",
          "approval.rejectionReason",
          "approval.resubmissionCount",
          "createdAt",
          "updatedAt",
        ].join(" "),
      )
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Registration account not found",
      });
    }

    return res.status(200).json({
      success: true,

      data: {
        registration: {
          id: user._id,

          role: user.role,

          status: user.status,

          profileCompleted: user.profileCompleted,

          profileCompletedAt: user.profileCompletedAt,

          company: user.company
            ? {
                name: user.company.name,
                legalName: user.company.legalName,
              }
            : undefined,

          contact: user.contact
            ? {
                personName: user.contact.personName,

                email: user.contact.email,
              }
            : undefined,

          approval: {
            reviewedAt: user.approval?.reviewedAt || null,

            rejectionReason:
              user.status === "rejected"
                ? user.approval?.rejectionReason || null
                : null,

            resubmissionCount: user.approval?.resubmissionCount || 0,
          },

          createdAt: user.createdAt,

          updatedAt: user.updatedAt,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}
