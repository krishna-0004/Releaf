// src/components/auth/RegistrationForm.jsx

import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import FormField from "./FormField.jsx";
import DocumentUpload from "./DocumentUpload.jsx";

import {
  submitRegistration,
  resubmitRegistration,
} from "../../services/registration.service.js";

import {
  AUTH_ROLES,
  BUYER_PRODUCTS,
  BUYER_PRODUCT_LABELS,
  POLLUTION_CATEGORIES,
  POLLUTION_CATEGORY_LABELS,
  PROCESSING_CAPACITY_UNITS,
  PROCESSING_CAPACITY_UNIT_LABELS,
  RECOVERY_TECHNOLOGIES,
  RECOVERY_TECHNOLOGY_LABELS,
} from "../../utils/constants.js";

const INITIAL_FORM = Object.freeze({
  companyName: "",
  contactPerson: "",
  phone: "",
  email: "",
  line1: "",
  line2: "",
  city: "",
  district: "",
  state: "",
  pincode: "",
  sector: "",
  pollutionCategory: "",
  recoveryTechnologies: [],
  processingCapacityValue: "",
  processingCapacityUnit: "",
  productsWanted: [],
  gstin: "",
  legalBusinessName: "",
});

const ROLE_TITLES = Object.freeze({
  [AUTH_ROLES.INDUSTRY]: "Industry registration",
  [AUTH_ROLES.RECYCLER]: "Recycler registration",
  [AUTH_ROLES.BUYER]: "Buyer registration",
});

const ROLE_ACCENTS = Object.freeze({
  [AUTH_ROLES.INDUSTRY]: {
    badge: "bg-blue-50 text-blue-700 ring-blue-600/15",
    icon: "bg-blue-600",
    line: "bg-blue-600",
    soft: "bg-blue-50/60",
  },
  [AUTH_ROLES.RECYCLER]: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
    icon: "bg-emerald-600",
    line: "bg-emerald-600",
    soft: "bg-emerald-50/60",
  },
  [AUTH_ROLES.BUYER]: {
    badge: "bg-violet-50 text-violet-700 ring-violet-600/15",
    icon: "bg-violet-600",
    line: "bg-violet-600",
    soft: "bg-violet-50/60",
  },
});

function SectionIcon({ type }) {
  if (type === "organization") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-5 w-5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4M8 9h.01M12 9h.01M16 9h.01M8 13h.01M12 13h.01M16 13h.01"
        />
      </svg>
    );
  }

  if (type === "contact") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-5 w-5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
        />
        <circle cx="9" cy="7" r="4" />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
        />
      </svg>
    );
  }

  if (type === "address") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-5 w-5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"
        />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    );
  }

  if (type === "document") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-5 w-5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M14 2v6h6M8 13h8M8 17h5"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-5 w-5"
    >
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l2.5 2.5" />
    </svg>
  );
}

