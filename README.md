# Quản lý sự kiện (Event Task Manager)

Ứng dụng web giúp quản lý **công việc của một sự kiện**: lập kế hoạch, chia việc cho thành viên, theo dõi tiến độ trên bảng Kanban và phân quyền theo vai trò.

- Giao diện **song ngữ Việt / Anh**, chuyển đổi bằng nút VI/EN ở thanh bên và trang đăng nhập.
- Tông màu **cam – trắng**.
- Một repo duy nhất gồm cả frontend, backend và cơ sở dữ liệu (SQLite mặc định).

> English version: [README.en.md](./README.en.md)

## Tính năng

- **Sự kiện**: tạo, sửa, xóa; trạng thái (lên kế hoạch, đang diễn ra, hoàn thành, đã hủy); ngày bắt đầu/kết thúc, địa điểm, ngân sách, màu nhận diện.
- **Công việc**: bảng Kanban 4 cột (Cần làm, Đang làm, Chờ duyệt, Hoàn thành) hỗ trợ kéo thả; chế độ danh sách; lọc theo trạng thái, độ ưu tiên, người phụ trách và từ khóa.
- **Phân công & hạn chót**: mỗi việc có người phụ trách, hạn chót, độ ưu tiên; tự động cảnh báo việc quá hạn.
- **Phân quyền 3 cấp**: quản trị viên toàn hệ thống, quản lý sự kiện, thành viên sự kiện.
- **Thành viên**: thêm người dùng vào sự kiện, đổi vai trò, xóa thành viên (tự động bỏ gán công việc của họ).
- **Trao đổi**: bình luận trong từng công việc.
- **Nhật ký hoạt động**: ghi lại các thay đổi quan trọng trong sự kiện; nội dung được dịch theo ngôn ngữ đang chọn.
- **Quản lý người dùng** (dành cho quản trị viên): tạo tài khoản, đổi vai trò, xóa tài khoản.
- **Xác thực**: đăng ký, đăng nhập bằng email/mật khẩu; phiên lưu bằng cookie `httpOnly` ký JWT.

## Song ngữ

- Toàn bộ chữ trên giao diện, thông báo lỗi và nhật ký hoạt động có hai ngôn ngữ: tiếng Việt (mặc định) và tiếng Anh.
- Ngôn ngữ được lưu trong cookie `etm_lang` (`vi` hoặc `en`) nên trang render trên server đã đúng ngôn ngữ, không bị nhấp nháy khi tải.
- Từ điển nằm trong [`src/lib/i18n.ts`](./src/lib/i18n.ts). Thêm ngôn ngữ mới: bổ sung một bản dịch có cùng bộ khóa và thêm mã ngôn ngữ vào `LOCALES`.
- Nội dung do người dùng nhập (tên sự kiện, công việc, bình luận) không được dịch.

## Công nghệ

| Thành phần | Công nghệ |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19 |
| Ngôn ngữ | TypeScript |
| Giao diện | Tailwind CSS 3, lucide-react |
| Cơ sở dữ liệu | SQLite qua Prisma ORM 6 |
| Xác thực | jose (JWT), bcryptjs |
| Kiểm tra dữ liệu | Zod |
| Đa ngôn ngữ | Từ điển tự viết + React Context (không dùng thư viện ngoài) |

## Yêu cầu

- Node.js **>= 20**
- npm

## Cài đặt và chạy

```bash
# 1. Cài thư viện
npm install

# 2. Tạo file biến môi trường
cp .env.example .env
# Mở .env và thay AUTH_SECRET bằng chuỗi ngẫu nhiên:
#   openssl rand -hex 32

# 3. Tạo bảng trong cơ sở dữ liệu
npx prisma migrate deploy

# 4. (Tùy chọn) Tạo dữ liệu mẫu
npm run db:seed

# 5. Chạy môi trường phát triển
npm run dev
```

Mở trình duyệt tại <http://localhost:3000>.

> Có thể gộp bước 1, 3, 4 bằng lệnh `npm run setup` (cần có sẵn file `.env`).

### Tài khoản mẫu

Sau khi chạy `npm run db:seed`:

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Quản trị viên | `admin@eventtask.vn` | `123456` |
| Quản lý sự kiện | `manager@eventtask.vn` | `123456` |
| Thành viên | `member@eventtask.vn` | `123456` |
| Thành viên | `logistics@eventtask.vn` | `123456` |

Nếu không chạy seed, người **đầu tiên đăng ký** sẽ trở thành quản trị viên.

## Phân quyền

