import { NextResponse, type NextRequest } from "next/server";

// Tenant routing seam. In the MVP every restaurant is served path-based at
// /r/[slug], so this middleware is a pass-through. It exists so the future URL
// upgrade — rewriting a custom domain or `slug.app.com` subdomain to
// /r/[slug] — can be enabled here without changing any pages:
//
//   const host = req.headers.get("host");
//   if (isTenantHost(host)) {
//     return NextResponse.rewrite(new URL(`/r/${slug}${req.nextUrl.pathname}`, req.url));
//   }
export function middleware(_req: NextRequest) {
  return NextResponse.next();
}

export const config = {
  // Skip static assets and API routes.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api).*)"],
};
