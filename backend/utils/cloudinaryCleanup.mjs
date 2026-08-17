// utils/cloudinaryCleanup.mjs

import { cloudinary } from "../configs/cloudinary.mjs";

export async function cleanupCloudinaryAsset({
  publicId,
  resourceType = "raw",
  deliveryType = "authenticated",
} = {}) {
  if (typeof publicId !== "string" || !publicId.trim()) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: deliveryType,
      invalidate: true,
    });
  } catch (err) {
    console.error(
      `Cloudinary cleanup failed for ${publicId}:`,
      err.message,
    );
  }
}

export async function cleanupCloudinaryAssets(assets = []) {
  if (!Array.isArray(assets) || assets.length === 0) {
    return;
  }

  const validAssets = assets.filter(
    (asset) =>
      asset &&
      typeof asset.publicId === "string" &&
      asset.publicId.trim(),
  );

  await Promise.allSettled(
    validAssets.map((asset) =>
      cleanupCloudinaryAsset({
        publicId: asset.publicId,
        resourceType: asset.resourceType || "raw",
        deliveryType: asset.deliveryType || "authenticated",
      }),
    ),
  );
}