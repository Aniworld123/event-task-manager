import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { hasTranslation, translate } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";

export type ErrorVars = Record<string, string | number>;

/**
 * Lỗi có mã trạng thái HTTP. `code` là khóa trong từ điển song ngữ nên thông báo
 * trả về client luôn đúng ngôn ngữ người dùng đang chọn.
 */
export class ApiError extends Error {
  status: number;
  code: string;
  vars?: ErrorVars;

  constructor(status: number, code: string, vars?: ErrorVars) {
    super(code);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.vars = vars;
  }
}

export type RouteContext<P> = { params: Promise<P> };

/**
 * Bọc route handler: bắt ApiError / ZodError / lỗi ngoài dự kiến và trả về
 * JSON thống nhất `{ error: string, code: string }`.
 */
export function apiRoute<P = Record<string, string>>(
  handler: (req: Request, ctx: RouteContext<P>) => Promise<NextResponse>
) {
  return async (req: Request, ctx: RouteContext<P>): Promise<NextResponse> => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      const locale = await getLocale();

      if (err instanceof ApiError) {
        return NextResponse.json(
          { error: translate(locale, err.code, err.vars), code: err.code },
          { status: err.status }
        );
      }

      if (err instanceof ZodError) {
        const first = err.issues[0];
        const code =
          first && hasTranslation(first.message) ? first.message : "common.invalidData";
        return NextResponse.json(
          { error: translate(locale, code), code },
          { status: 400 }
        );
      }

      console.error("[API error]", err);
      return NextResponse.json(
        { error: translate(locale, "common.serverError"), code: "common.serverError" },
        { status: 500 }
      );
    }
  };
}

/** Đọc JSON body, trả về lỗi 400 nếu body không phải JSON. */
export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "common.invalidJson");
  }
}

/**
 * Chuyển chuỗi yyyy-MM-dd thành Date (UTC 00:00).
 * `undefined` = không gửi, `null` = xóa. `errorCode` là khóa thông báo khi ngày sai.
 */
export function parseDateOnly(
  value: string | null | undefined,
  errorCode: string
): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) {
    throw new ApiError(400, errorCode);
  }
  return d;
}
