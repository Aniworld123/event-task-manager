import { NextResponse } from "next/server";
import { apiRoute } from "@/lib/api-server";
import { clearSessionCookie } from "@/lib/auth";

export const POST = apiRoute(async () => {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
});
