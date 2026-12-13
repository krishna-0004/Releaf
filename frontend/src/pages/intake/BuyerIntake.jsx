// frontend/src/pages/intake/BuyerIntake.jsx

import { useEffect, useMemo, useState } from "react";

import {
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Eye,
  FileBarChart2,
  History,
  LoaderCircle,
  LocateFixed,
  MapPin,
  PackageCheck,
  Save,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";

import WorkspaceLayout from "../../components/dashboard/WorkspaceLayout.jsx";
import { PageHeader } from "../../components/dashboard/DashboardPrimitives.jsx";

import {
  createBuyerDemand,
  getBuyerDemand,
  getBuyerDemands,
} from "../../services/intake.service.js";

const INITIAL_FORM = {
  productType: "ammonium_sulphate",
  requirementType: "one_time",
  requiredQuantityTonnes: "",
  requirementPeriodDays: "",
  minimumPurityPercent: "",
  targetPriceMinPerTonne: "",
  targetPriceMaxPerTonne: "",
  line1: "",
  line2: "",
  city: "",
  district: "",
  state: "",
  pincode: "",
  country: "India",
  longitude: "",
  latitude: "",
};

/* ==========================================================================
   Response helpers
   ========================================================================== */

function unwrapResponse(result) {
  return result?.data || result;
}

/**
 * Extract the actual listing object from a buyer-demand response.
 *
 * Supported response shapes:
 *
 * 1. {
 *      listingId,
 *      status,
 *      demand: {...}
 *    }
 *
 * 2. {
 *      item: {
 *        listingId,
 *        status,
 *        demand: {...}
 *      }
 *    }
 *
 * 3. {
 *      listing: {
 *        listingId,
 *        status,
 *        demand: {...}
 *      }
 *    }
 *
 * 4. Direct demand object
 */
function extractBuyerDemandDetail(result) {
  const data = unwrapResponse(result);

  if (!data || typeof data !== "object") {
    return null;
  }

  if (data.item && typeof data.item === "object") {
    return data.item;
  }

  if (data.listing && typeof data.listing === "object") {
    return data.listing;
  }

  if (data.demand && typeof data.demand === "object") {
    /*
     * If the API returns:
     *
     * {
     *   listingId: "...",
     *   status: "active",
     *   demand: {...}
     * }
     *
     * this branch is NOT used because the object itself is
     * already the listing.
     */
    return data;
  }

  if (data.buyerDemand && typeof data.buyerDemand === "object") {
    /*
     * If buyerDemand itself contains listing metadata, preserve it.
     */
    if (
      data.buyerDemand.listingId ||
      data.buyerDemand._id ||
      data.buyerDemand.id ||
      data.buyerDemand.demand
    ) {
      return data.buyerDemand;
    }

    return data.buyerDemand;
  }

  if (data.requirement && typeof data.requirement === "object") {
    return data.requirement;
  }

  return data;
}

/**
 * Return the demand payload regardless of whether the supplied object
 * is a complete marketplace listing or the demand object itself.
 */
function getDemandFromListing(listing) {
  if (!listing || typeof listing !== "object") {
    return {};
  }

  return (
    listing.demand || listing.buyerDemand || listing.requirement || listing
  );
}

/* ==========================================================================
   Buyer-demand normalization
   ========================================================================== */

function normalizeDemandItem(item) {
  if (!item || typeof item !== "object") {
    return {};
  }

  const listing = item;
  const demand = getDemandFromListing(listing);

  const rawDeliveryLocation = demand.deliveryLocation || {};

  /*
   * Backend stores coordinates as:
   *
   * location: {
   *   type: "Point",
   *   coordinates: [longitude, latitude]
   * }
   */
  const coordinates = rawDeliveryLocation.location?.coordinates;

  let normalizedCoordinates;

  if (
    Array.isArray(coordinates) &&
    coordinates.length >= 2 &&
    Number.isFinite(Number(coordinates[0])) &&
    Number.isFinite(Number(coordinates[1]))
  ) {
    normalizedCoordinates = {
      longitude: Number(coordinates[0]),
      latitude: Number(coordinates[1]),
    };
  } else if (
    rawDeliveryLocation.location &&
    Number.isFinite(Number(rawDeliveryLocation.location.longitude)) &&
    Number.isFinite(Number(rawDeliveryLocation.location.latitude))
  ) {
    /*
     * Also support an already-normalized frontend shape.
     */
    normalizedCoordinates = {
      longitude: Number(rawDeliveryLocation.location.longitude),
      latitude: Number(rawDeliveryLocation.location.latitude),
    };
  }

  /* ------------------------------------------------------------------------
     Quantity
     ------------------------------------------------------------------------ */

  let requiredQuantityTonnes = null;

  if (
    demand.originalQuantityTonnes !== undefined &&
    demand.originalQuantityTonnes !== null &&
    Number.isFinite(Number(demand.originalQuantityTonnes))
  ) {
    requiredQuantityTonnes = Number(demand.originalQuantityTonnes);
  } else if (
    demand.requiredQuantityTonnes !== undefined &&
    demand.requiredQuantityTonnes !== null &&
    Number.isFinite(Number(demand.requiredQuantityTonnes))
  ) {
    requiredQuantityTonnes = Number(demand.requiredQuantityTonnes);
  } else if (
    Number.isFinite(Number(demand.requiredQuantityKgPerDay)) &&
    Number.isFinite(Number(demand.requirementPeriodDays))
  ) {
    requiredQuantityTonnes =
      (Number(demand.requiredQuantityKgPerDay) *
        Number(demand.requirementPeriodDays)) /
      1000;
  }

  /* ------------------------------------------------------------------------
     Prices
     ------------------------------------------------------------------------ */

  let targetPriceMinPerKg = null;
  let targetPriceMaxPerKg = null;

  if (
    demand.targetPriceMinPerKg !== undefined &&
    demand.targetPriceMinPerKg !== null &&
    Number.isFinite(Number(demand.targetPriceMinPerKg))
  ) {
    targetPriceMinPerKg = Number(demand.targetPriceMinPerKg);
  } else if (
    demand.targetPriceMinPerTonne !== undefined &&
    demand.targetPriceMinPerTonne !== null &&
    Number.isFinite(Number(demand.targetPriceMinPerTonne))
  ) {
    targetPriceMinPerKg = Number(demand.targetPriceMinPerTonne) / 1000;
  }

  if (
    demand.targetPriceMaxPerKg !== undefined &&
    demand.targetPriceMaxPerKg !== null &&
    Number.isFinite(Number(demand.targetPriceMaxPerKg))
  ) {
    targetPriceMaxPerKg = Number(demand.targetPriceMaxPerKg);
  } else if (
    demand.targetPriceMaxPerTonne !== undefined &&
    demand.targetPriceMaxPerTonne !== null &&
    Number.isFinite(Number(demand.targetPriceMaxPerTonne))
  ) {
    targetPriceMaxPerKg = Number(demand.targetPriceMaxPerTonne) / 1000;
  }

  let targetPriceMinPerTonne = null;
  let targetPriceMaxPerTonne = null;

  if (
    demand.targetPriceMinPerTonne !== undefined &&
    demand.targetPriceMinPerTonne !== null &&
    Number.isFinite(Number(demand.targetPriceMinPerTonne))
  ) {
    targetPriceMinPerTonne = Number(demand.targetPriceMinPerTonne);
  } else if (targetPriceMinPerKg !== null) {
    targetPriceMinPerTonne = targetPriceMinPerKg * 1000;
  }

  if (
    demand.targetPriceMaxPerTonne !== undefined &&
    demand.targetPriceMaxPerTonne !== null &&
    Number.isFinite(Number(demand.targetPriceMaxPerTonne))
  ) {
    targetPriceMaxPerTonne = Number(demand.targetPriceMaxPerTonne);
  } else if (targetPriceMaxPerKg !== null) {
    targetPriceMaxPerTonne = targetPriceMaxPerKg * 1000;
  }

  /* ------------------------------------------------------------------------
     Location normalization
     ------------------------------------------------------------------------ */

  const deliveryLocation = {
    ...rawDeliveryLocation,

    /*
     * Backend:
     * addressLine
     *
     * Frontend:
     * line1
     */
    line1:
      rawDeliveryLocation.line1 ||
      rawDeliveryLocation.addressLine ||
      rawDeliveryLocation.address ||
      "",

    /*
     * Support both possible names.
     */
    line2: rawDeliveryLocation.line2 || rawDeliveryLocation.addressLine2 || "",

    city: rawDeliveryLocation.city || "",

    district: rawDeliveryLocation.district || "",

    state: rawDeliveryLocation.state || "",

    pincode: rawDeliveryLocation.pincode || "",

    country: rawDeliveryLocation.country || "India",

    location: normalizedCoordinates,
  };

  /* ------------------------------------------------------------------------
     Return normalized object
     ------------------------------------------------------------------------ */

  return {
    /*
     * IMPORTANT:
     * These fields belong to the marketplace listing itself.
     */
    id: listing._id || listing.id || demand._id || demand.id,

    listingId:
      listing.listingId ||
      demand.listingId ||
      listing._id ||
      listing.id ||
      demand._id ||
      demand.id,

    status: listing.status || demand.status || "active",

    validFrom: listing.validFrom || demand.validFrom,

    createdAt: listing.createdAt || demand.createdAt,

    updatedAt: listing.updatedAt || demand.updatedAt,

    /*
     * Demand fields
     */
    productType: demand.productType,

    requirementType: demand.requirementType,

    requiredQuantityTonnes,

    requiredQuantityKgPerDay:
      demand.requiredQuantityKgPerDay !== undefined &&
      demand.requiredQuantityKgPerDay !== null
        ? Number(demand.requiredQuantityKgPerDay)
        : null,

    requirementPeriodDays:
      demand.requirementPeriodDays !== undefined &&
      demand.requirementPeriodDays !== null
        ? Number(demand.requirementPeriodDays)
        : null,

    minimumPurityPercent:
      demand.minimumPurityPercent !== undefined &&
      demand.minimumPurityPercent !== null
        ? Number(demand.minimumPurityPercent)
        : null,

    targetPriceMinPerKg,

    targetPriceMaxPerKg,

    targetPriceMinPerTonne,

    targetPriceMaxPerTonne,

    deliveryLocation,
  };
}

function normalizeDemandCollection(result) {
  const data = unwrapResponse(result);

  const items =
    data?.items ||
    data?.data?.items ||
    data?.demands ||
    data?.data?.demands ||
    [];

  return Array.isArray(items) ? items.map(normalizeDemandItem) : [];
}

/* ==========================================================================
   Validation helpers
   ========================================================================== */

function parseRequiredNumber(value, fieldName) {
  const number = Number(value);

  if (
    value === "" ||
    value === null ||
    value === undefined ||
    !Number.isFinite(number)
  ) {
    throw new Error(`${fieldName} must be a valid number.`);
  }

  return number;
}

function parseOptionalNumber(value, fieldName) {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(`${fieldName} must be a valid number.`);
  }

  return number;
}

