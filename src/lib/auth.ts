import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api-server";
import type { SessionUser } from "@/types";

export const SESSION_COOKIE = "etm_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 ngày

let warnedAboutSecret = false;

function getSecret(): Uint8Array {
  const raw = process.env.AUTH_SECRET;
  if (!raw || raw.length < 32) {
    if (!warnedAboutSecret) {
      console.warn(
        "[auth] AUTH_SECRET chưa được cấu hình hoặc ngắn hơn 32 ký tự. Đang dùng khóa mặc định, chỉ nên dùng khi phát triển."
      );
      warnedAboutSecret = true;
    }
    return new TextEncoder().encode("dev-insecure-secret-change-me-please-0000");
  }
  return new TextEncoder().encode(raw);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({ name: user.name, email: user.email, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

async function verifySessionToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

/** Lấy người dùng hiện tại từ cookie phiên. Luôn đọc lại DB để role luôn mới. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const userId = await verifySessionToken(token);
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true },
  });

  return user;
}

/** Giống getSessionUser nhưng ném lỗi 401 nếu chưa đăng nhập (dùng trong API). */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new ApiError(401, "Bạn cần đăng nhập để tiếp tục");
  return user;
}

export async function setSessionCookie(token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
    // Bật khi triển khai sau HTTPS: COOKIE_SECURE=true
    secure: process.env.COOKIE_SECURE === "true",
  });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