| Hành động | Quản trị viên (ADMIN) | Quản lý sự kiện (MANAGER) | Thành viên (MEMBER) | Người ngoài sự kiện |
| --- | :---: | :---: | :---: | :---: |
| Xem sự kiện | Tất cả | Sự kiện mình tham gia | Sự kiện mình tham gia | Không |
| Tạo sự kiện | Có | Có | Có | — |
| Sửa, xóa sự kiện | Có | Có | Không | Không |
| Thêm, xóa thành viên, đổi vai trò | Có | Có | Không | Không |
| Tạo, sửa, xóa công việc | Có | Có | Không | Không |
| Đổi trạng thái công việc | Mọi công việc | Mọi công việc | Chỉ việc được gán cho mình | Không |
| Bình luận | Có | Có | Có | Không |
| Xóa bình luận | Mọi bình luận | Mọi bình luận | Chỉ bình luận của mình | Không |
| Quản lý người dùng | Có | Không | Không | Không |

Quy tắc bảo vệ: mỗi sự kiện luôn còn ít nhất một quản lý; hệ thống luôn còn ít nhất một quản trị viên.

## Cấu trúc thư mục

```
.
├── prisma/
│   ├── schema.prisma          # Mô hình dữ liệu
│   ├── migrations/            # Lịch sử thay đổi bảng
│   └── seed.ts                # Dữ liệu mẫu
├── src/
│   ├── app/                   # Trang (App Router) và API route
│   │   ├── api/               # REST API: auth, events, tasks, users
│   │   ├── admin/users/       # Trang quản lý người dùng
│   │   ├── dashboard/         # Bảng điều khiển
│   │   ├── events/            # Danh sách và chi tiết sự kiện
│   │   ├── login/, register/  # Xác thực
│   │   └── layout.tsx, page.tsx, globals.css
│   ├── components/            # Component giao diện (client)
│   ├── lib/                   # Logic dùng chung: i18n, auth, phân quyền, validation, serializer
│   └── types.ts               # Kiểu dữ liệu dùng chung
├── .env.example
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

## API chính

| Method | Đường dẫn | Mô tả |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Xác thực |
| GET | `/api/auth/me` | Thông tin người dùng hiện tại |
| GET, POST | `/api/events` | Danh sách, tạo sự kiện |
| GET, PATCH, DELETE | `/api/events/:id` | Chi tiết, sửa, xóa sự kiện |
| GET, POST | `/api/events/:id/tasks` | Danh sách, tạo công việc |
| GET, POST | `/api/events/:id/members` | Danh sách, thêm thành viên |
| PATCH, DELETE | `/api/events/:id/members/:userId` | Đổi vai trò, xóa thành viên |
| GET | `/api/events/:id/activities` | Nhật ký hoạt động |
| GET, PATCH, DELETE | `/api/tasks/:id` | Chi tiết, sửa, xóa công việc |
| POST | `/api/tasks/:id/comments` | Thêm bình luận |
| DELETE | `/api/tasks/:id/comments/:commentId` | Xóa bình luận |
| GET, POST | `/api/users` | Danh sách, tạo người dùng (ADMIN) |
| PATCH, DELETE | `/api/users/:id` | Sửa, xóa người dùng (ADMIN) |

Mọi response lỗi đều có dạng `{ "error": "thông báo theo ngôn ngữ đang chọn", "code": "mã lỗi" }`.

## Scripts

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Chạy môi trường phát triển |
| `npm run build` | Build bản production |
| `npm run start` | Chạy bản production |
| `npm run db:migrate` | Tạo migration mới khi sửa `schema.prisma` |
| `npm run db:deploy` | Áp dụng migration (dùng khi triển khai) |
| `npm run db:seed` | Tạo dữ liệu mẫu |
| `npm run db:reset` | Xóa sạch dữ liệu, áp dụng lại migration và seed |
| `npm run setup` | Cài thư viện, tạo bảng và seed |

## Triển khai

1. Đặt biến môi trường:
   - `DATABASE_URL`: mặc định `file:./dev.db`. Khi triển khai thật nên chuyển sang PostgreSQL: đổi `provider` trong `prisma/schema.prisma` thành `postgresql`, đặt `DATABASE_URL` trỏ tới cơ sở dữ liệu, rồi chạy `npx prisma migrate dev` để tạo migration mới.
   - `AUTH_SECRET`: chuỗi ngẫu nhiên tối thiểu 32 ký tự.
   - `COOKIE_SECURE=true` nếu chạy sau HTTPS.
2. Chạy `npm ci && npx prisma migrate deploy && npm run build`, sau đó `npm run start`.

## Giấy phép

[MIT](./LICENSE)