function SectionHeader({ number, title, description, type, accent }) {
  return (
    <div className="mb-6 flex items-start gap-4">
      <div
        className={[
          "relative flex h-11 w-11 shrink-0 items-center justify-center",
          "rounded-xl text-white shadow-sm",
          accent.icon,
        ].join(" ")}
      >
        <SectionIcon type={type} />

        <span
          className={[
            "absolute -right-1.5 -top-1.5 flex h-5 min-w-5",
            "items-center justify-center rounded-full bg-white px-1",
            "text-[10px] font-bold text-slate-600 shadow-sm ring-1 ring-slate-200",
          ].join(" ")}
        >
          {number}
        </span>
      </div>

      <div className="min-w-0 pt-0.5">
        <h2 className="text-base font-bold tracking-tight text-slate-950 sm:text-lg">
          {title}
        </h2>

        {description && (
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

function SectionCard({ number, title, description, type, accent, children }) {
  return (
    <section
      className={[
        "group relative overflow-hidden rounded-2xl border border-slate-200",
        "bg-white shadow-sm transition duration-300",
        "hover:border-slate-300 hover:shadow-md",
      ].join(" ")}
    >
      <div
        className={[
          "absolute inset-x-0 top-0 h-0.5 opacity-70",
          accent.line,
        ].join(" ")}
      />

      <div className="p-5 sm:p-7 lg:p-8">
        <SectionHeader
          number={number}
          title={title}
          description={description}
          type={type}
          accent={accent}
        />

        {children}
      </div>
    </section>
  );
}

function SelectField({
  label,
  name,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  error,
  required = false,
  disabled = false,
}) {
  const inputId = `field-${name}`;

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className="block text-sm font-semibold text-slate-800"
      >
        {label}

        {required && (
          <span aria-hidden="true" className="ml-1 text-red-600">
            *
          </span>
        )}
      </label>

      <div className="relative">
        <select
          id={inputId}
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={[
            "min-h-12 w-full appearance-none rounded-xl border bg-white",
            "px-4 py-3 pr-10 text-sm text-slate-900 outline-none",
            "transition duration-200",
            "hover:border-slate-400",
            "focus:border-emerald-500 focus:ring-4 focus:ring-emerald-600/10",
            "disabled:cursor-not-allowed disabled:bg-slate-100",
            error
              ? "border-red-300 bg-red-50/20 focus:border-red-500 focus:ring-red-500/10"
              : "border-slate-300",
          ].join(" ")}
        >
          <option value="">{placeholder}</option>

          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.51a.75.75 0 0 1-1.08 0l-4.25-4.51a.75.75 0 0 1 .02-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </div>

      {error && (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="flex items-start gap-1.5 text-sm leading-5 text-red-700"
        >
          <span aria-hidden="true" className="mt-0.5">
            !
          </span>
          {error}
        </p>
      )}
    </div>
  );
}

function CheckboxGroup({
  label,
  description,
  options,
  values,
  onChange,
  error,
  disabled = false,
}) {
  function toggle(value) {
    if (disabled) {
      return;
    }

    const exists = values.includes(value);

    const nextValues = exists
      ? values.filter((item) => item !== value)
      : [...values, value];

    onChange(nextValues);
  }

  return (
    <fieldset className="space-y-3">
      <div>
        <legend className="text-sm font-bold text-slate-900">{label}</legend>

        {description && (
          <p className="mt-1 text-sm leading-5 text-slate-500">{description}</p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const checked = values.includes(option.value);

          return (
            <label
              key={option.value}
              className={[
                "group/check relative flex cursor-pointer items-center gap-3",
                "rounded-xl border px-4 py-3.5 transition-all duration-200",
                checked
                  ? "border-emerald-400 bg-emerald-50 shadow-sm"
                  : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50",
                disabled ? "cursor-not-allowed opacity-60" : "",
              ].join(" ")}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(option.value)}
                disabled={disabled}
                className="peer sr-only"
              />

              <span
                className={[
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-md",
                  "border transition-all duration-200",
                  checked
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-300 bg-white text-transparent group-hover/check:border-slate-400",
                ].join(" ")}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  className="h-3.5 w-3.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m5 10 3 3 7-7"
                  />
                </svg>
              </span>

              <span
                className={[
                  "text-sm font-medium transition-colors",
                  checked ? "text-emerald-900" : "text-slate-700",
                ].join(" ")}
              >
                {option.label}
              </span>
            </label>
          );
        })}
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-1.5 text-sm leading-5 text-red-700"
        >
          <span aria-hidden="true" className="mt-0.5">
            !
          </span>
          {error}
        </p>
      )}
    </fieldset>
  );
}

function formatDocumentTitle(role) {
  if (role === AUTH_ROLES.BUYER) {
    return "GST Certificate";
  }

  return "Consent to Operate (CTO)";
}

function formatDocumentDescription(role) {
  if (role === AUTH_ROLES.BUYER) {
    return "Upload the current GST certificate for the legal business entity.";
  }

  return "Upload the current Consent to Operate document issued for your facility.";
}

function validateEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validatePhone(value) {
  return /^\+?[0-9][0-9\s()-]{5,18}[0-9]$/.test(value);
}

function validatePincode(value) {
  return /^\d{6}$/.test(value);
}

function validateGstin(value) {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value);
}

