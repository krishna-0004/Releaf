// src/pages/auth/RegisterIndustry.jsx

import RegistrationLayout from "../../components/auth/RegistrationLayout.jsx";
import RegistrationForm from "../../components/auth/RegistrationForm.jsx";

import {
  AUTH_ROLES,
} from "../../utils/constants.js";

export default function RegisterIndustry() {
  return (
    <RegistrationLayout
      title="Industry Registration"
      description="Provide your organization details, industry information, and Consent to Operate document."
      step={2}
      totalSteps={2}
    >
      <RegistrationForm
        role={AUTH_ROLES.INDUSTRY}
      />
    </RegistrationLayout>
  );
}