import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, readJson } from "@/lib/api-server";
import { createSessionToken, hashPassword, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";

export const POST = apiRoute(async (req) => {
  const body = registerSchema.parse(await readJson(req));
  const email = body.email.toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, "Email đã được sử dụng");
  }

  // Người đầu tiên đăng ký trở thành quản trị viên, những người sau là thành viên.
  const userCount = await prisma.user.count();
  const role = userCount === 0 ? "ADMIN" : "MEMBER";

  const user = await prisma.user.create({
    data: {
      name: body.name,
      email,
      passwordHash: await hashPassword(body.password),
      role,
    },
  });

  const sessionUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  await setSessionCookie(await createSessionToken(sessionUser));

  return NextResponse.json({ user: sessionUser }, { status: 201 });
});