/* ==========================================================================
   Page
   ========================================================================== */

export default function BuyerIntake() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [history, setHistory] = useState([]);
  const [selectedRequirement, setSelectedRequirement] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isBusy = isSubmitting || isLocating;

  /* ------------------------------------------------------------------------
     Form progress
     ------------------------------------------------------------------------ */

  const formProgress = useMemo(() => {
    const fields = [
      form.productType,
      form.requirementType,
      form.requiredQuantityTonnes,
      form.requirementPeriodDays,
      form.targetPriceMinPerTonne,
      form.targetPriceMaxPerTonne,
      form.line1,
      form.city,
      form.state,
      form.pincode,
    ];

    const completed = fields.filter(Boolean).length;

    return Math.round((completed / fields.length) * 100);
  }, [form]);

  /* ------------------------------------------------------------------------
     Initial history load
     ------------------------------------------------------------------------ */

  useEffect(() => {
    loadHistory();
  }, []);

  async function loadHistory() {
    try {
      setIsLoadingHistory(true);
      setError("");

      const result = await getBuyerDemands({
        page: 1,
        limit: 20,
      });

      setHistory(normalizeDemandCollection(result));
    } catch (requestError) {
      console.error("Unable to load buyer demand history:", requestError);

      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to load requirement history.",
      );
    } finally {
      setIsLoadingHistory(false);
    }
  }

  /* ------------------------------------------------------------------------
     Form helpers
     ------------------------------------------------------------------------ */

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  /* ------------------------------------------------------------------------
     Location
     ------------------------------------------------------------------------ */

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Your browser does not support location services.");
      return;
    }

    setError("");
    setSuccess("");
    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        setForm((current) => ({
          ...current,
          latitude: String(latitude),
          longitude: String(longitude),
        }));

        setSuccess("Current location coordinates added successfully.");

        setIsLocating(false);
      },
      (locationError) => {
        let message = "Unable to get your current location.";

        switch (locationError.code) {
          case locationError.PERMISSION_DENIED:
            message =
              "Location permission was denied. You can enter the coordinates manually.";
            break;

          case locationError.POSITION_UNAVAILABLE:
            message =
              "Your current location is unavailable. Please try again or enter the coordinates manually.";
            break;

          case locationError.TIMEOUT:
            message = "Location request timed out. Please try again.";
            break;

          default:
            message = "Unable to get your current location.";
        }

        setError(message);
        setIsLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      },
    );
  }

  /* ------------------------------------------------------------------------
     Validation
     ------------------------------------------------------------------------ */

  function validateForm() {
    const quantity = parseRequiredNumber(
      form.requiredQuantityTonnes,
      "Required quantity",
    );

    if (quantity <= 0) {
      throw new Error("Required quantity must be greater than 0.");
    }

    if (quantity > 100000) {
      throw new Error("Required quantity cannot exceed 100000 tonnes.");
    }

    const requirementPeriodDays = parseRequiredNumber(
      form.requirementPeriodDays,
      "Requirement period",
    );

    if (!Number.isInteger(requirementPeriodDays)) {
      throw new Error("Requirement period must be a whole number of days.");
    }

    if (requirementPeriodDays <= 0) {
      throw new Error("Requirement period must be greater than 0.");
    }

    if (requirementPeriodDays > 3650) {
      throw new Error("Requirement period cannot exceed 3650 days.");
    }

    const minPrice = parseRequiredNumber(
      form.targetPriceMinPerTonne,
      "Minimum target price",
    );

    const maxPrice = parseRequiredNumber(
      form.targetPriceMaxPerTonne,
      "Maximum target price",
    );

    if (minPrice <= 0) {
      throw new Error("Minimum target price must be greater than 0.");
    }

    if (maxPrice <= 0) {
      throw new Error("Maximum target price must be greater than 0.");
    }

    if (maxPrice < minPrice) {
      throw new Error(
        "Maximum target price must be greater than or equal to minimum target price.",
      );
    }

    const purity = parseOptionalNumber(
      form.minimumPurityPercent,
      "Minimum purity",
    );

    if (purity !== undefined && (purity < 0 || purity > 100)) {
      throw new Error("Minimum purity must be between 0 and 100.");
    }

    const hasLongitude = form.longitude !== "";
    const hasLatitude = form.latitude !== "";

    if (hasLongitude !== hasLatitude) {
      throw new Error(
        "Provide both longitude and latitude, or leave both empty.",
      );
    }

    let longitude;
    let latitude;

    if (hasLongitude && hasLatitude) {
      longitude = parseRequiredNumber(form.longitude, "Longitude");

      latitude = parseRequiredNumber(form.latitude, "Latitude");

      if (longitude < -180 || longitude > 180) {
        throw new Error("Longitude must be between -180 and 180.");
      }

      if (latitude < -90 || latitude > 90) {
        throw new Error("Latitude must be between -90 and 90.");
      }
    }

    if (!form.line1.trim()) {
      throw new Error("Address is required.");
    }

    if (!form.city.trim()) {
      throw new Error("City is required.");
    }

    if (!form.state.trim()) {
      throw new Error("State is required.");
    }

    if (!form.pincode.trim()) {
      throw new Error("Pincode is required.");
    }

    if (!/^\d{6}$/.test(form.pincode.trim())) {
      throw new Error("Pincode must contain exactly 6 digits.");
    }

    return {
      quantity,
      requirementPeriodDays,
      minPrice,
      maxPrice,
      purity,
      longitude,
      latitude,
    };
  }

  /* ------------------------------------------------------------------------
     Payload
     ------------------------------------------------------------------------ */

  function buildPayload() {
    const {
      quantity,
      requirementPeriodDays,
      minPrice,
      maxPrice,
      purity,
      longitude,
      latitude,
    } = validateForm();

    const deliveryLocation = {
      line1: form.line1.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
    };

    if (form.line2.trim()) {
      deliveryLocation.line2 = form.line2.trim();
    }

    if (form.district.trim()) {
      deliveryLocation.district = form.district.trim();
    }

    if (form.country.trim()) {
      deliveryLocation.country = form.country.trim();
    }

    if (longitude !== undefined && latitude !== undefined) {
      deliveryLocation.location = {
        longitude,
        latitude,
      };
    }

    const payload = {
      productType: form.productType,
      requirementType: form.requirementType,
      requiredQuantityTonnes: quantity,
      requirementPeriodDays,
      targetPriceMinPerTonne: minPrice,
      targetPriceMaxPerTonne: maxPrice,
      deliveryLocation,
    };

    if (purity !== undefined) {
      payload.minimumPurityPercent = purity;
    }

    return payload;
  }

  /* ------------------------------------------------------------------------
     Create buyer demand
     ------------------------------------------------------------------------ */

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setError("");
      setSuccess("");

      const payload = buildPayload();

      setIsSubmitting(true);

      const result = await createBuyerDemand(payload);

      const createdItem = extractBuyerDemandDetail(result);

      const normalizedItem = normalizeDemandItem(createdItem);

      /*
       * Add the actual backend-created listing to history.
       *
       * If the backend response does not contain the listing
       * wrapper, fall back to the submitted payload.
       */
      const fallbackItem = normalizeDemandItem({
        demand: payload,
      });

      setHistory((current) => [
        normalizedItem.listingId ? normalizedItem : fallbackItem,
        ...current,
      ]);

      setSuccess(
        "Your material requirement has been created successfully and is ready for marketplace matching.",
      );

      setForm({
        ...INITIAL_FORM,
      });
    } catch (requestError) {
      console.error("Buyer demand creation failed:", requestError);

      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to create buyer demand.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  /* ------------------------------------------------------------------------
     View requirement details
     ------------------------------------------------------------------------ */

  async function handleViewRequirement(item) {
    try {
      setError("");

      setIsLoadingDetails(true);

      /*
       * Show the list version immediately.
       * This prevents the modal from appearing empty while
       * the detail request is running.
       */
      setSelectedRequirement(item);

      /*
       * IMPORTANT:
       *
       * The backend route expects the MongoDB ObjectId according
       * to the listingId params validator.
       *
       * Therefore prefer item.id here.
       *
       * item.id = MongoDB _id
       * item.listingId = public LST-... identifier
       */
      const identifier = item.id || item._id || item.listingId;

      const result = await getBuyerDemand(identifier);

      const detail = extractBuyerDemandDetail(result);

      if (!detail) {
        return;
      }

      const normalized = normalizeDemandItem(detail);

      /*
       * Merge the detail response with the existing list item.
       *
       * This is important because the detail endpoint may return
       * only part of the listing in some backend implementations.
       */
      setSelectedRequirement((current) => ({
        ...current,
        ...normalized,

        id: normalized.id || current?.id,

        listingId: normalized.listingId || current?.listingId,

        status: normalized.status || current?.status,

        createdAt: normalized.createdAt || current?.createdAt,

        updatedAt: normalized.updatedAt || current?.updatedAt,

        validFrom: normalized.validFrom || current?.validFrom,

        deliveryLocation:
          normalized.deliveryLocation || current?.deliveryLocation,
      }));
    } catch (requestError) {
      console.error("Unable to load buyer demand details:", requestError);

      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to load requirement details.",
      );
    } finally {
      setIsLoadingDetails(false);
    }
  }

  return (
    <WorkspaceLayout role="buyer">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <PageHeader
          role="buyer"
          eyebrow="Buyer workspace"
          title="Create a material requirement"
          description="Define your material requirement, quality expectations, delivery location, and preferred commercial range."
        />

        {/* ==================================================================
            Header
            ================================================================== */}

        <section className="relative overflow-hidden rounded-3xl border border-violet-100 bg-white shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-violet-500 via-fuchsia-400 to-purple-500" />

          <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700">
                <ShoppingBag className="h-3.5 w-3.5" />
                MATERIAL REQUIREMENT
              </div>

              <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Find the right recovered material
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Create a detailed requirement so ReLeaf can support marketplace
                discovery and location-aware matching.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <HeaderStat
                icon={ClipboardList}
                label="Form progress"
                value={`${formProgress}%`}
              />

              <HeaderStat
                icon={History}
                label="Requirements"
                value={history.length}
              />
            </div>
          </div>
        </section>

        {/* ==================================================================
            Information banner
            ================================================================== */}

        <section className="relative overflow-hidden rounded-3xl border border-violet-100 bg-linear-to-br from-violet-50 via-white to-fuchsia-50/40 shadow-sm">
          <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violet-200/20 blur-3xl" />

          <div className="relative flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>

              <div>
                <p className="text-sm font-bold text-slate-950">
                  Create a marketplace-ready requirement
                </p>

                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                  Add quantity, expected quality, delivery information and your
                  target price range.
                </p>
              </div>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-violet-100 bg-white px-4 py-2 text-xs font-bold text-violet-700 shadow-sm">
              <PackageCheck className="h-3.5 w-3.5" />
              Buyer requirement
            </div>
          </div>
        </section>

        {/* ==================================================================
            Create form
            ================================================================== */}

        <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-2">
          {/* Material requirement */}

          <FormSection
            icon={ShoppingBag}
            title="Material requirement"
            description="Define the material, quantity, quality expectations, and commercial range."
          >
            <SelectField
              label="Material wanted"
              value={form.productType}
              onChange={(value) => updateField("productType", value)}
              options={[
                ["ammonium_sulphate", "Ammonium Sulphate"],
                ["cbg", "CBG"],
                ["fom", "FOM"],
              ]}
            />

            <SelectField
              label="Requirement type"
              value={form.requirementType}
              onChange={(value) => updateField("requirementType", value)}
              options={[
                ["one_time", "One-time"],
                ["recurring", "Recurring"],
              ]}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                label="Required quantity"
                suffix="tonnes"
                type="number"
                min="0.01"
                step="0.01"
                value={form.requiredQuantityTonnes}
                onChange={(value) =>
                  updateField("requiredQuantityTonnes", value)
                }
              />

              <InputField
                label="Requirement period"
                suffix="days"
                type="number"
                min="1"
                max="3650"
                step="1"
                value={form.requirementPeriodDays}
                onChange={(value) =>
                  updateField("requirementPeriodDays", value)
                }
              />
            </div>

            <InputField
              label="Minimum purity / specification"
              suffix="%"
              type="number"
              min="0"
              max="100"
              step="0.01"
              required={false}
              value={form.minimumPurityPercent}
              onChange={(value) => updateField("minimumPurityPercent", value)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                label="Minimum target price"
                suffix="₹ / tonne"
                type="number"
                min="0.01"
                step="0.01"
                value={form.targetPriceMinPerTonne}
                onChange={(value) =>
                  updateField("targetPriceMinPerTonne", value)
                }
              />

              <InputField
                label="Maximum target price"
                suffix="₹ / tonne"
                type="number"
                min="0.01"
                step="0.01"
                value={form.targetPriceMaxPerTonne}
                onChange={(value) =>
                  updateField("targetPriceMaxPerTonne", value)
                }
              />
            </div>
          </FormSection>

          {/* Delivery location */}

          <FormSection
            icon={MapPin}
            title="Delivery location"
            description="Add where your organization requires the material."
          >
            <InputField
              label="Address"
              value={form.line1}
              onChange={(value) => updateField("line1", value)}
            />

            <InputField
              label="Address line 2"
              required={false}
              value={form.line2}
              onChange={(value) => updateField("line2", value)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                label="City"
                value={form.city}
                onChange={(value) => updateField("city", value)}
              />

              <InputField
                label="District"
                required={false}
                value={form.district}
                onChange={(value) => updateField("district", value)}
              />

              <InputField
                label="State"
                value={form.state}
                onChange={(value) => updateField("state", value)}
              />

              <InputField
                label="Pincode"
                inputMode="numeric"
                value={form.pincode}
                onChange={(value) => updateField("pincode", value)}
              />
            </div>

            <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Geographic location
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Add coordinates to improve location-aware marketplace
                    matching.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={isBusy}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-4 text-xs font-bold text-violet-700 shadow-sm transition-all hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLocating ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <LocateFixed className="h-4 w-4" />
                  )}

                  {isLocating ? "Getting location..." : "Use current location"}
                </button>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <InputField
                  label="Longitude"
                  type="number"
                  min="-180"
                  max="180"
                  step="any"
                  required={false}
                  value={form.longitude}
                  onChange={(value) => updateField("longitude", value)}
                />

                <InputField
                  label="Latitude"
                  type="number"
                  min="-90"
                  max="90"
                  step="any"
                  required={false}
                  value={form.latitude}
                  onChange={(value) => updateField("latitude", value)}
                />
              </div>
            </div>
          </FormSection>

          {/* Messages */}

          {error && <StatusMessage type="error">{error}</StatusMessage>}

          {success && <StatusMessage type="success">{success}</StatusMessage>}

          {/* Submit */}

          <div className="lg:col-span-2">
            <section className="overflow-hidden rounded-3xl border border-violet-100 bg-linear-to-br from-violet-50 via-white to-fuchsia-50/40">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <p className="text-sm font-bold text-slate-950">
                    Ready to create your requirement?
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Review all details before creating your marketplace
                    requirement.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-violet-600 px-6 text-sm font-bold text-white shadow-sm transition-all hover:bg-violet-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}

                  {isSubmitting
                    ? "Creating requirement..."
                    : "Create requirement"}
                </button>
              </div>
            </section>
          </div>
        </form>

        {/* ==================================================================
            Requirement history
            ================================================================== */}

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <History className="h-5 w-5" />
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Requirement history
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Your active and recently created material requirements.
                </p>
              </div>
            </div>

            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
              {history.length} requirements
            </span>
          </div>

          {isLoadingHistory ? (
            <div className="flex items-center justify-center gap-3 px-6 py-14 text-sm font-medium text-slate-500">
              <LoaderCircle className="h-5 w-5 animate-spin text-violet-600" />
              Loading requirements...
            </div>
          ) : history.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <FileBarChart2 className="h-6 w-6" />
              </div>

              <h3 className="mt-5 text-sm font-bold text-slate-900">
                No requirements yet
              </h3>

              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                Once you create a material requirement, it will appear here with
                its complete details.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    <TableHead>Material</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Price range</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Action</TableHead>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {history.map((item) => (
                    <tr
                      key={item.id || item.listingId}
                      className="transition-colors hover:bg-violet-50/30"
                    >
                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                            <ShoppingBag className="h-4 w-4" />
                          </div>

                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {formatProductType(item.productType)}
                            </p>

                            <p className="mt-0.5 text-xs text-slate-400">
                              {formatRequirementType(item.requirementType)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600 sm:px-6">
                        {formatQuantity(item.requiredQuantityTonnes)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600 sm:px-6">
                        {item.requirementPeriodDays
                          ? `${formatNumber(item.requirementPeriodDays)} days`
                          : "—"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600 sm:px-6">
                        {formatPriceRange(
                          item.targetPriceMinPerTonne,
                          item.targetPriceMaxPerTonne,
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600 sm:px-6">
                        {formatLocation(item.deliveryLocation)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        <RequirementStatus status={item.status} />
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500 sm:px-6">
                        {formatDate(item.createdAt)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        <button
                          type="button"
                          onClick={() => handleViewRequirement(item)}
                          className="inline-flex items-center gap-2 rounded-xl border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 transition-all hover:border-violet-200 hover:bg-violet-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* ====================================================================
          Details modal
          ==================================================================== */}

      {selectedRequirement && (
        <RequirementDetailsModal
          requirement={selectedRequirement}
          isLoading={isLoadingDetails}
          onClose={() => setSelectedRequirement(null)}
        />
      )}
    </WorkspaceLayout>
  );
}

/* ==========================================================================
   Header stat
   ========================================================================== */

function HeaderStat({ icon: Icon, label, value }) {
  return (
    <div className="min-w-32 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3">
      <div className="flex items-center gap-2 text-slate-400">
        <Icon className="h-3.5 w-3.5" />

        <span className="text-[10px] font-bold uppercase tracking-[0.12em]">
          {label}
        </span>
      </div>

      <p className="mt-2 text-sm font-bold text-slate-900">{value}</p>
    </div>
  );
}

/* ==========================================================================
   Form section
   ========================================================================== */

function FormSection({ icon: Icon, title, description, children }) {
  return (
    <section className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="border-b border-slate-100 bg-violet-50/20 p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition-colors group-hover:bg-violet-100">
            <Icon className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-base font-bold text-slate-950">{title}</h2>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              {description}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 p-5 sm:p-6">{children}</div>
    </section>
  );
}

/* ==========================================================================
   Input
   ========================================================================== */

function InputField({
  label,
  suffix,
  type = "text",
  min,
  max,
  step,
  required = true,
  value,
  onChange,
  inputMode,
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold text-slate-700">
        {label}

        {required && <span className="ml-1 text-violet-500">*</span>}
      </span>

      <div className="relative">
        <input
          type={type}
          min={min}
          max={max}
          step={step}
          required={required}
          value={value ?? ""}
          inputMode={inputMode}
          onChange={(event) => onChange(event.target.value)}
          className={[
            "min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition-all duration-200",
            "placeholder:text-slate-300",
            "hover:border-slate-300",
            "focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10",
            suffix ? "pr-28" : "",
          ].join(" ")}
        />

        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[10px] font-semibold text-slate-400">
            {suffix}
          </span>
        )}
      </div>
    </label>
  );
}

/* ==========================================================================
   Select
   ========================================================================== */

function SelectField({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold text-slate-700">
        {label}

        <span className="ml-1 text-violet-500">*</span>
      </span>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-800 outline-none transition-all duration-200 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

/* ==========================================================================
   Status message
   ========================================================================== */

function StatusMessage({ type, children }) {
  const isSuccess = type === "success";

  return (
    <div
      role={isSuccess ? "status" : "alert"}
      className={[
        "lg:col-span-2 flex items-start gap-3 rounded-2xl border p-4 text-sm",
        isSuccess
          ? "border-emerald-100 bg-emerald-50 text-emerald-700"
          : "border-rose-100 bg-rose-50 text-rose-700",
      ].join(" ")}
    >
      {isSuccess ? (
        <CheckCircle2 className="h-5 w-5 shrink-0" />
      ) : (
        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-500" />
      )}

      <span className="leading-6">{children}</span>
    </div>
  );
}

/* ==========================================================================
   Table head
   ========================================================================== */

function TableHead({ children }) {
  return (
    <th className="whitespace-nowrap px-5 py-3.5 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 sm:px-6">
      {children}
    </th>
  );
}

/* ==========================================================================
   Requirement status
   ========================================================================== */

function RequirementStatus({ status }) {
  const normalized = String(status || "active")
    .toLowerCase()
    .replaceAll("_", " ");

  const styles = {
    active: "border-emerald-100 bg-emerald-50 text-emerald-700",

    pending: "border-amber-100 bg-amber-50 text-amber-700",

    matched: "border-violet-100 bg-violet-50 text-violet-700",

    partially_matched: "border-violet-100 bg-violet-50 text-violet-700",

    completed: "border-sky-100 bg-sky-50 text-sky-700",

    cancelled: "border-rose-100 bg-rose-50 text-rose-700",

    closed: "border-slate-200 bg-slate-100 text-slate-700",

    expired: "border-orange-100 bg-orange-50 text-orange-700",

    paused: "border-amber-100 bg-amber-50 text-amber-700",
  };

  return (
    <span
      className={[
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide",
        styles[normalized] || styles.active,
      ].join(" ")}
    >
      {normalized}
    </span>
  );
}

/* ==========================================================================
   Requirement details modal
   ========================================================================== */

function RequirementDetailsModal({ requirement, isLoading, onClose }) {
  const location = requirement?.deliveryLocation || {};

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-slate-950/40 p-0 backdrop-blur-sm sm:items-center sm:justify-center sm:p-6">
      <button
        type="button"
        aria-label="Close requirement details"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Modal header */}

        <div className="border-b border-slate-100 bg-violet-50/50 px-5 py-5 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                <ShoppingBag className="h-5 w-5" />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-violet-600">
                  Requirement details
                </p>

                <h2 className="mt-1 text-lg font-bold text-slate-950">
                  {formatProductType(requirement.productType)}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Created {formatDate(requirement.createdAt)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal body */}

        <div className="max-h-[72vh] overflow-y-auto p-5 sm:p-6">
          {isLoading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm font-medium text-slate-500">
              <LoaderCircle className="h-5 w-5 animate-spin text-violet-600" />
              Loading requirement details...
            </div>
          ) : (
            <>
              {/* ============================================================
                  Requirement cards
                  ============================================================ */}

              <div className="grid gap-4 sm:grid-cols-2">
                <DetailCard
                  label="Listing ID"
                  value={requirement.listingId || "—"}
                />

                <DetailCard
                  label="Requirement type"
                  value={formatRequirementType(requirement.requirementType)}
                />

                <DetailCard
                  label="Status"
                  value={<RequirementStatus status={requirement.status} />}
                />

                <DetailCard
                  label="Required quantity"
                  value={formatQuantity(requirement.requiredQuantityTonnes)}
                />

                <DetailCard
                  label="Daily requirement"
                  value={
                    requirement.requiredQuantityKgPerDay !== null &&
                    requirement.requiredQuantityKgPerDay !== undefined
                      ? `${formatNumber(
                          requirement.requiredQuantityKgPerDay,
                        )} kg/day`
                      : "—"
                  }
                />

                <DetailCard
                  label="Requirement period"
                  value={
                    requirement.requirementPeriodDays !== null &&
                    requirement.requirementPeriodDays !== undefined
                      ? `${formatNumber(
                          requirement.requirementPeriodDays,
                        )} days`
                      : "—"
                  }
                />

                <DetailCard
                  label="Minimum purity"
                  value={
                    requirement.minimumPurityPercent !== null &&
                    requirement.minimumPurityPercent !== undefined
                      ? `${formatNumber(requirement.minimumPurityPercent)}%`
                      : "Not specified"
                  }
                />

                <DetailCard
                  label="Target price per kg"
                  value={formatPriceRange(
                    requirement.targetPriceMinPerKg,
                    requirement.targetPriceMaxPerKg,
                    "kg",
                  )}
                />

                <DetailCard
                  label="Target price per tonne"
                  value={formatPriceRange(
                    requirement.targetPriceMinPerTonne,
                    requirement.targetPriceMaxPerTonne,
                    "tonne",
                  )}
                />
              </div>

              {/* ============================================================
                  Delivery location
                  ============================================================ */}

              <div className="mt-6">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                  Delivery location
                </p>

                <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />

                    <div className="text-sm leading-6 text-slate-600">
                      {location.line1 && (
                        <p className="font-semibold text-slate-900">
                          {location.line1}
                        </p>
                      )}

                      {location.line2 && <p>{location.line2}</p>}

                      <p>
                        {[
                          location.city,
                          location.district,
                          location.state,
                          location.pincode,
                        ]
                          .filter(Boolean)
                          .join(", ") || "Location details not available"}
                      </p>

                      {location.country && <p>{location.country}</p>}
                    </div>
                  </div>
                </div>
              </div>

              {/* ============================================================
                  Coordinates
                  ============================================================ */}

              {location.location?.longitude !== undefined &&
                location.location?.latitude !== undefined && (
                  <div className="mt-6">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                      Geographic coordinates
                    </p>

                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <DetailCard
                        label="Longitude"
                        value={formatNumber(location.location.longitude, 6)}
                      />

                      <DetailCard
                        label="Latitude"
                        value={formatNumber(location.location.latitude, 6)}
                      />
                    </div>
                  </div>
                )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   Detail card
   ========================================================================== */

function DetailCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </p>

      <div className="mt-2 text-sm font-bold text-slate-900">{value}</div>
    </div>
  );
}

/* ==========================================================================
   Formatters
   ========================================================================== */

function formatProductType(value) {
  if (!value) {
    return "—";
  }

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatRequirementType(value) {
  if (!value) {
    return "—";
  }

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatNumber(value, maximumFractionDigits = 2) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits,
  }).format(number);
}

function formatQuantity(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return `${formatNumber(number)} tonnes`;
}

function formatPriceRange(min, max, unit = "tonne") {
  const minimum = Number(min);
  const maximum = Number(max);

  if (!Number.isFinite(minimum) && !Number.isFinite(maximum)) {
    return "—";
  }

  if (!Number.isFinite(minimum)) {
    return `Up to ₹${formatNumber(maximum)} / ${unit}`;
  }

  if (!Number.isFinite(maximum)) {
    return `From ₹${formatNumber(minimum)} / ${unit}`;
  }

  return `₹${formatNumber(minimum)} – ₹${formatNumber(maximum)} / ${unit}`;
}

function formatLocation(location) {
  if (!location) {
    return "—";
  }

  const values = [location.city, location.district, location.state].filter(
    Boolean,
  );

  return values.length ? values.join(", ") : "—";
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}
