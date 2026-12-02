import type { Vars } from "@/lib/i18n";

/**
 * Helper gọi API phía trình duyệt. Mọi response lỗi đều được chuẩn hóa thành
 * HttpError để hiển thị lên giao diện.
 */
export class HttpError extends Error {
  status: number;
  /** Thông báo do server trả về (đã được dịch sang ngôn ngữ người dùng). */
  serverMessage: string | null;

  constructor(status: number, serverMessage: string | null) {
    super(serverMessage ?? `HTTP ${status}`);
    this.name = "HttpError";
    this.status = status;
    this.serverMessage = serverMessage;
  }
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: "same-origin",
  });

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data && typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : null;
    throw new HttpError(res.status, message);
  }

  return data as T;
}

type TranslateFn = (key: string, vars?: Vars) => string;

/** Lấy thông báo lỗi thân thiện từ exception. Luôn ưu tiên thông báo từ server. */
export function errorMessage(err: unknown, t?: TranslateFn): string {
  if (err instanceof HttpError) {
    if (err.serverMessage) return err.serverMessage;
    return t ? t("common.requestFailed", { status: err.status }) : `Yêu cầu thất bại (${err.status})`;
  }
  if (t) return t("common.unknownError");
  return err instanceof Error ? err.message : "Đã xảy ra lỗi, vui lòng thử lại";
}
