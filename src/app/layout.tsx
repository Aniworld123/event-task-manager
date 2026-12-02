import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Quản lý sự kiện",
    template: "%s · Quản lý sự kiện",
  },
  description:
    "Ứng dụng quản lý công việc cho sự kiện: lập kế hoạch, phân công, theo dõi tiến độ và phân quyền theo vai trò.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="font-sans">{children}</body>
    </html>
  );
}
