import { mkdir, writeFile, readFile, unlink } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { put, del } from "@vercel/blob";
import { prisma } from "@/lib/db";

// Pluggable PDF storage with three backends, chosen by FILE_STORAGE or
// auto-detected:
//   - "blob"  → Vercel Blob (when BLOB_READ_WRITE_TOKEN is set)
//   - "db"    → bytes stored in Postgres (default; runs on ANY host with a DB,
//               no separate file service needed)
//   - "local" → ./storage/uploads (handy for offline dev)
//
// A Menu row's `pdfPath` encodes which backend holds the file:
//   - "https://…"  → Blob (served via redirect)
//   - "db:<id>"    → MenuFile row
//   - "<rel/path>" → local file under the upload root

const UPLOAD_ROOT = path.join(process.cwd(), "storage", "uploads");

type Backend = "blob" | "db" | "local";

function backend(): Backend {
  const explicit = process.env.FILE_STORAGE as Backend | undefined;
  if (explicit === "blob" || explicit === "db" || explicit === "local") {
    return explicit;
  }
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  return "db";
}

export function isRemote(pdfPath: string): boolean {
  return /^https?:\/\//i.test(pdfPath);
}

export function isDbStored(pdfPath: string): boolean {
  return pdfPath.startsWith("db:");
}

export async function saveMenuPdf(
  restaurantId: string,
  _fileName: string,
  bytes: Buffer
): Promise<{ storedPath: string }> {
  switch (backend()) {
    case "blob": {
      const blob = await put(
        `menus/${restaurantId}/${randomUUID()}.pdf`,
        bytes,
        { access: "public", contentType: "application/pdf" }
      );
      return { storedPath: blob.url };
    }
    case "db": {
      const rec = await prisma.menuFile.create({
        data: { data: new Uint8Array(bytes), contentType: "application/pdf" },
      });
      return { storedPath: `db:${rec.id}` };
    }
    case "local":
    default: {
      const dir = path.join(UPLOAD_ROOT, restaurantId);
      await mkdir(dir, { recursive: true });
      const safe = `${randomUUID()}.pdf`;
      await writeFile(path.join(dir, safe), bytes);
      return { storedPath: path.posix.join(restaurantId, safe) };
    }
  }
}

// Reads a DB-stored PDF's bytes, or null if missing.
export async function readDbPdf(pdfPath: string): Promise<Buffer | null> {
  const id = pdfPath.replace(/^db:/, "");
  const rec = await prisma.menuFile.findUnique({ where: { id } });
  return rec ? Buffer.from(rec.data) : null;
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
    if (isDbStored(storedPath)) {
      await prisma.menuFile.delete({
        where: { id: storedPath.replace(/^db:/, "") },
      });
      return;
    }
    const resolved = path.resolve(UPLOAD_ROOT, storedPath);
    if (!resolved.startsWith(path.resolve(UPLOAD_ROOT))) return;
    await unlink(resolved);
  } catch {
    // best-effort cleanup
  }
}
