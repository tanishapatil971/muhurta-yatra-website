const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 3.8 * 1024 * 1024; // Keep strictly under Vercel's 4 MB limit
const MAX_DIMENSION = 1600;

export async function compressImageForUpload(file: File): Promise<File> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Only JPG, PNG, and WebP images are allowed.");
  }

  // Load image into canvas to check dimensions and compress large photos
  const img = await loadImage(file);
  const needsResize = img.width > MAX_DIMENSION || img.height > MAX_DIMENSION;
  const needsCompress = file.size > 1.5 * 1024 * 1024 || needsResize;

  if (!needsCompress && file.size <= MAX_UPLOAD_BYTES) {
    return file;
  }

  const scale = needsResize ? Math.min(MAX_DIMENSION / img.width, MAX_DIMENSION / img.height) : 1;
  const width = Math.round(img.width * scale);
  const height = Math.round(img.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to process image in browser.");
  }
  ctx.drawImage(img, 0, 0, width, height);

  const outputType = file.type === "image/png" ? "image/webp" : file.type;
  const ext = outputType === "image/webp" ? ".webp" : ".jpg";

  for (const quality of [0.85, 0.72, 0.6, 0.45]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, quality)
    );
    if (blob && blob.size <= MAX_UPLOAD_BYTES) {
      const baseName = file.name.replace(/\.[^.]+$/, "");
      return new File([blob], `${baseName}${ext}`, { type: outputType });
    }
  }

  throw new Error("Image is too large even after compression. Please choose a smaller photo (under 4 MB).");
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Invalid image file."));
    };
    img.src = url;
  });
}
