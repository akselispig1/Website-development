import { mkdir, writeFile, readFile, unlink } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { put, del } from "@vercel/blob";

// Pluggable PDF storage.
//
// - On Vercel (and any host with a BLOB_READ_WRITE_TOKEN) we use Vercel Blob,
//   because serverless filesystems are ephemeral/read-only.
// - Locally (no token) we fall back to a `storage/uploads` directory.
//
// `pdfPath` stored on a Menu row is therefore either a local relative path OR a
// full https Blob URL; isRemote() distinguishes them and the menu route serves
// each accordingly.

const UPLOAD_ROOT = path.join(process.cwd(), "storage", "uploads");

function useBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function isRemote(pdfPath: string): boolean {
  return /^https?:\/\//i.test(pdfPath);
}

export async function saveMenuPdf(
  restaurantId: string,
  _fileName: string,
  bytes: Buffer
): Promise<{ storedPath: string }> {
  if (useBlob()) {
    const blob = await put(
      `menus/${restaurantId}/${randomUUID()}.pdf`,
      bytes,
      { access: "public", contentType: "application/pdf" }
    );
    return { storedPath: blob.url };
  }

  const dir = path.join(UPLOAD_ROOT, restaurantId);
  await mkdir(dir, { recursive: true });
  const safe = `${randomUUID()}.pdf`;
  await writeFile(path.join(dir, safe), bytes);
  // Local path is relative to the upload root so it survives moves.
  return { storedPath: path.posix.join(restaurantId, safe) };
}

export async function readUpload(storedPath: string): Promise<Buffer> {
  // Guard against path traversal for local files.
  const resolved = path.resolve(UPLOAD_ROOT, storedPath);
  if (!resolved.startsWith(path.resolve(UPLOAD_ROOT))) {
    throw new Error("invalid path");
  }
  return readFile(resolved);
}

export async function deleteUpload(storedPath: string): Promise<void> {
  try {
    if (isRemote(storedPath)) {
      await del(storedPath);
      return;
    }
    const resolved = path.resolve(UPLOAD_ROOT, storedPath);
    if (!resolved.startsWith(path.resolve(UPLOAD_ROOT))) return;
    await unlink(resolved);
  } catch {
    // best-effort cleanup
  }
}
