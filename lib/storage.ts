import { mkdir, writeFile, readFile, unlink } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

// Pluggable file storage. MVP writes to a local `storage/uploads` directory;
// swap this module for S3/Blob in production without touching callers.

const UPLOAD_ROOT = path.join(process.cwd(), "storage", "uploads");

export async function saveMenuPdf(
  restaurantId: string,
  fileName: string,
  bytes: Buffer
): Promise<{ storedPath: string }> {
  const dir = path.join(UPLOAD_ROOT, restaurantId);
  await mkdir(dir, { recursive: true });
  const safe = `${randomUUID()}.pdf`;
  await writeFile(path.join(dir, safe), bytes);
  // Stored path is relative to the upload root so it survives moves.
  return { storedPath: path.posix.join(restaurantId, safe) };
}

export async function readUpload(storedPath: string): Promise<Buffer> {
  // Guard against path traversal.
  const resolved = path.resolve(UPLOAD_ROOT, storedPath);
  if (!resolved.startsWith(path.resolve(UPLOAD_ROOT))) {
    throw new Error("invalid path");
  }
  return readFile(resolved);
}

export async function deleteUpload(storedPath: string): Promise<void> {
  try {
    const resolved = path.resolve(UPLOAD_ROOT, storedPath);
    if (!resolved.startsWith(path.resolve(UPLOAD_ROOT))) return;
    await unlink(resolved);
  } catch {
    // best-effort cleanup
  }
}
