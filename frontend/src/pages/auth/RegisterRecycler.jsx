// src/pages/auth/RegisterRecycler.jsx

import RegistrationLayout from "../../components/auth/RegistrationLayout.jsx";
import RegistrationForm from "../../components/auth/RegistrationForm.jsx";

import {
  AUTH_ROLES,
} from "../../utils/constants.js";

export default function RegisterRecycler() {
  return (
    <RegistrationLayout
      title="Recycler Registration"
      description="Provide your organization details, recovery capabilities, processing capacity, and Consent to Operate document."
      step={2}
      totalSteps={2}
    >
      <RegistrationForm
        role={AUTH_ROLES.RECYCLER}
      />
    </RegistrationLayout>
  );
}