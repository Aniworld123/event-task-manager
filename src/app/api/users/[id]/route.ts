import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, readJson } from "@/lib/api-server";
import { hashPassword, requireUser } from "@/lib/auth";
import { requireAdmin } from "@/lib/permissions";
import { userUpdateSchema } from "@/lib/validation";
import { serializeUser, userWithCountsSelect } from "@/lib/serializers";

export const PATCH = apiRoute<{ id: string }>(async (req, { params }) => {
  const { id } = await params;
  const current = await requireUser();
  requireAdmin(current);

  const body = userUpdateSchema.parse(await readJson(req));

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) throw new ApiError(404, "Không tìm thấy người dùng");

  if (body.role === "MEMBER" && target.role === "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) {
      throw new ApiError(400, "Hệ thống phải có ít nhất một quản trị viên");
    }
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.role !== undefined ? { role: body.role } : {}),
      ...(body.password !== undefined ? { passwordHash: await hashPassword(body.password) } : {}),
    },
    select: userWithCountsSelect,
  });

  return NextResponse.json({ user: serializeUser(updated) });
});

export const DELETE = apiRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params;
  const current = await requireUser();
  requireAdmin(current);

  if (id === current.id) {
    throw new ApiError(400, "Bạn không thể tự xóa tài khoản của mình");
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) throw new ApiError(404, "Không tìm thấy người dùng");

  if (target.role === "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) {
      throw new ApiError(400, "Không thể xóa quản trị viên duy nhất");
    }
  }

  await prisma.user.delete({ where: { id } });

  return NextResponse.json({ ok: true });
});
