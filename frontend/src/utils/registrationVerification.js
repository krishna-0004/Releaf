// src/utils/registrationVerification.js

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
  return value !== null && typeof value === "object" && !Array.isArray(value);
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
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function normalizeBoolean(value) {
  if (value === true || value === false) {
    return value;
  }

  const normalized = normalizeText(value);

  if (
    normalized === "true" ||
    normalized === "yes" ||
    normalized === "present"
  ) {
    return true;
  }

  if (
    normalized === "false" ||
    normalized === "no" ||
    normalized === "absent"
  ) {
    return false;
  }

  return null;
}

function findFieldValue(source, aliases) {
  if (!source || !isObject(source)) {
    return null;
  }

  const wanted = new Set(aliases.map((alias) => normalizeKey(alias)));

  for (const [key, value] of Object.entries(source)) {
    if (wanted.has(normalizeKey(key))) {
      return value;
    }
  }

  for (const value of Object.values(source)) {
    if (!isObject(value)) {
      continue;
    }

    const nested = findFieldValue(value, aliases);

    if (nested !== null && nested !== undefined) {
      return nested;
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
  const ignoredTokens = new Set([
    "private",
    "limited",
    "ltd",
    "pvt",
    "company",
    "co",
    "inc",
    "the",
    "and",
    "ms",
    "m",
  ]);

  return new Set(
    normalizeText(value)
      .split(" ")
      .filter((token) => token.length > 1 && !ignoredTokens.has(token)),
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

  return union > 0 ? intersection / union : 0;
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

  const normalizedRegistration = registration.replace(/^m s\s+/, "");

  const normalizedDocument = document.replace(/^m s\s+/, "");

  if (normalizedRegistration === normalizedDocument) {
    return {
      status: "passed",
      confidence: 1,
      reason:
        "The registered company name matches the extracted document name.",
    };
  }

  const score = similarityScore(registration, document);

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
  const registration = normalizeState(registrationValue);

  const document = normalizeState(documentValue);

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

function parseDate(value) {
  const text = cleanString(value);

  if (!text) {
    return null;
  }

  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (isoMatch) {
    const [, year, month, day] = isoMatch;

    const date = new Date(
      Date.UTC(Number(year), Number(month) - 1, Number(day)),
    );

    return Number.isNaN(date.getTime()) ? null : date;
  }

  const dmyMatch = text.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);

  if (dmyMatch) {
    const [, day, month, year] = dmyMatch;

    const date = new Date(
      Date.UTC(Number(year), Number(month) - 1, Number(day)),
    );

    return Number.isNaN(date.getTime()) ? null : date;
  }

  const ymdMatch = text.match(/^(\d{4})\/(\d{2})\/(\d{2})$/);

  if (ymdMatch) {
    const [, year, month, day] = ymdMatch;

    const date = new Date(
      Date.UTC(Number(year), Number(month) - 1, Number(day)),
    );

    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

function checkDocumentValidity(validFrom, validUntil) {
  const from = parseDate(validFrom);
  const until = parseDate(validUntil);
  const now = new Date();

  if (!from && !until) {
    return {
      status: "review",
      confidence: 0,
      reason: "No usable validity dates were extracted from the document.",
    };
  }

  if (from && until && from > until) {
    return {
      status: "review",
      confidence: 0.5,
      reason:
        "The extracted validity dates appear inconsistent and should be manually checked.",
    };
  }

  if (until && until < now) {
    return {
      status: "failed",
      confidence: 1,
      reason: "The extracted document validity period has expired.",
    };
  }

  if (from && from > now) {
    return {
      status: "review",
      confidence: 1,
      reason: "The extracted document validity period has not started yet.",
    };
  }

  return {
    status: "passed",
    confidence: 1,
    reason:
      "The extracted document is currently within its stated validity period.",
  };
}

function checkPresence(value, label, successReason) {
  if (cleanString(value)) {
    return {
      status: "passed",
      confidence: 1,
      reason: successReason || `${label} was found in the document.`,
    };
  }

  return {
    status: "review",
    confidence: 0,
    reason: `${label} could not be confidently extracted from the document.`,
  };
}

function checkDocumentType(role, documentType) {
  const expected = role === "buyer" ? "gst_certificate" : "cto";

  const expectedLabel = DOCUMENT_TYPE_LABELS[expected] || expected;

  if (!documentType) {
    return {
      status: "review",
      confidence: 0,
      reason: "The document type could not be confirmed.",
    };
  }

  if (documentType === expected) {
    return {
      status: "passed",
      confidence: 1,
      reason: `The submitted document type is ${expectedLabel}, which is required for this role.`,
    };
  }

  return {
    status: "failed",
    confidence: 1,
    reason: `This role requires ${expectedLabel}, but a different document type was supplied.`,
  };
}

function compareConsentNumber(registrationValue, documentValue) {
  const registration = normalizeCompact(registrationValue);

  const document = normalizeCompact(documentValue);

  if (!document) {
    return {
      status: "review",
      confidence: 0,
      reason:
        "Consent number could not be confidently extracted from the document.",
    };
  }

  if (!registration) {
    return {
      status: "passed",
      confidence: 0.8,
      reason: "A consent number was extracted from the CTO.",
    };
  }

  if (registration === document) {
    return {
      status: "passed",
      confidence: 1,
      reason:
        "The registered consent number matches the consent number extracted from the CTO.",
    };
  }

  return {
    status: "failed",
    confidence: 1,
    reason:
      "The consent number extracted from the CTO does not match the registration data.",
  };
}

function normalizeGst(value) {
  return cleanString(value)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function compareGstNumber(registrationValue, documentValue) {
  const registration = normalizeGst(registrationValue);

  const document = normalizeGst(documentValue);

  if (!document) {
    return {
      status: "review",
      confidence: 0,
      reason:
        "GST number could not be confidently extracted from the document.",
    };
  }

  if (!registration) {
    return {
      status: "review",
      confidence: 0.8,
      reason:
        "A GST number was extracted, but no registered GST number is available for comparison.",
    };
  }

  if (registration === document) {
    return {
      status: "passed",
      confidence: 1,
      reason:
        "The registered GST number matches the GST number extracted from the certificate.",
    };
  }

  return {
    status: "failed",
    confidence: 1,
    reason:
      "The GST number extracted from the document does not match the registration data.",
  };
}

function normalizeCategory(value) {
  return normalizeText(value)
    .replace(/\bcategory\b/g, "")
    .trim();
}

function comparePollutionCategory(registrationValue, documentValue) {
  const registration = normalizeCategory(registrationValue);

  const document = normalizeCategory(documentValue);

  if (!registration || !document) {
    return {
      status: "review",
      confidence: 0,
      reason:
        "The pollution category could not be fully compared because one or both values are missing.",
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
        "The pollution category extracted from the document matches the registered category.",
    };
  }

  return {
    status: "review",
    confidence: 1,
    reason:
      "The extracted pollution category differs from the registered category and should be manually reviewed.",
  };
}

function normalizeTechnology(value) {
  return normalizeText(value)
    .replace(/\bammonia\b/g, "ammonia")
    .trim();
}

const RECYCLER_ACTIVITY_PATTERNS = [
  {
    technology: "ammonia_stripping",
    patterns: [
      "ammonia stripping",
      "air ammonia stripping",
      "thermal ammonia stripping",
      "stripping ammonia",
    ],
  },
  {
    technology: "acid_scrubbing",
    patterns: ["acid scrubbing", "acid scrubber", "scrubbing"],
  },
  {
    technology: "anaerobic_digestion",
    patterns: [
      "anaerobic digestion",
      "anaerobic digester",
      "biogas generation",
      "biogas plant",
    ],
  },
  {
    technology: "composting",
    patterns: ["composting", "compost", "organic waste processing"],
  },
  {
    technology: "recycling",
    patterns: ["recycling", "recycle"],
  },
  {
    technology: "recovery",
    patterns: [
      "recovery",
      "resource recovery",
      "nutrient recovery",
      "material recovery",
    ],
  },
  {
    technology: "treatment",
    patterns: ["treatment", "processing", "reuse", "resource utilization"],
  },
];

function detectRecyclerActivities(value) {
  const text = normalizeTechnology(value);

  if (!text) {
    return [];
  }

  const detected = [];

  for (const item of RECYCLER_ACTIVITY_PATTERNS) {
    const matched = item.patterns.some((pattern) => text.includes(pattern));

    if (matched) {
      detected.push(item.technology);
    }
  }

  return [...new Set(detected)];
}

function checkRecyclerActivity(authorizedActivity, declaredTechnologies = []) {
  const text = normalizeText(authorizedActivity);

  if (!text) {
    return {
      status: "review",
      confidence: 0,
      reason: "Authorized activity could not be extracted from the CTO.",
    };
  }

  const detectedActivities = detectRecyclerActivities(authorizedActivity);

  const normalizedDeclared = Array.isArray(declaredTechnologies)
    ? declaredTechnologies
        .map((item) => normalizeTechnology(String(item).replace(/_/g, " ")))
        .filter(Boolean)
    : [];

  const declaredMatch = normalizedDeclared.some((technology) =>
    text.includes(technology),
  );

  if (declaredMatch || detectedActivities.length > 0) {
    return {
      status: "passed",
      confidence: declaredMatch ? 1 : 0.9,
      reason: declaredMatch
        ? "The CTO activity description contains a recovery technology declared during registration."
        : "The CTO activity description contains recognized recycling, recovery, treatment, or resource-processing activity.",
    };
  }

  const dischargeOnly =
    text.includes("discharge only") ||
    (text.includes("discharge") &&
      !text.includes("treatment") &&
      !text.includes("recovery"));

  if (dischargeOnly) {
    return {
      status: "failed",
      confidence: 0.9,
      reason:
        "The CTO activity description appears to describe discharge rather than recycling, recovery, or treatment activity.",
    };
  }

  return {
    status: "review",
    confidence: 0.5,
    reason:
      "The authorized activity should be manually checked to confirm that recycling, recovery, treatment, or resource-processing is permitted.",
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

function getCommonCtoFields(fields) {
  return {
    documentCompanyName: fieldText(fields, [
      "company_name",
      "companyName",
      "unit_name",
      "unitName",
      "applicant_name",
      "industry_name",
    ]),

    validFrom: fieldText(fields, [
      "valid_from",
      "validFrom",
      "consent_valid_from",
      "consentValidFrom",
      "validity_start",
      "validityStart",
      "issue_date",
    ]),

    validUntil: fieldText(fields, [
      "valid_until",
      "validUntil",
      "consent_valid_until",
      "consentValidUntil",
      "consent_valid_to",
      "consentValidTo",
      "validity_end",
      "validityEnd",
      "expiry_date",
      "expiryDate",
    ]),

    issuingState: fieldText(fields, ["issuing_state", "issuingState", "state"]),

    issuingSpcb: fieldText(fields, [
      "issuing_spcb",
      "issuingSpcb",
      "spcb",
      "pollution_control_board",
    ]),

    consentNumber: fieldText(fields, [
      "consent_number",
      "consentNumber",
      "cto_consent_number",
      "consent_no",
    ]),

    pollutionCategory: fieldText(fields, [
      "pollution_category",
      "pollutionCategory",
      "industry_category",
      "industryCategory",
      "category",
    ]),
  };
}

function createIndustryChecks({ registration, fields, documentType }) {
  const profile = registration.profile || {};

  const cto = profile.cto || {};

  const address = registration.address || {};

  const companyName =
    registration.company?.name ||
    profile.companyName ||
    registration.companyName;

  const {
    documentCompanyName,
    validFrom,
    validUntil,
    issuingState,
    issuingSpcb,
    consentNumber,
    pollutionCategory,
  } = getCommonCtoFields(fields);

  const registeredPollutionCategory =
    profile.pollutionCategory ||
    profile.category ||
    profile.industryCategory ||
    cto.pollutionCategory ||
    cto.category;

  return [
    createCheck({
      id: "document_type",
      label: "Required document type",
      category: "Document",
      result: checkDocumentType(registration.role, documentType),
      registrationValue: "CTO",
      documentValue: DOCUMENT_TYPE_LABELS[documentType] || documentType,
      importance: "critical",
    }),

    createCheck({
      id: "company_name",
      label: "Company / unit name",
      category: "Identity",
      result: compareNames(companyName, documentCompanyName),
      registrationValue: companyName,
      documentValue: documentCompanyName,
      importance: "critical",
    }),

    createCheck({
      id: "validity",
      label: "Document validity",
      category: "Validity",
      result: checkDocumentValidity(validFrom, validUntil),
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
      result: compareStates(address.state, issuingState),
      registrationValue: address.state,
      documentValue: issuingState,
      importance: "critical",
    }),

    createCheck({
      id: "consent_number",
      label: "Consent number",
      category: "Regulatory authority",
      result: compareConsentNumber(
        cto.consentNumber || profile.consentNumber,
        consentNumber,
      ),
      registrationValue: cto.consentNumber || profile.consentNumber || null,
      documentValue: consentNumber,
      importance: "critical",
    }),

    createCheck({
      id: "pollution_category",
      label: "Pollution category",
      category: "Industry classification",
      result: comparePollutionCategory(
        registeredPollutionCategory,
        pollutionCategory,
      ),
      registrationValue: registeredPollutionCategory || null,
      documentValue: pollutionCategory || null,
      importance: "normal",
    }),
  ];
}

function createRecyclerChecks({ registration, fields, documentType }) {
  const profile = registration.profile || {};

  const cto = profile.cto || {};

  const address = registration.address || {};

  const companyName = registration.company?.name;

  const {
    documentCompanyName,
    validFrom,
    validUntil,
    issuingState,
    issuingSpcb,
    consentNumber,
  } = getCommonCtoFields(fields);

  const authorizedActivity = fieldText(fields, [
    "authorized_activity_description",
    "authorizedActivityDescription",
    "activity_description",
    "activityDescription",
    "authorized_activity",
    "authorizedActivity",
    "recovery_activity",
    "recoveryActivity",
  ]);

  const hazardousAuthorization = normalizeBoolean(
    fieldRaw(fields, [
      "hazardous_waste_authorization_present",
      "hazardousWasteAuthorizationPresent",
      "hazardous_waste_authorization",
    ]),
  );

  const recoveryTechnologies = Array.isArray(profile.recoveryTechnologies)
    ? profile.recoveryTechnologies
    : Array.isArray(profile.technologies)
      ? profile.technologies
      : [];

  return [
    createCheck({
      id: "document_type",
      label: "Required document type",
      category: "Document",
      result: checkDocumentType(registration.role, documentType),
      registrationValue: "CTO",
      documentValue: DOCUMENT_TYPE_LABELS[documentType] || documentType,
      importance: "critical",
    }),

    createCheck({
      id: "company_name",
      label: "Company / unit name",
      category: "Identity",
      result: compareNames(companyName, documentCompanyName),
      registrationValue: companyName,
      documentValue: documentCompanyName,
      importance: "critical",
    }),

    createCheck({
      id: "validity",
      label: "Document validity",
      category: "Validity",
      result: checkDocumentValidity(validFrom, validUntil),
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
      result: compareStates(address.state, issuingState),
      registrationValue: address.state,
      documentValue: issuingState,
      importance: "critical",
    }),

    createCheck({
      id: "consent_number",
      label: "Consent number",
      category: "Regulatory authority",
      result: compareConsentNumber(cto.consentNumber, consentNumber),
      registrationValue: cto.consentNumber || null,
      documentValue: consentNumber,
      importance: "normal",
    }),

    createCheck({
      id: "authorized_activity",
      label: "Authorized recovery / recycling activity",
      category: "Recycler eligibility",
      result: checkRecyclerActivity(authorizedActivity, recoveryTechnologies),
      registrationValue:
        recoveryTechnologies.length > 0
          ? recoveryTechnologies.join(", ")
          : "Recycling / recovery / treatment activity",
      documentValue: authorizedActivity,
      importance: "critical",
    }),

    createCheck({
      id: "hazardous_authorization",
      label: "Hazardous Waste Authorization",
      category: "Supporting signal",
      result:
        hazardousAuthorization === true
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
      registrationValue: "Not universally required",
      documentValue:
        hazardousAuthorization === true ? "Present" : "Not detected",
      importance: "normal",
    }),
  ];
}

function createBuyerChecks({ registration, fields, documentType }) {
  const profile = registration.profile || {};

  const address = registration.address || {};

  const companyName =
    registration.company?.name ||
    profile.companyName ||
    registration.companyName;

  const documentCompanyName = fieldText(fields, [
    "company_name",
    "companyName",
    "legal_name",
    "legalName",
    "trade_name",
    "tradeName",
    "business_name",
    "businessName",
  ]);

  const gstNumber = fieldText(fields, [
    "gst_number",
    "gstNumber",
    "gstin",
    "gst_in",
    "gst_registration_number",
  ]);

  const registeredGstNumber =
    profile.gstNumber ||
    profile.gstin ||
    registration.gstNumber ||
    registration.gstin;

  const documentState = fieldText(fields, [
    "state",
    "registered_state",
    "registeredState",
    "business_state",
    "businessState",
  ]);

  return [
    createCheck({
      id: "document_type",
      label: "Required document type",
      category: "Document",
      result: checkDocumentType(registration.role, documentType),
      registrationValue: "GST Certificate",
      documentValue: DOCUMENT_TYPE_LABELS[documentType] || documentType,
      importance: "critical",
    }),

    createCheck({
      id: "company_name",
      label: "Company / business name",
      category: "Identity",
      result: compareNames(companyName, documentCompanyName),
      registrationValue: companyName,
      documentValue: documentCompanyName,
      importance: "critical",
    }),

    createCheck({
      id: "gst_number",
      label: "GST number",
      category: "Tax registration",
      result: compareGstNumber(registeredGstNumber, gstNumber),
      registrationValue: registeredGstNumber || null,
      documentValue: gstNumber || null,
      importance: "critical",
    }),

    createCheck({
      id: "state",
      label: "Registered business state",
      category: "Business information",
      result: compareStates(address.state, documentState),
      registrationValue: address.state || null,
      documentValue: documentState || null,
      importance: "normal",
    }),
  ];
}

export function getVerificationFields(document) {
  return document?.extraction?.fields || {};
}

export function buildRegistrationVerification({ registration }) {
  const document = registration?.document || null;

  const extraction = document?.extraction || null;

  const role = registration?.role || null;

  const documentType = document?.type || extraction?.documentType || null;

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

  if (extraction?.status !== "completed" || !extraction?.fields) {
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

  const fields = extraction.fields || {};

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

  const passed = checks.filter((check) => check.status === "passed").length;

  const review = checks.filter((check) => check.status === "review").length;

  const failed = checks.filter((check) => check.status === "failed").length;

  const notChecked = checks.filter(
    (check) => check.status === "not_checked",
  ).length;

  const total = checks.length;

  const score = total > 0 ? Math.round((passed / total) * 100) : 0;

  const criticalIssues = checks.filter(
    (check) =>
      check.status === "failed" ||
      (check.status === "review" && check.importance === "critical"),
  );

  let status = "passed";

  if (failed > 0) {
    status = "failed";
  } else if (review > 0) {
    status = "review";
  }

  let strength = "insufficient";

  if (status === "passed" && score >= 85) {
    strength = "strong";
  } else if (status !== "failed" && score >= 65) {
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

export function formatVerificationStrength(strength) {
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
