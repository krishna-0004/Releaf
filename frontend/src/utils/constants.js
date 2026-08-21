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