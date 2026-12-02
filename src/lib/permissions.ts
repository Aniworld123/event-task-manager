import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api-server";
import type { EventRole, MemberRole, SessionUser } from "@/types";

export interface EventAccess {
  event: {
    id: string;
    name: string;
    createdById: string | null;
    members: { userId: string; role: MemberRole }[];
  };
  role: EventRole;
  isAdmin: boolean;
  canManage: boolean;
}

/**
 * Kiểm tra quyền của người dùng với một sự kiện.
 * - ADMIN (toàn hệ thống): toàn quyền.
 * - MANAGER của sự kiện: toàn quyền trong sự kiện.
 * - MEMBER của sự kiện: chỉ xem và cập nhật công việc được gán cho mình.
 * - Người ngoài: 403.
 */
export async function getEventAccess(eventId: string, user: SessionUser): Promise<EventAccess> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      name: true,
      createdById: true,
      members: { select: { userId: true, role: true } },
    },
  });

  if (!event) throw new ApiError(404, "Không tìm thấy sự kiện");

  const membership = event.members.find((m) => m.userId === user.id);
  const isAdmin = user.role === "ADMIN";

  if (!isAdmin && !membership) {
    throw new ApiError(403, "Bạn không có quyền truy cập sự kiện này");
  }

  const role: EventRole = isAdmin ? "ADMIN" : (membership!.role as MemberRole);
  const canManage = isAdmin || role === "MANAGER";

  return { event, role, isAdmin, canManage };
}

/** Chỉ quản trị viên toàn hệ thống mới được quản lý người dùng. */
export function requireAdmin(user: SessionUser): void {
  if (user.role !== "ADMIN") {
    throw new ApiError(403, "Chỉ quản trị viên mới có quyền này");
  }
}

/** Điều kiện lọc sự kiện mà người dùng được phép xem. */
export function eventVisibilityWhere(user: SessionUser) {
  return user.role === "ADMIN" ? {} : { members: { some: { userId: user.id } } };
}
