// Every admin photo upload goes through prepareImageForUpload(), which stores
// a web-sized JPEG. iPhones save photos as HEIC, which only Safari can display
// (Chrome, Edge and Firefox show a broken image), so those are converted too.

const HEIC_EXTENSIONS = ["heic", "heif"];
const HEIC_BRANDS = ["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"];

// Long edge and quality of the stored JPEG. Phone photos are 4000+ pixels
// wide and several megabytes; the site never shows one larger than this.
// Every visitor downloads every photo on a page, and those downloads count
// against the hosting plan's monthly allowance, so stored photos stay small.
const MAX_EDGE_PX = 1600;
const JPEG_QUALITY = 0.8;

// Sent with every upload. File names are random and never reused, so a
// browser can keep its copy for a year instead of downloading it again.
export const UPLOAD_CACHE_SECONDS = "31536000";

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

/** True when the file is a HEIC/HEIF photo, whatever its name or reported type says. */
export async function isHeicFile(file: File): Promise<boolean> {
  const type = file.type.toLowerCase();
  if (type.includes("heic") || type.includes("heif")) return true;
  if (HEIC_EXTENSIONS.includes(extensionOf(file.name))) return true;
  // A HEIC renamed to .jpg, or handed over with no type at all: read the
  // brand from the file header ("ftyp" at byte 4, brand at byte 8).
  try {
    const header = new Uint8Array(await file.slice(4, 12).arrayBuffer());
    const text = String.fromCharCode(...header);
    return text.startsWith("ftyp") && HEIC_BRANDS.includes(text.slice(4, 8));
  } catch {
    return false;
  }
}

function jpegName(name: string): string {
  const dot = name.lastIndexOf(".");
  return `${dot === -1 ? name : name.slice(0, dot)}.jpg`;
}

/**
 * Returns the photo ready to store: resized to at most MAX_EDGE_PX on its long
 * edge and saved as a JPEG. A HEIC/HEIF photo is always converted (throws if
 * it can't be read). Any other photo comes back untouched when the browser
 * can't read it, when it is animated (GIF), or when the JPEG wouldn't be
 * smaller.
 */
export async function prepareImageForUpload(file: File): Promise<File> {
  const heic = await isHeicFile(file);
  if (!heic && file.type.toLowerCase() === "image/gif") return file;

  let bitmap: ImageBitmap;
  if (heic) {
    // Loaded only when a HEIC photo actually turns up; the decoder is large.
    const { heicTo } = await import("heic-to");
    bitmap = await heicTo({ blob: file, type: "bitmap" });
  } else {
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      return file;
    }
  }

  try {
    const scale = Math.min(1, MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      if (heic) throw new Error("This browser could not convert the photo.");
      return file;
    }
    // A JPEG has no transparency; see-through areas of a PNG become white.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
    );
    if (!blob || blob.type !== "image/jpeg") {
      if (heic) throw new Error("This browser could not convert the photo.");
      return file;
    }
    if (!heic && blob.size >= file.size) return file;
    return new File([blob], jpegName(file.name), { type: "image/jpeg", lastModified: file.lastModified });
  } finally {
    bitmap.close();
  }
}
