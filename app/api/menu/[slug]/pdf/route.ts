import { NextRequest, NextResponse } from "next/server";
import { getRestaurantBySlug } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { readUpload, readDbPdf, isRemote, isDbStored } from "@/lib/storage";

// Public: streams a restaurant's current menu PDF inline.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) {
    return new NextResponse("Not found", { status: 404 });
  }

  const menu = await prisma.menu.findFirst({
    where: { restaurantId: restaurant.id, isCurrent: true },
    orderBy: { uploadedAt: "desc" },
  });
  if (!menu) {
    return new NextResponse("No menu", { status: 404 });
  }

  // Remote (Vercel Blob) files are public — redirect the viewer straight to them.
  if (isRemote(menu.pdfPath)) {
    return NextResponse.redirect(menu.pdfPath);
  }

  try {
    const bytes = isDbStored(menu.pdfPath)
      ? await readDbPdf(menu.pdfPath)
      : await readUpload(menu.pdfPath);
    if (!bytes) {
      return new NextResponse("File unavailable", { status: 404 });
    }
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="menu.pdf"`,
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch {
    return new NextResponse("File unavailable", { status: 404 });
  }
}
