// Resolves the public base URL of the app. Auto-detects common hosts so
// APP_URL usually doesn't need to be set manually:
//   - APP_URL (explicit override)
//   - RENDER_EXTERNAL_URL (set automatically by Render)
//   - VERCEL_URL (set automatically by Vercel; needs https:// prefix)
//   - localhost fallback for dev
export function getBaseUrl(): string {
  if (process.env.APP_URL) return process.env.APP_URL;
  if (process.env.RENDER_EXTERNAL_URL) return process.env.RENDER_EXTERNAL_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
