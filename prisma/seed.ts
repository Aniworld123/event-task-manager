/**
 * Tạo dữ liệu mẫu cho môi trường phát triển.
 * Chạy bằng: npm run db:seed  (hoặc tự động khi chạy `prisma migrate reset`)
 *
 * Script chỉ tạo dữ liệu khi bảng User còn trống, nên chạy nhiều lần vẫn an toàn.
 */
import {
  PrismaClient,
  type EventStatus,
  type MemberRole,
  type TaskPriority,
  type TaskStatus,
  type User,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/** Ngày cách hôm nay `days` ngày, luôn ở mốc 00:00 UTC. */
function addDays(days: number): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

interface SeedTask {
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** Số ngày so với hôm nay. Bỏ trống = không có hạn chót. */
  due?: number;
  assignee?: User;
}

interface SeedEvent {
  name: string;
  description: string;
  location: string;
  start: number;
  end: number;
  status: EventStatus;
  budget: number;
  color: string;
  members: [User, MemberRole][];
  tasks: SeedTask[];
}

async function main() {
  if ((await prisma.user.count()) > 0) {
    console.log("Cơ sở dữ liệu đã có dữ liệu, bỏ qua seed.");
    return;
  }

  const passwordHash = await bcrypt.hash("123456", 10);

  const [admin, manager, member, logistics] = await Promise.all([
    prisma.user.create({
      data: {
        name: "Nguyễn Minh Quản Trị",
        email: "admin@eventtask.vn",
        passwordHash,
        role: "ADMIN",
      },
    }),
    prisma.user.create({
      data: {
        name: "Trần Thị Quản Lý",
        email: "manager@eventtask.vn",
        passwordHash,
        role: "MEMBER",
      },
    }),
    prisma.user.create({
      data: {
        name: "Lê Văn Thành Viên",
        email: "member@eventtask.vn",
        passwordHash,
        role: "MEMBER",
      },
    }),
    prisma.user.create({
      data: {
        name: "Phạm Thị Hậu Cần",
        email: "logistics@eventtask.vn",
        passwordHash,
        role: "MEMBER",
      },
    }),
  ]);

  const events: SeedEvent[] = [
    {
      name: "Hội thảo AI & Dữ liệu 2026",
      description:
        "Hội thảo chuyên đề về ứng dụng trí tuệ nhân tạo và phân tích dữ liệu trong doanh nghiệp. Dự kiến 300 khách tham dự, gồm 8 phiên trình bày và 1 phiên thảo luận.",
      location: "Trung tâm hội nghị Quốc gia, Hà Nội",
      start: 20,
      end: 21,
      status: "ACTIVE",
      budget: 450_000_000,
      color: "#ea580c",
      members: [
        [admin, "MANAGER"],
        [manager, "MANAGER"],
        [member, "MEMBER"],
        [logistics, "MEMBER"],
      ],
      tasks: [
        {
          title: "Chốt địa điểm và ký hợp đồng thuê hội trường",
          description: "Đã đặt cọc 30%. Cần giữ bản hợp đồng gốc trong thư mục chung.",
          status: "DONE",
          priority: "HIGH",
          due: -10,
          assignee: manager,
        },
        {
          title: "Xây dựng kịch bản chương trình",
          description: "Thời lượng 8 tiếng, chia thành 3 phiên chính.",
          status: "DONE",
          priority: "HIGH",
          due: -5,
          assignee: member,
        },
        {
          title: "Thiết kế poster và trang đăng ký",
          description: "Poster 3 ngôn ngữ: Việt, Anh, Nhật. Kích thước A2 và banner web.",
          status: "IN_PROGRESS",
          priority: "HIGH",
          due: 3,
          assignee: member,
        },
        {
          title: "Liên hệ và xác nhận diễn giả",
          description: "Còn 2 diễn giả chưa phản hồi. Cần gọi điện trực tiếp.",
          status: "IN_PROGRESS",
          priority: "URGENT",
          due: 2,
          assignee: manager,
        },
        {
          title: "Gửi email nhắc lịch cho người tham dự",
          status: "TODO",
          priority: "HIGH",
          due: -1,
          assignee: manager,
        },
        {
          title: "Tổng hợp danh sách đăng ký",
          description: "Xuất file Excel, phân nhóm theo doanh nghiệp.",
          status: "REVIEW",
          priority: "MEDIUM",
          due: 1,
          assignee: manager,
        },
        {
          title: "In vé QR và tài liệu hội thảo",
          status: "REVIEW",
          priority: "HIGH",
          due: 5,
          assignee: member,
        },
        {
          title: "Đặt suất ăn trưa cho khách mời",
          description: "Thực đơn chay chiếm 15%.",
          status: "TODO",
          priority: "MEDIUM",
          due: 10,
          assignee: logistics,
        },
        {
          title: "Chuẩn bị quà tặng cho diễn giả",
          status: "TODO",
          priority: "LOW",
          due: 15,
        },
        {
          title: "Kiểm tra hệ thống âm thanh, ánh sáng",
          description: "Chạy thử toàn bộ kịch bản một ngày trước sự kiện.",
          status: "TODO",
          priority: "MEDIUM",
          due: 17,
          assignee: logistics,
        },
      ],
    },
    {
      name: "Đêm nhạc hội Mùa Hè",
      description: "Chương trình âm nhạc ngoài trời dành cho khách hàng trẻ, quy mô 1.500 người.",
      location: "Công viên bờ sông Sài Gòn",
      start: 60,
      end: 60,
      status: "PLANNING",
      budget: 1_200_000_000,
      color: "#db2777",
      members: [
        [manager, "MANAGER"],
        [admin, "MANAGER"],
        [member, "MEMBER"],
      ],
      tasks: [
        {
          title: "Lên ý tưởng và chủ đề chương trình",
          status: "DONE",
          priority: "HIGH",
          due: -7,
          assignee: manager,
        },
        {
          title: "Lập dự toán ngân sách chi tiết",
          status: "IN_PROGRESS",
          priority: "HIGH",
          due: 7,
          assignee: manager,
        },
        {
          title: "Tìm nhà tài trợ",
          description: "Mục tiêu 3 nhà tài trợ kim cương.",
          status: "TODO",
          priority: "HIGH",
          due: 20,
          assignee: admin,
        },
        {
          title: "Ký hợp đồng với nghệ sĩ",
          status: "TODO",
          priority: "URGENT",
          due: 30,
          assignee: manager,
        },
        {
          title: "Thiết kế sân khấu",
          status: "TODO",
          priority: "MEDIUM",
          due: 40,
          assignee: member,
        },
      ],
    },
    {
      name: "Ngày hội Việc làm CNTT",
      description: "Kết nối sinh viên năm cuối với các doanh nghiệp phần mềm.",
      location: "Đại học Bách Khoa",
      start: 90,
      end: 90,
      status: "PLANNING",
      budget: 180_000_000,
      color: "#0891b2",
      members: [
        [admin, "MANAGER"],
        [logistics, "MEMBER"],
      ],
      tasks: [
        {
          title: "Khảo sát nhu cầu doanh nghiệp",
          status: "DONE",
          priority: "MEDIUM",
          due: -3,
          assignee: admin,
        },
        {
          title: "Mời doanh nghiệp tham gia",
          status: "IN_PROGRESS",
          priority: "HIGH",
          due: 14,
          assignee: admin,
        },
        {
          title: "Chuẩn bị khu vực phỏng vấn",
          status: "TODO",
          priority: "MEDIUM",
          due: 60,
          assignee: logistics,
        },
      ],
    },
    {
      name: "Họp mặt cuối năm công ty",
      description: "Tiệc tất niên và tổng kết hoạt động kinh doanh.",
      location: "Khách sạn Majestic",
      start: -40,
      end: -40,
      status: "COMPLETED",
      budget: 95_000_000,
      color: "#16a34a",
      members: [
        [admin, "MANAGER"],
        [manager, "MANAGER"],
        [member, "MEMBER"],
        [logistics, "MEMBER"],
      ],
      tasks: [
        {
          title: "Chốt thực đơn tiệc",
          status: "DONE",
          priority: "MEDIUM",
          due: -50,
          assignee: logistics,
        },
        {
          title: "Chuẩn bị bài phát biểu tổng kết",
          status: "DONE",
          priority: "HIGH",
          due: -45,
          assignee: admin,
        },
        {
          title: "Trao giải nhân viên xuất sắc",
          status: "DONE",
          priority: "MEDIUM",
          due: -41,
          assignee: manager,
        },
      ],
    },
  ];

  const taskByTitle = new Map<string, { id: string; eventId: string }>();

  for (const seed of events) {
    const event = await prisma.event.create({
      data: {
        name: seed.name,
        description: seed.description,
        location: seed.location,
        startDate: addDays(seed.start),
        endDate: addDays(seed.end),
        status: seed.status,
        budget: seed.budget,
        color: seed.color,
        createdById: admin.id,
        members: {
          create: seed.members.map(([user, role]) => ({ userId: user.id, role })),
        },
      },
    });

    await prisma.activity.create({
      data: {
        eventId: event.id,
        userId: admin.id,
        action: "EVENT_CREATED",
        meta: JSON.stringify({ eventName: event.name }),
      },
    });

    for (const t of seed.tasks) {
      const task = await prisma.task.create({
        data: {
          eventId: event.id,
          title: t.title,
          description: t.description,
          status: t.status,
          priority: t.priority,
          dueDate: t.due !== undefined ? addDays(t.due) : null,
          assigneeId: t.assignee?.id ?? null,
          createdById: admin.id,
        },
      });

      taskByTitle.set(task.title, { id: task.id, eventId: event.id });

      await prisma.activity.create({
        data: {
          eventId: event.id,
          taskId: task.id,
          userId: t.assignee?.id ?? admin.id,
          action: "TASK_CREATED",
          meta: JSON.stringify({ taskTitle: task.title }),
        },
      });
    }
  }

  const comments: { taskTitle: string; user: User; content: string }[] = [
    {
      taskTitle: "Thiết kế poster và trang đăng ký",
      user: member,
      content: "Em đã gửi bản nháp đầu tiên, anh chị xem giúp em ở thư mục Thiết kế nhé.",
    },
    {
      taskTitle: "Thiết kế poster và trang đăng ký",
      user: manager,
      content: "Nhìn ổn rồi. Chỉ cần chỉnh lại màu chữ cho dễ đọc trên nền sáng.",
    },
    {
      taskTitle: "Liên hệ và xác nhận diễn giả",
      user: manager,
      content: "Diễn giả thứ nhất đã xác nhận. Đang chờ phản hồi của 2 người còn lại.",
    },
  ];

  for (const c of comments) {
    const task = taskByTitle.get(c.taskTitle);
    if (!task) continue;

    await prisma.comment.create({
      data: { taskId: task.id, userId: c.user.id, content: c.content },
    });

    await prisma.activity.create({
      data: {
        eventId: task.eventId,
        taskId: task.id,
        userId: c.user.id,
        action: "COMMENT_ADDED",
        meta: JSON.stringify({ taskTitle: c.taskTitle }),
      },
    });
  }

  console.log("Đã tạo dữ liệu mẫu:");
  console.log("  - 4 người dùng (mật khẩu: 123456)");
  console.log("  - 4 sự kiện, 21 công việc, 3 bình luận");
}

main()
  .catch((err) => {
    console.error("Seed thất bại:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
