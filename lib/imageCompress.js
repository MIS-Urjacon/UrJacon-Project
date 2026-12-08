// Browser-side photo compression used by components/FileUpload.js before an image is uploaded.
// A phone photo is 3-5 MB; for documents and survey photos ~200-400 KB is enough, so every upload (camera or
// gallery) is scaled down and re-encoded as JPEG. PDFs and GIFs are left untouched. If the result is not smaller
// than the original, the original file is kept.

const MAX_SIDE = 1600; // longest side in pixels
const QUALITY = 0.75;
const COMPRESSIBLE = /^image\/(jpeg|png|webp)$/;

async function decode(file) {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" }); // honours the phone's rotation
    } catch {
      /* fall through to <img> */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function compressImage(file, { maxSide = MAX_SIDE, quality = QUALITY } = {}) {
  if (!(file instanceof File) || !COMPRESSIBLE.test(file.type)) return file;
  try {
    const source = await decode(file);
    const width = source.width || source.naturalWidth;
    const height = source.height || source.naturalHeight;
    if (!width || !height) return file;
    const scale = Math.min(1, maxSide / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // PNG transparency becomes white instead of black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    source.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file; // never block an upload because compression failed
  }
}
