import { getSession } from "@/lib/session/store";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = getSession(id);
  if (!session) {
    return NextResponse.json({ error: "Session not found or expired." }, { status: 404 });
  }

  return NextResponse.json({
    startUrl: session.startUrl,
    crawl: session.crawl,
    hasScript: session.script !== null,
  });
}
