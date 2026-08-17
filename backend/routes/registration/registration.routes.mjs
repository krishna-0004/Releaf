// routes/registration/registration.routes.mjs
import express from "express";
import { validate } from "../../middlewares/validate.mjs";
import { requireRegistrationAuth } from "../../middlewares/registrationAuth.mjs";
import { csrfProtect } from "../../middlewares/csrf.mjs";
import registrationSchema from "../../validators/registration/registration.validator.mjs";
import { register } from "../../controllers/registration/registration.controller.mjs";

const router = express.Router();

router.post(
  "/",
  requireRegistrationAuth,
  csrfProtect,
  validate({
    body: registrationSchema,
  }),
  register,
);

export default router;