import { NextResponse } from "next/server";
import { apiRoute } from "@/lib/api-server";
import { getSessionUser } from "@/lib/auth";

export const GET = apiRoute(async () => {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user });
});
