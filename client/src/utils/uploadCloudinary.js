/**
 * uploadCloudinary.js
 *
 * Cloudinary Media uploader with file validation, timeout, and one retry
 * for transient network/DNS failures.
 */

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const uploadFileToCloudinary = async (file) => {
  const CLOUD_NAME =
    import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "dhiluevpk";
  const UPLOAD_PRESET =
    import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "CuraAi";

  if (!file) return null;

  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Please select a JPEG, PNG, WebP, or GIF image.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Image must be 5 MB or smaller.");
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          data?.error?.message ||
          `Upload failed (${res.status}). Please try again.`;
        throw new Error(msg);
      }
      if (!data.secure_url) {
        throw new Error("Upload succeeded but no image URL was returned.");
      }
      return data.secure_url;
    } catch (error) {
      lastError =
        error.name === "AbortError"
          ? new Error("Image upload timed out. Check your connection.")
          : error;
      // Do not retry validation or 4xx errors
      if (attempt === 0 && !/4\d\d|Please select|5 MB/.test(lastError.message)) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      break;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error("Failed to upload image.");
};
