import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, readJson } from "@/lib/api-server";
import { hashPassword, requireUser } from "@/lib/auth";
import { requireAdmin } from "@/lib/permissions";
import { userCreateSchema } from "@/lib/validation";
import { serializeUser, userWithCountsSelect } from "@/lib/serializers";

export const GET = apiRoute(async (req) => {
  await requireUser();

  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().toLowerCase();

  const users = await prisma.user.findMany({
    select: userWithCountsSelect,
    orderBy: { name: "asc" },
  });

  const filtered = q
    ? users.filter(
        (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      )
    : users;

  return NextResponse.json({ users: filtered.map(serializeUser) });
});

export const POST = apiRoute(async (req) => {
  const current = await requireUser();
  requireAdmin(current);

  const body = userCreateSchema.parse(await readJson(req));
  const email = body.email.toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ApiError(409, "Email đã được sử dụng");

  const created = await prisma.user.create({
    data: {
      name: body.name,
      email,
      passwordHash: await hashPassword(body.password),
      role: body.role,
    },
    select: userWithCountsSelect,
  });

  return NextResponse.json({ user: serializeUser(created) }, { status: 201 });
});
