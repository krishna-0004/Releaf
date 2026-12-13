// src/services/marketplace.service.js

import { api, normalizeApiError } from "./api.js";

function unwrap(response) {
  return response?.data?.data ?? response?.data;
}

async function request(method, url, options = {}, fallbackMessage) {
  try {
    const response = await api({
      method,
      url,
      ...options,
    });
    return unwrap(response);
  } catch (error) {
    throw normalizeApiError(error, fallbackMessage);
  }
}

export function getMarketplaceListings(params = {}) {
  return request(
    "get",
    "/marketplace/listings",
    { params },
    "Unable to load marketplace listings.",
  );
}

export function getMyMarketplaceListings(params = {}) {
  return request(
    "get",
    "/marketplace/listings/me",
    { params },
    "Unable to load your marketplace listings.",
  );
}

export function closeMarketplaceListing(listingId) {
  return request(
    "patch",
    `/marketplace/listings/${encodeURIComponent(listingId)}/close`,
    {},
    "Unable to close marketplace listing.",
  );
}

export function createIndustryWasteListing(measurementId) {
  return request(
    "post",
    "/marketplace/industry/waste",
    { data: { measurementId } },
    "Unable to publish waste listing.",
  );
}

export function createRecyclerProcessingListing(payload) {
  return request(
    "post",
    "/marketplace/recycler/processing",
    { data: payload },
    "Unable to publish processing capacity listing.",
  );
}

export function createRecyclerProductListing(payload) {
  return request(
    "post",
    "/marketplace/recycler/product",
    { data: payload },
    "Unable to publish recovered product listing.",
  );
}

export function createBuyerDemandListing(payload) {
  return request(
    "post",
    "/marketplace/buyer/demand",
    { data: payload },
    "Unable to publish buyer demand listing.",
  );
}

export function getListingMatches(listingId) {
  return request(
    "get",
    `/marketplace/listings/${encodeURIComponent(listingId)}/matches`,
    {},
    "Unable to load compatible marketplace matches.",
  );
}

export function createMarketplaceDeal(payload) {
  return request(
    "post",
    "/marketplace/deals",
    { data: payload },
    "Unable to create marketplace deal.",
  );
}

export function acceptMarketplaceDeal(dealId) {
  return request(
    "post",
    `/marketplace/deals/${encodeURIComponent(dealId)}/accept`,
    {},
    "Unable to accept marketplace deal.",
  );
}

export function updateMarketplaceDealStage(dealId, stage) {
  return request(
    "patch",
    `/marketplace/deals/${encodeURIComponent(dealId)}/stage`,
    { data: { stage } },
    "Unable to update deal stage.",
  );
}

export function completeMarketplaceDeal(dealId, payload) {
  return request(
    "post",
    `/marketplace/deals/${encodeURIComponent(dealId)}/complete`,
    { data: payload },
    "Unable to complete marketplace deal.",
  );
}

export function cancelMarketplaceDeal(dealId, reason = "Cancelled by user") {
  return request(
    "post",
    `/marketplace/deals/${encodeURIComponent(dealId)}/cancel`,
    { data: { reason } },
    "Unable to cancel marketplace deal.",
  );
}

export function getMyMarketplaceDeals(params = {}) {
  return request(
    "get",
    "/marketplace/deals/me",
    { params },
    "Unable to load marketplace deals.",
  );
}
