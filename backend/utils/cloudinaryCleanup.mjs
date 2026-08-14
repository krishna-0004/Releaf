// cloudinaryCleanup.mjs
import { cloudinary } from "../configs/cloudinary.mjs";

export async function cleanupImages(publicIds = []) {
  for (const publicId of publicIds) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (err) {
      console.error("Cloudinary cleanup failed:", publicId, err.message);
    }
  }
}
