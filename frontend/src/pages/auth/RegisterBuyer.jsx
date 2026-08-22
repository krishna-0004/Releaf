// src/pages/auth/RegisterBuyer.jsx

import RegistrationLayout from "../../components/auth/RegistrationLayout.jsx";
import RegistrationForm from "../../components/auth/RegistrationForm.jsx";

import {
  AUTH_ROLES,
} from "../../utils/constants.js";

export default function RegisterBuyer() {
  return (
    <RegistrationLayout
      title="Buyer Registration"
      description="Provide your organization details, purchasing requirements, GST information, and GST certificate."
      step={2}
      totalSteps={2}
    >
      <RegistrationForm
        role={AUTH_ROLES.BUYER}
      />
    </RegistrationLayout>
  );
}