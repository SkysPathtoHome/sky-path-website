// iPhones save photos as HEIC, which only Safari can display. Chrome, Edge
// and Firefox show a broken image. Every admin photo upload goes through
// prepareImageForUpload() so a HEIC photo is stored as a JPEG instead.

const HEIC_EXTENSIONS = ["heic", "heif"];
const HEIC_BRANDS = ["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"];

// Long edge of the stored JPEG. Phone photos are 4000+ pixels wide; the site
// never shows one larger than this, and it keeps the file well under the
// upload size limit.
const MAX_EDGE_PX = 2560;
const JPEG_QUALITY = 0.88;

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
 * Returns the file ready to store: a HEIC/HEIF photo comes back as a JPEG,
 * anything else comes back untouched. Throws if a HEIC photo can't be read.
 */
export async function prepareImageForUpload(file: File): Promise<File> {
  if (!(await isHeicFile(file))) return file;

  // Loaded only when a HEIC photo actually turns up; the decoder is large.
  const { heicTo } = await import("heic-to");
  const bitmap = await heicTo({ blob: file, type: "bitmap" });

  try {
    const scale = Math.min(1, MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser could not convert the photo.");
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
    );
    if (!blob) throw new Error("This browser could not convert the photo.");
    return new File([blob], jpegName(file.name), { type: "image/jpeg", lastModified: file.lastModified });
  } finally {
    bitmap.close();
  }
}