export default function RegistrationForm({ role }) {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const isResubmit = searchParams.get("mode") === "resubmit";

  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
  }));

  const [document, setDocument] = useState(null);

  const [errors, setErrors] = useState({});

  const [submitError, setSubmitError] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const roleTitle = useMemo(() => ROLE_TITLES[role] || "Registration", [role]);

  const accent = ROLE_ACCENTS[role] || ROLE_ACCENTS[AUTH_ROLES.RECYCLER];

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: "",
    }));

    setSubmitError("");
  }

  function handleArrayChange(field, values) {
    setForm((current) => ({
      ...current,
      [field]: values,
    }));

    setErrors((current) => ({
      ...current,
      [field]: "",
    }));

    setSubmitError("");
  }

  function handleDocumentChange(nextDocument) {
    setDocument(nextDocument);

    setErrors((current) => ({
      ...current,
      document: "",
    }));

    setSubmitError("");
  }

  function validate() {
    const nextErrors = {};

    if (!form.companyName.trim()) {
      nextErrors.companyName = "Company name is required.";
    }

    if (!form.contactPerson.trim()) {
      nextErrors.contactPerson = "Contact person's name is required.";
    }

    if (!form.phone.trim()) {
      nextErrors.phone = "Phone number is required.";
    } else if (!validatePhone(form.phone.trim())) {
      nextErrors.phone = "Enter a valid phone number.";
    }

    if (!form.email.trim()) {
      nextErrors.email = "Email address is required.";
    } else if (!validateEmail(form.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!form.line1.trim()) {
      nextErrors.line1 = "Address line 1 is required.";
    }

    if (!form.city.trim()) {
      nextErrors.city = "City is required.";
    }

    if (!form.district.trim()) {
      nextErrors.district = "District is required.";
    }

    if (!form.state.trim()) {
      nextErrors.state = "State is required.";
    }

    if (!form.pincode.trim()) {
      nextErrors.pincode = "Pincode is required.";
    } else if (!validatePincode(form.pincode.trim())) {
      nextErrors.pincode = "Enter a valid 6-digit pincode.";
    }

    if (role === AUTH_ROLES.INDUSTRY) {
      if (!form.sector.trim()) {
        nextErrors.sector = "Industry sector is required.";
      }

      if (!form.pollutionCategory) {
        nextErrors.pollutionCategory = "Select a pollution category.";
      }
    }

    if (role === AUTH_ROLES.RECYCLER) {
      if (form.recoveryTechnologies.length === 0) {
        nextErrors.recoveryTechnologies =
          "Select at least one recovery technology.";
      }

      const capacity = Number(form.processingCapacityValue);

      if (!form.processingCapacityValue) {
        nextErrors.processingCapacityValue = "Processing capacity is required.";
      } else if (!Number.isFinite(capacity) || capacity <= 0) {
        nextErrors.processingCapacityValue =
          "Enter a positive processing capacity.";
      }

      if (!form.processingCapacityUnit) {
        nextErrors.processingCapacityUnit = "Select a capacity unit.";
      }
    }

    if (role === AUTH_ROLES.BUYER) {
      if (form.productsWanted.length === 0) {
        nextErrors.productsWanted = "Select at least one product.";
      }

      const gstin = form.gstin.trim().toUpperCase();

      if (!gstin) {
        nextErrors.gstin = "GSTIN is required.";
      } else if (!validateGstin(gstin)) {
        nextErrors.gstin = "Enter a valid GSTIN.";
      }

      if (!form.legalBusinessName.trim()) {
        nextErrors.legalBusinessName = "Legal business name is required.";
      }
    }

    if (!document) {
      nextErrors.document = `Please upload your ${formatDocumentTitle(role)}.`;
    } else if (!document.uploadToken || !document.publicId) {
      nextErrors.document =
        "The document upload is incomplete. Please upload it again.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  }

  function buildPayload() {
    const basePayload = {
      role,

      company: {
        name: form.companyName.trim(),
      },

      contact: {
        personName: form.contactPerson.trim(),
        phone: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
      },

      address: {
        line1: form.line1.trim(),
        line2: form.line2.trim(),
        city: form.city.trim(),
        district: form.district.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        country: "India",
      },

      document: {
        uploadToken: document.uploadToken,
        publicId: document.publicId,
      },
    };

    if (role === AUTH_ROLES.INDUSTRY) {
      return {
        ...basePayload,
        industryProfile: {
          sector: form.sector.trim(),
          pollutionCategory: form.pollutionCategory,
        },
      };
    }

    if (role === AUTH_ROLES.RECYCLER) {
      return {
        ...basePayload,
        recyclerProfile: {
          recoveryTechnologies: form.recoveryTechnologies,

          processingCapacity: {
            value: Number(form.processingCapacityValue),
            unit: form.processingCapacityUnit,
          },
        },
      };
    }

    return {
      ...basePayload,
      buyerProfile: {
        productsWanted: form.productsWanted,

        gst: {
          gstin: form.gstin.trim().toUpperCase(),
          legalBusinessName: form.legalBusinessName.trim(),
        },
      },
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setSubmitError("");

    const valid = validate();

    if (!valid) {
      window.requestAnimationFrame(() => {
        const firstError = document.querySelector('[aria-invalid="true"]');

        firstError?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });

        firstError?.focus();
      });

      return;
    }

    const payload = buildPayload();

    try {
      setIsSubmitting(true);

      if (isResubmit) {
        await resubmitRegistration(payload);
      } else {
        await submitRegistration(payload);
      }

      navigate("/registration/status", {
        replace: true,
      });
    } catch (error) {
      setSubmitError(
        error?.message ||
          "Unable to submit your registration. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleBack() {
    if (isSubmitting) {
      return;
    }

    navigate(isResubmit ? "/register?mode=resubmit" : "/register");
  }

  if (
    ![AUTH_ROLES.INDUSTRY, AUTH_ROLES.RECYCLER, AUTH_ROLES.BUYER].includes(role)
  ) {
    return null;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-4" noValidate>
      {/* FORM HEADER */}

      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div
          className={["absolute inset-x-0 top-0 h-1", accent.line].join(" ")}
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={[
                  "inline-flex items-center rounded-full px-2.5 py-1",
                  "text-xs font-bold ring-1 ring-inset",
                  accent.badge,
                ].join(" ")}
              >
                {isResubmit ? "Resubmission" : "New registration"}
              </span>

              <span className="text-xs font-medium text-slate-400">
                Secure application
              </span>
            </div>

            <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
              {roleTitle}
            </h1>

            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
              Complete the information below to submit your organization for
              ReLeaf review.
            </p>
          </div>

          <div className="hidden shrink-0 sm:block">
            <div
              className={[
                "flex h-14 w-14 items-center justify-center rounded-2xl",
                "text-white shadow-sm",
                accent.icon,
              ].join(" ")}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-7 w-7"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3 4.5 7v5c0 4.5 3.2 7.6 7.5 9 4.3-1.4 7.5-4.5 7.5-9V7L12 3Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m8.5 12 2.2 2.2 4.8-4.8"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* ORGANIZATION */}

      <SectionCard
        number="01"
        title="Organization details"
        description={`Tell us about the organization applying for ${roleTitle.toLowerCase()}.`}
        type="organization"
        accent={accent}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Company name"
            name="companyName"
            value={form.companyName}
            onChange={handleChange}
            required
            error={errors.companyName}
            placeholder="Registered company name"
            disabled={isSubmitting}
            autoComplete="organization"
          />

          {role === AUTH_ROLES.INDUSTRY && (
            <>
              <FormField
                label="Industry sector"
                name="sector"
                value={form.sector}
                onChange={handleChange}
                required
                error={errors.sector}
                placeholder="e.g. Dairy, textile, distillery"
                disabled={isSubmitting}
              />

              <SelectField
                label="Pollution category"
                name="pollutionCategory"
                value={form.pollutionCategory}
                onChange={handleChange}
                required
                error={errors.pollutionCategory}
                disabled={isSubmitting}
                options={POLLUTION_CATEGORIES.map((value) => ({
                  value,
                  label: POLLUTION_CATEGORY_LABELS[value],
                }))}
              />
            </>
          )}
        </div>
      </SectionCard>

      {/* CONTACT */}

      <SectionCard
        number="02"
        title="Primary contact"
        description="These details will be associated with your ReLeaf registration."
        type="contact"
        accent={accent}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Contact person"
            name="contactPerson"
            value={form.contactPerson}
            onChange={handleChange}
            required
            error={errors.contactPerson}
            placeholder="Full name"
            disabled={isSubmitting}
            autoComplete="name"
          />

          <FormField
            label="Phone number"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            required
            error={errors.phone}
            placeholder="+91 98765 43210"
            disabled={isSubmitting}
            autoComplete="tel"
          />

          <div className="sm:col-span-2">
            <FormField
              label="Email address"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              error={errors.email}
              placeholder="name@company.com"
              disabled={isSubmitting}
              autoComplete="email"
            />
          </div>
        </div>
      </SectionCard>

      {/* ADDRESS */}

      <SectionCard
        number="03"
        title="Organization address"
        description="Provide the facility or business address used for registration."
        type="address"
        accent={accent}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField
              label="Address line 1"
              name="line1"
              value={form.line1}
              onChange={handleChange}
              required
              error={errors.line1}
              placeholder="Building, street, area"
              disabled={isSubmitting}
              autoComplete="street-address"
            />
          </div>

          <div className="sm:col-span-2">
            <FormField
              label="Address line 2"
              name="line2"
              value={form.line2}
              onChange={handleChange}
              error={errors.line2}
              placeholder="Landmark, locality, unit number"
              disabled={isSubmitting}
              autoComplete="address-line2"
            />
          </div>

          <FormField
            label="City"
            name="city"
            value={form.city}
            onChange={handleChange}
            required
            error={errors.city}
            placeholder="City"
            disabled={isSubmitting}
            autoComplete="address-level2"
          />

          <FormField
            label="District"
            name="district"
            value={form.district}
            onChange={handleChange}
            required
            error={errors.district}
            placeholder="District"
            disabled={isSubmitting}
          />

          <FormField
            label="State"
            name="state"
            value={form.state}
            onChange={handleChange}
            required
            error={errors.state}
            placeholder="State"
            disabled={isSubmitting}
            autoComplete="address-level1"
          />

          <FormField
            label="Pincode"
            name="pincode"
            type="text"
            value={form.pincode}
            onChange={handleChange}
            required
            error={errors.pincode}
            placeholder="6-digit pincode"
            disabled={isSubmitting}
            autoComplete="postal-code"
            inputMode="numeric"
          />
        </div>
      </SectionCard>

      {/* RECYCLER */}

      {role === AUTH_ROLES.RECYCLER && (
        <SectionCard
          number="04"
          title="Recovery capabilities"
          description="Tell us what recovery technologies and processing capacity your facility supports."
          type="organization"
          accent={accent}
        >
          <div className="space-y-7">
            <CheckboxGroup
              label="Recovery technologies"
              description="Select all technologies currently available at your facility."
              options={RECOVERY_TECHNOLOGIES.map((value) => ({
                value,
                label: RECOVERY_TECHNOLOGY_LABELS[value],
              }))}
              values={form.recoveryTechnologies}
              onChange={(values) =>
                handleArrayChange("recoveryTechnologies", values)
              }
              error={errors.recoveryTechnologies}
              disabled={isSubmitting}
            />

            <div className="border-t border-slate-100 pt-6">
              <div className="mb-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Processing capacity
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the facility's current processing capacity.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  label="Processing capacity"
                  name="processingCapacityValue"
                  type="number"
                  value={form.processingCapacityValue}
                  onChange={handleChange}
                  required
                  error={errors.processingCapacityValue}
                  placeholder="e.g. 25"
                  disabled={isSubmitting}
                  min="0"
                  step="any"
                />

                <SelectField
                  label="Capacity unit"
                  name="processingCapacityUnit"
                  value={form.processingCapacityUnit}
                  onChange={handleChange}
                  required
                  error={errors.processingCapacityUnit}
                  disabled={isSubmitting}
                  options={PROCESSING_CAPACITY_UNITS.map((value) => ({
                    value,
                    label: PROCESSING_CAPACITY_UNIT_LABELS[value],
                  }))}
                />
              </div>
            </div>
          </div>
        </SectionCard>
      )}

      {/* BUYER */}

      {role === AUTH_ROLES.BUYER && (
        <SectionCard
          number="04"
          title="Buyer requirements"
          description="Tell us what you intend to purchase and provide the GST details of the legal business."
          type="organization"
          accent={accent}
        >
          <div className="space-y-7">
            <CheckboxGroup
              label="Products wanted"
              description="Select at least one product."
              options={BUYER_PRODUCTS.map((value) => ({
                value,
                label: BUYER_PRODUCT_LABELS[value],
              }))}
              values={form.productsWanted}
              onChange={(values) => handleArrayChange("productsWanted", values)}
              error={errors.productsWanted}
              disabled={isSubmitting}
            />

            <div className="border-t border-slate-100 pt-6">
              <div className="mb-4">
                <h3 className="text-sm font-bold text-slate-900">
                  GST details
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the legal business details exactly as shown on your GST
                  certificate.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  label="GSTIN"
                  name="gstin"
                  value={form.gstin}
                  onChange={handleChange}
                  required
                  error={errors.gstin}
                  placeholder="22AAAAA0000A1Z5"
                  disabled={isSubmitting}
                  autoComplete="off"
                  maxLength={15}
                />

                <FormField
                  label="Legal business name"
                  name="legalBusinessName"
                  value={form.legalBusinessName}
                  onChange={handleChange}
                  required
                  error={errors.legalBusinessName}
                  placeholder="Name exactly as on GST certificate"
                  disabled={isSubmitting}
                  autoComplete="organization"
                />
              </div>
            </div>
          </div>
        </SectionCard>
      )}

      {/* DOCUMENT */}

      <SectionCard
        number="05"
        title="Required document"
        description="Upload the document required to verify your registration."
        type="document"
        accent={accent}
      >
        <DocumentUpload
          role={role}
          purpose={isResubmit ? "resubmission" : "registration"}
          label={formatDocumentTitle(role)}
          description={formatDocumentDescription(role)}
          value={document}
          onChange={handleDocumentChange}
          error={errors.document}
          disabled={isSubmitting}
        />
      </SectionCard>

      {/* SUBMIT ERROR */}

      {submitError && (
        <div
          role="alert"
          className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm"
        >
          <div className="flex items-start gap-3 border-l-4 border-red-500 bg-red-50/70 px-4 py-4 sm:px-5">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-100 text-sm font-bold text-red-700"
            >
              !
            </span>

            <div>
              <p className="font-bold text-red-900">
                Registration could not be submitted
              </p>

              <p className="mt-1 text-sm leading-5 text-red-700">
                {submitError}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ACTIONS */}

      <div className="sticky bottom-3 z-10">
        <div className="flex flex-col-reverse gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg shadow-slate-900/5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <button
            type="button"
            onClick={handleBack}
            disabled={isSubmitting}
            className={[
              "inline-flex min-h-11 items-center justify-center gap-2",
              "rounded-xl border border-slate-300 bg-white px-5 py-2.5",
              "text-sm font-semibold text-slate-700",
              "transition-all duration-200",
              "hover:border-slate-400 hover:bg-slate-50",
              "focus:outline-none focus-visible:ring-2",
              "focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
              "disabled:cursor-not-allowed disabled:opacity-50",
            ].join(" ")}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-4 w-4"
            >
              <path
                fillRule="evenodd"
                d="M17 10a.75.75 0 0 1-.75.75H5.56l3.22 3.22a.75.75 0 1 1-1.06 1.06l-4.5-4.5a.75.75 0 0 1 0-1.06l4.5-4.5a.75.75 0 1 1 1.06 1.06l-3.22 3.22h10.69A.75.75 0 0 1 17 10Z"
                clipRule="evenodd"
              />
            </svg>
            Back
          </button>

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <p className="hidden text-xs text-slate-400 sm:block">
              Your information is securely submitted for review.
            </p>

            <button
              type="submit"
              disabled={isSubmitting || !document}
              aria-busy={isSubmitting}
              className={[
                "inline-flex min-h-12 flex-1 items-center justify-center gap-2",
                "rounded-xl px-6 py-3 text-sm font-bold text-white shadow-sm",
                "transition-all duration-200",
                "hover:-translate-y-0.5 hover:shadow-md",
                "focus:outline-none focus-visible:ring-2",
                "focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
                "disabled:cursor-not-allowed disabled:opacity-50",
                "disabled:hover:translate-y-0 disabled:hover:shadow-sm",
                accent.icon,
              ].join(" ")}
            >
              {isSubmitting && (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
              )}

              <span>
                {isSubmitting
                  ? isResubmit
                    ? "Resubmitting..."
                    : "Submitting..."
                  : isResubmit
                    ? "Resubmit registration"
                    : "Submit registration"}
              </span>

              {!isSubmitting && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-4 w-4"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 10a.75.75 0 0 1 .75-.75h10.69l-3.22-3.22a.75.75 0 1 1 1.06-1.06l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 1 1-1.06-1.06l3.22-3.22H3.75A.75.75 0 0 1 3 10Z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
