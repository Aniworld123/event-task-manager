import { NextResponse } from "next/server";
import { ZodError } from "zod";

/** Lỗi có mã trạng thái HTTP, ném ra trong route handler và được bọc bởi apiRoute. */
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export type RouteContext<P> = { params: Promise<P> };

/**
 * Bọc route handler: bắt ApiError / ZodError / lỗi ngoài dự kiến và trả về
 * JSON thống nhất `{ error: string }`.
 */
export function apiRoute<P = Record<string, string>>(
  handler: (req: Request, ctx: RouteContext<P>) => Promise<NextResponse>
) {
  return async (req: Request, ctx: RouteContext<P>): Promise<NextResponse> => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof ApiError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      if (err instanceof ZodError) {
        const first = err.issues[0];
        const message = first?.message || "Dữ liệu không hợp lệ";
        return NextResponse.json({ error: message, issues: err.issues }, { status: 400 });
      }
      console.error("[API error]", err);
      return NextResponse.json({ error: "Đã xảy ra lỗi máy chủ" }, { status: 500 });
    }
  };
}

/** Đọc JSON body, trả về lỗi 400 nếu body không phải JSON. */
export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "Body không phải JSON hợp lệ");
  }
}

/** Chuyển chuỗi yyyy-MM-dd thành Date (UTC 00:00). `undefined` = không gửi, `null` = xóa. */
export function parseDateOnly(value: string | null | undefined, fieldLabel: string): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) {
    throw new ApiError(400, `${fieldLabel} không hợp lệ`);
  }
  return d;
}
