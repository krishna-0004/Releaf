// utils/capacity.mjs

const KG_PER_TONNE = 1000;

/*
 * Business normalization rule:
 *
 * 1 tonne/day = 1,000 kg/day
 * 1 KLD = 1,000 kg/day
 *
 * KLD is treated as water-equivalent operational
 * processing capacity for Marketplace matching.
 *
 * This normalization is intentionally centralized so
 * Module 7 does not implement its own conversion.
 */

const KG_PER_KLD = 1000;

export function normalizeProcessingCapacityToKgPerDay({
  value,
  unit,
}) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value <= 0
  ) {
    throw Object.assign(
      new Error(
        "Processing capacity must be a positive finite number",
      ),
      { status: 400 },
    );
  }

  switch (unit) {
    case "tonnes_day":
      return value * KG_PER_TONNE;

    case "kld":
      return value * KG_PER_KLD;

    default:
      throw Object.assign(
        new Error(
          "Unsupported processing capacity unit",
        ),
        { status: 400 },
      );
  }
}