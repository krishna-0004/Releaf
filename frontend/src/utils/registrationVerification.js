// src/utils/registrationVerification.js

/*
 * ============================================================
 * ReLeaf Registration Verification Engine
 * ============================================================
 *
 * IMPORTANT:
 *
 * This is a DECISION-SUPPORT layer.
 *
 * It does NOT mean:
 *   "AI verified this company."
 *
 * It means:
 *   "The available registration data and extracted document
 *    evidence were compared using deterministic checks."
 *
 * The Admin remains the final authority.
 */

const ROLE_LABELS = {
  industry: "Industry",
  recycler: "Recycler",
  buyer: "Buyer",
};

const DOCUMENT_TYPE_LABELS = {
  cto: "Consent to Operate",
  gst_certificate: "GST Certificate",
};

function isObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function cleanString(value) {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return "";
}

function normalizeText(value) {
  return cleanString(value)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCompact(value) {
  return normalizeText(value).replace(/\s+/g, "");
}

function normalizeKey(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/*
 * Recursively search an extraction object.
 *
 * This makes the UI tolerant of:
 *
 * company_name
 * companyName
 * company-name
 *
 * and nested extraction responses.
 */
function findFieldValue(source, aliases) {
  if (!source || !isObject(source)) {
    return null;
  }

  const wanted = new Set(
    aliases.map((alias) => normalizeKey(alias)),
  );

  for (const [key, value] of Object.entries(source)) {
    if (wanted.has(normalizeKey(key))) {
      return value;
    }
  }

  for (const value of Object.values(source)) {
    if (isObject(value)) {
      const nested = findFieldValue(value, aliases);

      if (nested !== null && nested !== undefined) {
        return nested;
      }
    }
  }

  return null;
}

function fieldText(source, aliases) {
  const value = findFieldValue(source, aliases);

  if (isObject(value)) {
    if ("value" in value) {
      return cleanString(value.value);
    }

    if ("text" in value) {
      return cleanString(value.text);
    }
  }

  return cleanString(value);
}

function fieldRaw(source, aliases) {
  return findFieldValue(source, aliases);
}

function tokenSet(value) {
  return new Set(
    normalizeText(value)
      .split(" ")
      .filter(
        (token) =>
          token.length > 2 &&
          ![
            "private",
            "limited",
            "ltd",
            "pvt",
            "company",
            "co",
            "inc",
            "the",
            "and",
          ].includes(token),
      ),
  );
}

function similarityScore(left, right) {
  const a = tokenSet(left);
  const b = tokenSet(right);

  if (!a.size || !b.size) {
    return 0;
  }

  let intersection = 0;

  for (const token of a) {
    if (b.has(token)) {
      intersection += 1;
    }
  }

  const union = new Set([...a, ...b]).size;

  if (!union) {
    return 0;
  }

  return intersection / union;
}

function compareNames(registrationValue, documentValue) {
  const registration = normalizeText(registrationValue);
  const document = normalizeText(documentValue);

  if (!registration || !document) {
    return {
      status: "review",
      confidence: 0,
      reason:
        "A company name could not be compared because one or both values are missing.",
    };
  }

  if (registration === document) {
    return {
      status: "passed",
      confidence: 1,
      reason:
        "The registered company name exactly matches the extracted document name.",
    };
  }

  const score = similarityScore(
    registration,
    document,
  );

  if (score >= 0.7) {
    return {
      status: "passed",
      confidence: score,
      reason:
        "The registered and document company names are sufficiently similar.",
    };
  }

  if (score >= 0.4) {
    return {
      status: "review",
      confidence: score,
      reason:
        "The company names appear related, but the difference should be manually confirmed.",
    };
  }

  return {
    status: "failed",
    confidence: score,
    reason:
      "The company name on the document does not sufficiently match the registered company name.",
  };
}

function normalizeState(value) {
  return normalizeText(value)
    .replace(/\bstate\b/g, "")
    .trim();
}

function compareStates(registrationValue, documentValue) {
  const registration = normalizeState(
    registrationValue,
  );

  const document = normalizeState(
    documentValue,
  );

  if (!registration || !document) {
    return {
      status: "review",
      confidence: 0,
      reason:
        "The registered address state or document issuing state is missing.",
    };
  }

  if (
    registration === document ||
    registration.includes(document) ||
    document.includes(registration)
  ) {
    return {
      status: "passed",
      confidence: 1,
      reason:
        "The document issuing state matches the state declared in the registration.",
    };
  }

  return {
    status: "failed",
    confidence: 1,
    reason:
      "The document issuing state does not match the registered business location.",
  };
}

function normalizeCategory(value) {
  const text = normalizeText(value);

  if (text.includes("red")) {
    return "red";
  }

  if (text.includes("orange")) {
    return "orange";
  }

  if (text.includes("green")) {
    return "green";
  }

  if (text.includes("white")) {
    return "white";
  }

  return text;
}

function comparePollutionCategory(
  registrationValue,
  documentValue,
) {
  const registration = normalizeCategory(
    registrationValue,
  );

  const document = normalizeCategory(
    documentValue,
  );

  if (!registration || !document) {
    return {
      status: "review",
      confidence: 0,
      reason:
        "The pollution category could not be confidently compared.",
    };
  }

  if (registration === document) {
    return {
      status: "passed",
      confidence: 1,
      reason:
        "The pollution category selected during registration matches the category extracted from the CTO.",
    };
  }

  return {
    status: "failed",
    confidence: 1,
    reason:
      "The pollution category on the CTO conflicts with the category submitted during registration.",
  };
}

function parseDate(value) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

function checkDocumentValidity(
  validFrom,
  validUntil,
) {
  const from = parseDate(validFrom);
  const until = parseDate(validUntil);
  const now = new Date();

  if (!from && !until) {
    return {
      status: "review",
      confidence: 0,
      reason:
        "No usable validity dates were extracted from the document.",
    };
  }

  if (until && until < now) {
    return {
      status: "failed",
      confidence: 1,
      reason:
        "The extracted document validity period has expired.",
    };
  }

  if (from && from > now) {
    return {
      status: "review",
      confidence: 1,
      reason:
        "The extracted document validity period has not started yet.",
    };
  }

  return {
    status: "passed",
    confidence: 1,
    reason:
      "The extracted document is currently within its stated validity period.",
  };
}

function checkPresence(
  value,
  label,
  successReason,
) {
  if (cleanString(value)) {
    return {
      status: "passed",
      confidence: 1,
      reason:
        successReason ||
        `${label} was found in the document.`,
    };
  }

  return {
    status: "review",
    confidence: 0,
    reason:
      `${label} could not be confidently extracted from the document.`,
  };
}

function checkDocumentType(
  role,
  documentType,
) {
  const expected =
    role === "buyer"
      ? "gst_certificate"
      : "cto";

  const expectedLabel =
    DOCUMENT_TYPE_LABELS[expected] ||
    expected;

  if (!documentType) {
    return {
      status: "review",
      confidence: 0,
      reason:
        "The document type could not be confirmed.",
    };
  }

  if (documentType === expected) {
    return {
      status: "passed",
      confidence: 1,
      reason:
        `The submitted document type is ${expectedLabel}, which is required for this role.`,
    };
  }

  return {
    status: "failed",
    confidence: 1,
    reason:
      `This role requires ${expectedLabel}, but a different document type was supplied.`,
  };
}

function checkGstin(value) {
  const gstin = normalizeCompact(value);

  if (!gstin) {
    return {
      status: "review",
      confidence: 0,
      reason:
        "GSTIN could not be extracted from the certificate.",
    };
  }

  /*
   * Standard Indian GSTIN structure:
   * 2 digits + 10 PAN chars + 1 entity digit +
   * Z + 1 checksum character.
   *
   * This is only a format check.
   * It is NOT a government GST lookup.
   */
  const valid = /^[0-9]{2}[A-Z0-9]{10}[0-9][Z][A-Z0-9]$/i.test(
    gstin,
  );

  if (!valid) {
    return {
      status: "failed",
      confidence: 1,
      reason:
        "The extracted GSTIN does not match the expected GSTIN format.",
    };
  }

  return {
    status: "passed",
    confidence: 1,
    reason:
      "The extracted GSTIN matches the expected GSTIN format. Government registration status was not independently queried.",
  };
}

function checkActiveRegistration(value) {
  const status = normalizeText(value);

  if (!status) {
    return {
      status: "review",
      confidence: 0,
      reason:
        "GST registration status could not be extracted.",
    };
  }

  if (
    status === "active" ||
    status.includes("active")
  ) {
    return {
      status: "passed",
      confidence: 1,
      reason:
        "The document indicates an active GST registration.",
    };
  }

  if (
    status.includes("cancel") ||
    status.includes("suspend")
  ) {
    return {
      status: "failed",
      confidence: 1,
      reason:
        "The document indicates that the GST registration is not active.",
    };
  }

  return {
    status: "review",
    confidence: 1,
    reason:
      "The extracted GST registration status needs manual confirmation.",
  };
}

function checkRecyclerActivity(value) {
  const text = normalizeText(value);

  if (!text) {
    return {
      status: "review",
      confidence: 0,
      reason:
        "Authorized activity could not be extracted from the CTO.",
    };
  }

  const positiveTerms = [
    "recycl",
    "recover",
    "treatment",
    "processing",
    "reuse",
  ];

  const negativeTerms = [
    "discharge only",
    "discharge",
  ];

  const positive = positiveTerms.some(
    (term) => text.includes(term),
  );

  const onlyDischarge =
    !positive &&
    negativeTerms.some((term) =>
      text.includes(term),
    );

  if (positive) {
    return {
      status: "passed",
      confidence: 0.9,
      reason:
        "The CTO activity description contains recycling, recovery, treatment, processing, or reuse language.",
    };
  }

  if (onlyDischarge) {
    return {
      status: "failed",
      confidence: 0.9,
      reason:
        "The CTO activity description appears to describe discharge rather than recycling/recovery/treatment activity.",
    };
  }

  return {
    status: "review",
    confidence: 0.5,
    reason:
      "The authorized activity should be manually checked to confirm that recycling/recovery/treatment is permitted.",
  };
}

function createCheck({
  id,
  label,
  category,
  result,
  registrationValue = null,
  documentValue = null,
  importance = "normal",
}) {
  return {
    id,
    label,
    category,
    status: result.status,
    confidence: result.confidence,
    reason: result.reason,
    registrationValue,
    documentValue,
    importance,
  };
}

function createIndustryChecks({
  registration,
  fields,
  documentType,
}) {
  const profile = registration.profile || {};
  const cto = profile.cto || {};
  const address = registration.address || {};

  const companyName = registration.company?.name;

  const documentCompanyName = fieldText(
    fields,
    [
      "company_name",
      "unit_name",
      "unitName",
      "applicant_name",
      "industry_name",
    ],
  );

  const validFrom = fieldText(
    fields,
    [
      "valid_from",
      "validFrom",
      "consent_valid_from",
      "validity_start",
    ],
  );

  const validUntil = fieldText(
    fields,
    [
      "valid_until",
      "validUntil",
      "consent_valid_until",
      "validity_end",
      "expiry_date",
    ],
  );

  const issuingState = fieldText(
    fields,
    [
      "issuing_state",
      "issuingState",
      "state",
    ],
  );

  const issuingSpcb = fieldText(
    fields,
    [
      "issuing_spcb",
      "issuingSpcb",
      "spcb",
      "pollution_control_board",
    ],
  );

  const pollutionCategory = fieldText(
    fields,
    [
      "pollution_category",
      "pollutionCategory",
      "category",
    ],
  );

  const consentNumber = fieldText(
    fields,
    [
      "consent_number",
      "consentNumber",
      "cto_consent_number",
      "consent_no",
    ],
  );

  return [
    createCheck({
      id: "document_type",
      label: "Required document type",
      category: "Document",
      result: checkDocumentType(
        registration.role,
        documentType,
      ),
      registrationValue: "CTO",
      documentValue:
        DOCUMENT_TYPE_LABELS[documentType] ||
        documentType,
      importance: "critical",
    }),

    createCheck({
      id: "company_name",
      label: "Company / unit name",
      category: "Identity",
      result: compareNames(
        companyName,
        documentCompanyName,
      ),
      registrationValue: companyName,
      documentValue: documentCompanyName,
      importance: "critical",
    }),

    createCheck({
      id: "validity",
      label: "Document validity",
      category: "Validity",
      result: checkDocumentValidity(
        validFrom,
        validUntil,
      ),
      registrationValue: null,
      documentValue:
        validFrom || validUntil
          ? `${validFrom || "—"} → ${validUntil || "—"}`
          : null,
      importance: "critical",
    }),

    createCheck({
      id: "issuing_spcb",
      label: "Issuing SPCB",
      category: "Regulatory authority",
      result: checkPresence(
        issuingSpcb,
        "Issuing SPCB",
        "The issuing State Pollution Control Board was identified in the CTO.",
      ),
      registrationValue: null,
      documentValue: issuingSpcb,
      importance: "normal",
    }),

    createCheck({
      id: "issuing_state",
      label: "Issuing state",
      category: "Regulatory authority",
      result: compareStates(
        address.state,
        issuingState,
      ),
      registrationValue: address.state,
      documentValue: issuingState,
      importance: "critical",
    }),

    createCheck({
      id: "pollution_category",
      label: "Pollution category",
      category: "Pollution classification",
      result: comparePollutionCategory(
        profile.pollutionCategory,
        pollutionCategory,
      ),
      registrationValue:
        profile.pollutionCategory,
      documentValue: pollutionCategory,
      importance: "critical",
    }),

    createCheck({
      id: "consent_number",
      label: "Consent number",
      category: "Regulatory authority",
      result: checkPresence(
        consentNumber,
        "Consent number",
        "A consent number was extracted from the CTO and can be used for future cross-checking.",
      ),
      registrationValue:
        cto.consentNumber || null,
      documentValue: consentNumber,
      importance: "normal",
    }),
  ];
}

function createRecyclerChecks({
  registration,
  fields,
  documentType,
}) {
  const profile = registration.profile || {};
  const cto = profile.cto || {};
  const address = registration.address || {};

  const companyName = registration.company?.name;

  const documentCompanyName = fieldText(
    fields,
    [
      "company_name",
      "unit_name",
      "unitName",
      "applicant_name",
    ],
  );

  const validFrom = fieldText(
    fields,
    [
      "valid_from",
      "validFrom",
    ],
  );

  const validUntil = fieldText(
    fields,
    [
      "valid_until",
      "validUntil",
      "expiry_date",
    ],
  );

  const issuingState = fieldText(
    fields,
    [
      "issuing_state",
      "issuingState",
      "state",
    ],
  );

  const issuingSpcb = fieldText(
    fields,
    [
      "issuing_spcb",
      "issuingSpcb",
      "spcb",
    ],
  );

  const consentNumber = fieldText(
    fields,
    [
      "consent_number",
      "consentNumber",
      "cto_consent_number",
      "consent_no",
    ],
  );

  const authorizedActivity = fieldText(
    fields,
    [
      "authorized_activity_description",
      "authorizedActivityDescription",
      "activity_description",
      "authorized_activity",
    ],
  );

  const hazardousAuthorization = fieldRaw(
    fields,
    [
      "hazardous_waste_authorization_present",
      "hazardousWasteAuthorizationPresent",
      "hazardous_waste_authorization",
    ],
  );

  return [
    createCheck({
      id: "document_type",
      label: "Required document type",
      category: "Document",
      result: checkDocumentType(
        registration.role,
        documentType,
      ),
      registrationValue: "CTO",
      documentValue:
        DOCUMENT_TYPE_LABELS[documentType] ||
        documentType,
      importance: "critical",
    }),

    createCheck({
      id: "company_name",
      label: "Company / unit name",
      category: "Identity",
      result: compareNames(
        companyName,
        documentCompanyName,
      ),
      registrationValue: companyName,
      documentValue: documentCompanyName,
      importance: "critical",
    }),

    createCheck({
      id: "validity",
      label: "Document validity",
      category: "Validity",
      result: checkDocumentValidity(
        validFrom,
        validUntil,
      ),
      registrationValue: null,
      documentValue:
        validFrom || validUntil
          ? `${validFrom || "—"} → ${validUntil || "—"}`
          : null,
      importance: "critical",
    }),

    createCheck({
      id: "issuing_spcb",
      label: "Issuing SPCB",
      category: "Regulatory authority",
      result: checkPresence(
        issuingSpcb,
        "Issuing SPCB",
      ),
      registrationValue: null,
      documentValue: issuingSpcb,
    }),

    createCheck({
      id: "issuing_state",
      label: "Issuing state",
      category: "Regulatory authority",
      result: compareStates(
        address.state,
        issuingState,
      ),
      registrationValue: address.state,
      documentValue: issuingState,
      importance: "critical",
    }),

    createCheck({
      id: "consent_number",
      label: "Consent number",
      category: "Regulatory authority",
      result: checkPresence(
        consentNumber,
        "Consent number",
      ),
      registrationValue:
        cto.consentNumber || null,
      documentValue: consentNumber,
    }),

    createCheck({
      id: "authorized_activity",
      label: "Authorized recovery / recycling activity",
      category: "Recycler eligibility",
      result: checkRecyclerActivity(
        authorizedActivity,
      ),
      registrationValue:
        "Recycling / recovery / treatment activity",
      documentValue: authorizedActivity,
      importance: "critical",
    }),

    createCheck({
      id: "hazardous_authorization",
      label: "Hazardous Waste Authorization",
      category: "Supporting signal",
      result: hazardousAuthorization === true
        ? {
            status: "passed",
            confidence: 1,
            reason:
              "A Hazardous Waste Authorization section was detected. This is a supporting signal and is not required for recycler approval.",
          }
        : {
            status: "review",
            confidence: 0,
            reason:
              "No Hazardous Waste Authorization section was detected. This is not a failure because the authorization is not required for every waste stream.",
          },
      registrationValue:
        "Not universally required",
      documentValue:
        hazardousAuthorization === true
          ? "Present"
          : "Not detected",
      importance: "normal",
    }),
  ];
}

function createBuyerChecks({
  registration,
  fields,
  documentType,
}) {
  const profile = registration.profile || {};
  const gst = profile.gst || {};

  const legalName = fieldText(
    fields,
    [
      "legal_business_name",
      "legalBusinessName",
      "legal_name",
      "company_name",
      "trade_name",
    ],
  );

  const gstin = fieldText(
    fields,
    [
      "gstin",
      "gst_number",
      "gstNumber",
      "gst_no",
    ],
  );

  const registrationStatus = fieldText(
    fields,
    [
      "registration_status",
      "registrationStatus",
      "gst_status",
      "status",
    ],
  );

  return [
    createCheck({
      id: "document_type",
      label: "Required document type",
      category: "Document",
      result: checkDocumentType(
        registration.role,
        documentType,
      ),
      registrationValue: "GST Certificate",
      documentValue:
        DOCUMENT_TYPE_LABELS[documentType] ||
        documentType,
      importance: "critical",
    }),

    createCheck({
      id: "gstin",
      label: "GSTIN format",
      category: "GST identity",
      result: checkGstin(gstin),
      registrationValue: gst.gstin || null,
      documentValue: gstin,
      importance: "critical",
    }),

    createCheck({
      id: "legal_business_name",
      label: "Legal business name",
      category: "GST identity",
      result: compareNames(
        gst.legalBusinessName ||
          registration.company?.legalName ||
          registration.company?.name,
        legalName,
      ),
      registrationValue:
        gst.legalBusinessName ||
        registration.company?.legalName ||
        registration.company?.name ||
        null,
      documentValue: legalName,
      importance: "critical",
    }),

    createCheck({
      id: "registration_status",
      label: "GST registration status",
      category: "GST status",
      result: checkActiveRegistration(
        registrationStatus,
      ),
      registrationValue: "Active",
      documentValue: registrationStatus,
      importance: "critical",
    }),
  ];
}

export function getVerificationFields(
  document,
) {
  return (
    document?.extraction?.fields ||
    {}
  );
}

export function buildRegistrationVerification({
  registration,
}) {
  const document =
    registration?.document || null;

  const extraction =
    document?.extraction || null;

  const role =
    registration?.role || null;

  const documentType =
    document?.type ||
    extraction?.documentType ||
    null;

  if (!registration || !document) {
    return {
      status: "not_checked",
      strength: "insufficient",
      score: 0,
      summary: {
        total: 0,
        passed: 0,
        review: 0,
        failed: 0,
        notChecked: 1,
      },
      checks: [],
      criticalIssues: [],
      recommendation:
        "The registration document is unavailable. Manual review is required.",
    };
  }

  if (
    extraction?.status !== "completed" ||
    !extraction?.fields
  ) {
    return {
      status: "not_checked",
      strength: "insufficient",
      score: 0,
      summary: {
        total: 0,
        passed: 0,
        review: 1,
        failed: 0,
        notChecked: 0,
      },
      checks: [],
      criticalIssues: [],
      recommendation:
        "AI extraction has not completed successfully. Open the document and review it manually or run extraction again.",
    };
  }

  const fields =
    extraction.fields || {};

  let checks = [];

  if (role === "industry") {
    checks = createIndustryChecks({
      registration,
      fields,
      documentType,
    });
  } else if (role === "recycler") {
    checks = createRecyclerChecks({
      registration,
      fields,
      documentType,
    });
  } else if (role === "buyer") {
    checks = createBuyerChecks({
      registration,
      fields,
      documentType,
    });
  }

  const passed = checks.filter(
    (check) => check.status === "passed",
  ).length;

  const review = checks.filter(
    (check) => check.status === "review",
  ).length;

  const failed = checks.filter(
    (check) => check.status === "failed",
  ).length;

  const notChecked = checks.filter(
    (check) => check.status === "not_checked",
  ).length;

  const total = checks.length;

  const score =
    total > 0
      ? Math.round(
          (passed / total) * 100,
        )
      : 0;

  const criticalIssues = checks.filter(
    (check) =>
      check.status === "failed" ||
      (
        check.status === "review" &&
        check.importance === "critical"
      ),
  );

  let status = "passed";

  if (failed > 0) {
    status = "failed";
  } else if (review > 0) {
    status = "review";
  }

  let strength = "insufficient";

  if (
    status === "passed" &&
    score >= 85
  ) {
    strength = "strong";
  } else if (
    status !== "failed" &&
    score >= 65
  ) {
    strength = "moderate";
  } else if (score > 0) {
    strength = "limited";
  }

  let recommendation;

  if (failed > 0) {
    recommendation =
      "Do not rely on the automated checks alone. Review the highlighted mismatches against the original document before making a final decision.";
  } else if (review > 0) {
    recommendation =
      "Manual review is recommended. The available evidence is incomplete or ambiguous on one or more important checks.";
  } else {
    recommendation =
      "The available registration data and extracted document evidence are consistent across the configured checks. The Admin should still inspect the original document before approval.";
  }

  return {
    status,
    strength,
    score,
    summary: {
      total,
      passed,
      review,
      failed,
      notChecked,
    },
    checks,
    criticalIssues,
    recommendation,
  };
}

export function formatVerificationStrength(
  strength,
) {
  const labels = {
    strong: "Strong",
    moderate: "Moderate",
    limited: "Limited",
    insufficient: "Insufficient",
  };

  return labels[strength] || "Insufficient";
}

export function getRoleLabel(role) {
  return ROLE_LABELS[role] || role || "—";
}