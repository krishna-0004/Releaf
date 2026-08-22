// src/utils/constants.js

export const AUTH_ROLES = Object.freeze({
  ADMIN: "admin",
  INDUSTRY: "industry",
  RECYCLER: "recycler",
  BUYER: "buyer",
});

export const ACCOUNT_STATUS = Object.freeze({
  PENDING: "pending",
  ACTIVE: "active",
  REJECTED: "rejected",
  SUSPENDED: "suspended",
});

export const USER_ROLES = Object.freeze([
  AUTH_ROLES.INDUSTRY,
  AUTH_ROLES.RECYCLER,
  AUTH_ROLES.BUYER,
]);

export const ACTIVE_USER_ROLES = Object.freeze([
  AUTH_ROLES.INDUSTRY,
  AUTH_ROLES.RECYCLER,
  AUTH_ROLES.BUYER,
]);

export const POLLUTION_CATEGORIES = Object.freeze([
  "Red",
  "Orange",
  "Green",
  "White",
]);

export const RECOVERY_TECHNOLOGIES = Object.freeze([
  "ammonia_stripping",
  "anaerobic_digestion",
  "composting",
  "other",
]);

export const BUYER_PRODUCTS = Object.freeze([
  "ammonium_sulphate",
  "cbg",
  "fom",
]);

export const PROCESSING_CAPACITY_UNITS = Object.freeze([
  "tonnes_day",
  "kld",
]);

export const ROLE_LABELS = Object.freeze({
  industry: "Industry",
  recycler: "Recycler",
  buyer: "Buyer",
});

export const POLLUTION_CATEGORY_LABELS = Object.freeze({
  Red: "Red",
  Orange: "Orange",
  Green: "Green",
  White: "White",
});

export const RECOVERY_TECHNOLOGY_LABELS = Object.freeze({
  ammonia_stripping: "Ammonia stripping",
  anaerobic_digestion: "Anaerobic digestion",
  composting: "Composting",
  other: "Other",
});

export const BUYER_PRODUCT_LABELS = Object.freeze({
  ammonium_sulphate: "Ammonium sulphate",
  cbg: "Compressed biogas (CBG)",
  fom: "Fermented organic manure (FOM)",
});

export const PROCESSING_CAPACITY_UNIT_LABELS = Object.freeze({
  tonnes_day: "Tonnes / day",
  kld: "KLD",
});

export function isAdminRole(role) {
  return role === AUTH_ROLES.ADMIN;
}

export function isActiveUserRole(role) {
  return ACTIVE_USER_ROLES.includes(role);
}

export function isValidRole(role) {
  return Object.values(AUTH_ROLES).includes(role);
}

export function isValidAccountStatus(status) {
  return Object.values(ACCOUNT_STATUS).includes(status);
}