// src/components/auth/RegistrationForm.jsx

import { useMemo, useState } from "react";
import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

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

function SectionHeader({ title, description }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-semibold text-slate-900">
        {title}
      </h2>

      {description && (
        <p className="mt-1 text-sm leading-6 text-slate-600">
          {description}
        </p>
      )}
    </div>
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
          <span
            aria-hidden="true"
            className="ml-1 text-red-600"
          >
            *
          </span>
        )}
      </label>

      <select
        id={inputId}
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${inputId}-error` : undefined
        }
        className={[
          "min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5",
          "text-sm text-slate-900 outline-none transition",
          "focus:border-emerald-500 focus:ring-2 focus:ring-emerald-600/20",
          "disabled:cursor-not-allowed disabled:bg-slate-100",
          error
            ? "border-red-300"
            : "border-slate-300",
        ].join(" ")}
      >
        <option value="">
          {placeholder}
        </option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>

      {error && (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="text-sm text-red-700"
        >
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
      ? values.filter(
          (item) => item !== value,
        )
      : [...values, value];

    onChange(nextValues);
  }

  return (
    <fieldset className="space-y-3">
      <div>
        <legend className="text-sm font-semibold text-slate-800">
          {label}
        </legend>

        {description && (
          <p className="mt-1 text-sm leading-5 text-slate-500">
            {description}
          </p>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const checked =
            values.includes(option.value);

          return (
            <label
              key={option.value}
              className={[
                "flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition",
                checked
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-slate-200 bg-white hover:border-slate-300",
                disabled
                  ? "cursor-not-allowed opacity-60"
                  : "",
              ].join(" ")}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() =>
                  toggle(option.value)
                }
                disabled={disabled}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />

              <span className="text-sm font-medium text-slate-800">
                {option.label}
              </span>
            </label>
          );
        })}
      </div>

      {error && (
        <p
          role="alert"
          className="text-sm text-red-700"
        >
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
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    value,
  );
}

function validatePhone(value) {
  return /^\+?[0-9][0-9\s()-]{5,18}[0-9]$/.test(
    value,
  );
}

function validatePincode(value) {
  return /^\d{6}$/.test(value);
}

function validateGstin(value) {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(
    value,
  );
}

export default function RegistrationForm({
  role,
}) {
  const navigate = useNavigate();

  const [searchParams] =
    useSearchParams();

  const isResubmit =
    searchParams.get("mode") ===
    "resubmit";

  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
  }));

  const [document, setDocument] =
    useState(null);

  const [errors, setErrors] =
    useState({});

  const [submitError, setSubmitError] =
    useState("");

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const roleTitle = useMemo(
    () =>
      ROLE_TITLES[role] ||
      "Registration",
    [role],
  );

  function handleChange(event) {
    const {
      name,
      value,
    } = event.target;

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

  function handleArrayChange(
    field,
    values,
  ) {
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

  function handleDocumentChange(
    nextDocument,
  ) {
    setDocument(nextDocument);

    setErrors((current) => ({
      ...current,
      document: "",
    }));

    setSubmitError("");
  }

  function validate() {
    const nextErrors = {};

    /*
     * ----------------------------------------------------------
     * ORGANIZATION
     * ----------------------------------------------------------
     */

    if (!form.companyName.trim()) {
      nextErrors.companyName =
        "Company name is required.";
    }

    /*
     * ----------------------------------------------------------
     * CONTACT
     * ----------------------------------------------------------
     */

    if (!form.contactPerson.trim()) {
      nextErrors.contactPerson =
        "Contact person's name is required.";
    }

    if (!form.phone.trim()) {
      nextErrors.phone =
        "Phone number is required.";
    } else if (
      !validatePhone(form.phone.trim())
    ) {
      nextErrors.phone =
        "Enter a valid phone number.";
    }

    if (!form.email.trim()) {
      nextErrors.email =
        "Email address is required.";
    } else if (
      !validateEmail(
        form.email.trim(),
      )
    ) {
      nextErrors.email =
        "Enter a valid email address.";
    }

    /*
     * ----------------------------------------------------------
     * ADDRESS
     * ----------------------------------------------------------
     */

    if (!form.line1.trim()) {
      nextErrors.line1 =
        "Address line 1 is required.";
    }

    if (!form.city.trim()) {
      nextErrors.city =
        "City is required.";
    }

    if (!form.district.trim()) {
      nextErrors.district =
        "District is required.";
    }

    if (!form.state.trim()) {
      nextErrors.state =
        "State is required.";
    }

    if (!form.pincode.trim()) {
      nextErrors.pincode =
        "Pincode is required.";
    } else if (
      !validatePincode(
        form.pincode.trim(),
      )
    ) {
      nextErrors.pincode =
        "Enter a valid 6-digit pincode.";
    }

    /*
     * ----------------------------------------------------------
     * INDUSTRY
     * ----------------------------------------------------------
     */

    if (role === AUTH_ROLES.INDUSTRY) {
      if (!form.sector.trim()) {
        nextErrors.sector =
          "Industry sector is required.";
      }

      if (!form.pollutionCategory) {
        nextErrors.pollutionCategory =
          "Select a pollution category.";
      }
    }

    /*
     * ----------------------------------------------------------
     * RECYCLER
     * ----------------------------------------------------------
     */

    if (role === AUTH_ROLES.RECYCLER) {
      if (
        form.recoveryTechnologies.length ===
        0
      ) {
        nextErrors.recoveryTechnologies =
          "Select at least one recovery technology.";
      }

      const capacity = Number(
        form.processingCapacityValue,
      );

      if (
        !form.processingCapacityValue
      ) {
        nextErrors.processingCapacityValue =
          "Processing capacity is required.";
      } else if (
        !Number.isFinite(capacity) ||
        capacity <= 0
      ) {
        nextErrors.processingCapacityValue =
          "Enter a positive processing capacity.";
      }

      if (
        !form.processingCapacityUnit
      ) {
        nextErrors.processingCapacityUnit =
          "Select a capacity unit.";
      }
    }

    /*
     * ----------------------------------------------------------
     * BUYER
     * ----------------------------------------------------------
     */

    if (role === AUTH_ROLES.BUYER) {
      if (
        form.productsWanted.length ===
        0
      ) {
        nextErrors.productsWanted =
          "Select at least one product.";
      }

      const gstin =
        form.gstin
          .trim()
          .toUpperCase();

      if (!gstin) {
        nextErrors.gstin =
          "GSTIN is required.";
      } else if (
        !validateGstin(gstin)
      ) {
        nextErrors.gstin =
          "Enter a valid GSTIN.";
      }

      if (
        !form.legalBusinessName.trim()
      ) {
        nextErrors.legalBusinessName =
          "Legal business name is required.";
      }
    }

    /*
     * ----------------------------------------------------------
     * DOCUMENT
     * ----------------------------------------------------------
     */

    if (!document) {
      nextErrors.document =
        `Please upload your ${formatDocumentTitle(
          role,
        )}.`;
    } else if (
      !document.uploadToken ||
      !document.publicId
    ) {
      nextErrors.document =
        "The document upload is incomplete. Please upload it again.";
    }

    setErrors(nextErrors);

    return (
      Object.keys(nextErrors).length ===
      0
    );
  }

  function buildPayload() {
    const basePayload = {
      role,

      company: {
        name: form.companyName.trim(),
      },

      contact: {
        personName:
          form.contactPerson.trim(),

        phone: form.phone.trim(),

        email:
          form.email
            .trim()
            .toLowerCase(),
      },

      address: {
        line1: form.line1.trim(),

        line2: form.line2.trim(),

        city: form.city.trim(),

        district:
          form.district.trim(),

        state: form.state.trim(),

        pincode:
          form.pincode.trim(),

        country: "India",
      },

      document: {
        uploadToken:
          document.uploadToken,

        publicId:
          document.publicId,
      },
    };

    if (role === AUTH_ROLES.INDUSTRY) {
      return {
        ...basePayload,

        industryProfile: {
          sector: form.sector.trim(),

          pollutionCategory:
            form.pollutionCategory,
        },
      };
    }

    if (role === AUTH_ROLES.RECYCLER) {
      return {
        ...basePayload,

        recyclerProfile: {
          recoveryTechnologies:
            form.recoveryTechnologies,

          processingCapacity: {
            value: Number(
              form.processingCapacityValue,
            ),

            unit:
              form.processingCapacityUnit,
          },
        },
      };
    }

    return {
      ...basePayload,

      buyerProfile: {
        productsWanted:
          form.productsWanted,

        gst: {
          gstin: form.gstin
            .trim()
            .toUpperCase(),

          legalBusinessName:
            form.legalBusinessName.trim(),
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
        const firstError =
          document.querySelector(
            '[aria-invalid="true"]',
          );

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
        await resubmitRegistration(
          payload,
        );
      } else {
        await submitRegistration(
          payload,
        );
      }

      navigate(
        "/registration/status",
        {
          replace: true,
        },
      );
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

    navigate(
      isResubmit
        ? "/register?mode=resubmit"
        : "/register",
    );
  }

  if (
    ![
      AUTH_ROLES.INDUSTRY,
      AUTH_ROLES.RECYCLER,
      AUTH_ROLES.BUYER,
    ].includes(role)
  ) {
    return null;
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-9"
      noValidate
    >
      {/* -------------------------------------------------------
          ORGANIZATION
      ------------------------------------------------------- */}

      <section>
        <SectionHeader
          title="Organization details"
          description={`Tell us about the organization applying for ${roleTitle.toLowerCase()}.`}
        />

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
                value={
                  form.pollutionCategory
                }
                onChange={handleChange}
                required
                error={
                  errors.pollutionCategory
                }
                disabled={isSubmitting}
                options={POLLUTION_CATEGORIES.map(
                  (value) => ({
                    value,
                    label:
                      POLLUTION_CATEGORY_LABELS[
                        value
                      ],
                  }),
                )}
              />
            </>
          )}
        </div>
      </section>

      {/* -------------------------------------------------------
          CONTACT
      ------------------------------------------------------- */}

      <section className="border-t border-slate-200 pt-8">
        <SectionHeader
          title="Primary contact"
          description="These details will be associated with your ReLeaf registration."
        />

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
      </section>

      {/* -------------------------------------------------------
          ADDRESS
      ------------------------------------------------------- */}

      <section className="border-t border-slate-200 pt-8">
        <SectionHeader
          title="Organization address"
          description="Provide the facility or business address used for registration."
        />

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
      </section>

      {/* -------------------------------------------------------
          RECYCLER PROFILE
      ------------------------------------------------------- */}

      {role === AUTH_ROLES.RECYCLER && (
        <section className="border-t border-slate-200 pt-8">
          <SectionHeader
            title="Recovery capabilities"
            description="Tell us what recovery technologies and processing capacity your facility supports."
          />

          <div className="space-y-7">
            <CheckboxGroup
              label="Recovery technologies"
              description="Select all technologies currently available at your facility."
              options={RECOVERY_TECHNOLOGIES.map(
                (value) => ({
                  value,
                  label:
                    RECOVERY_TECHNOLOGY_LABELS[
                      value
                    ],
                }),
              )}
              values={
                form.recoveryTechnologies
              }
              onChange={(values) =>
                handleArrayChange(
                  "recoveryTechnologies",
                  values,
                )
              }
              error={
                errors.recoveryTechnologies
              }
              disabled={isSubmitting}
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                label="Processing capacity"
                name="processingCapacityValue"
                type="number"
                value={
                  form.processingCapacityValue
                }
                onChange={handleChange}
                required
                error={
                  errors.processingCapacityValue
                }
                placeholder="e.g. 25"
                disabled={isSubmitting}
              />

              <SelectField
                label="Capacity unit"
                name="processingCapacityUnit"
                value={
                  form.processingCapacityUnit
                }
                onChange={handleChange}
                required
                error={
                  errors.processingCapacityUnit
                }
                disabled={isSubmitting}
                options={PROCESSING_CAPACITY_UNITS.map(
                  (value) => ({
                    value,
                    label:
                      PROCESSING_CAPACITY_UNIT_LABELS[
                        value
                      ],
                  }),
                )}
              />
            </div>
          </div>
        </section>
      )}

      {/* -------------------------------------------------------
          BUYER PROFILE
      ------------------------------------------------------- */}

      {role === AUTH_ROLES.BUYER && (
        <section className="border-t border-slate-200 pt-8">
          <SectionHeader
            title="Buyer requirements"
            description="Tell us what you intend to purchase and provide the GST details of the legal business."
          />

          <div className="space-y-7">
            <CheckboxGroup
              label="Products wanted"
              description="Select at least one product."
              options={BUYER_PRODUCTS.map(
                (value) => ({
                  value,
                  label:
                    BUYER_PRODUCT_LABELS[
                      value
                    ],
                }),
              )}
              values={
                form.productsWanted
              }
              onChange={(values) =>
                handleArrayChange(
                  "productsWanted",
                  values,
                )
              }
              error={
                errors.productsWanted
              }
              disabled={isSubmitting}
            />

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
                value={
                  form.legalBusinessName
                }
                onChange={handleChange}
                required
                error={
                  errors.legalBusinessName
                }
                placeholder="Name exactly as on GST certificate"
                disabled={isSubmitting}
                autoComplete="organization"
              />
            </div>
          </div>
        </section>
      )}

      {/* -------------------------------------------------------
          DOCUMENT
      ------------------------------------------------------- */}

      <section className="border-t border-slate-200 pt-8">
        <DocumentUpload
          role={role}
          purpose={
            isResubmit
              ? "resubmission"
              : "registration"
          }
          label={formatDocumentTitle(role)}
          description={formatDocumentDescription(
            role,
          )}
          value={document}
          onChange={handleDocumentChange}
          error={errors.document}
          disabled={isSubmitting}
        />
      </section>

      {/* -------------------------------------------------------
          SUBMIT ERROR
      ------------------------------------------------------- */}

      {submitError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm leading-6 text-red-800"
        >
          <p className="font-semibold">
            Registration could not be submitted
          </p>

          <p className="mt-1">
            {submitError}
          </p>
        </div>
      )}

      {/* -------------------------------------------------------
          ACTIONS
      ------------------------------------------------------- */}

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={handleBack}
          disabled={isSubmitting}
          className="min-h-11 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Back
        </button>

        <button
          type="submit"
          disabled={
            isSubmitting || !document
          }
          aria-busy={isSubmitting}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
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
        </button>
      </div>
    </form>
  );
}