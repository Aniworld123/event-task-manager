import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, readJson } from "@/lib/api-server";
import { createSessionToken, setSessionCookie, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";

export const POST = apiRoute(async (req) => {
  const body = loginSchema.parse(await readJson(req));
  const email = body.email.toLowerCase();

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
    throw new ApiError(401, "Email hoặc mật khẩu không đúng");
  }

  const sessionUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  await setSessionCookie(await createSessionToken(sessionUser));

  return NextResponse.json({ user: sessionUser });
});
