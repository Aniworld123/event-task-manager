import Link from "next/link";

/**
 * Trang 404 được render tĩnh nên không đọc được cookie ngôn ngữ.
 * Vì vậy hiển thị song song cả hai ngôn ngữ.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-orange-50/40 px-4">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-orange-600">404</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Không tìm thấy trang · Page not found
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Trang bạn tìm không tồn tại hoặc đã bị chuyển đi. The page you are looking for does not
          exist or has moved.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
        >
          Về bảng điều khiển · Back to dashboard
        </Link>
      </div>
    </div>
  );
}
