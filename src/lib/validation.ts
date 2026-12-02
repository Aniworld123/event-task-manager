import { z } from "zod";

const dateString = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ");

export const loginSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự").max(80, "Họ tên tối đa 80 ký tự"),
  email: z.string().trim().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(100, "Mật khẩu quá dài"),
});

const eventStatus = z.enum(["PLANNING", "ACTIVE", "COMPLETED", "CANCELLED"]);
const memberRole = z.enum(["MANAGER", "MEMBER"]);
const taskStatus = z.enum(["TODO", "IN_PROGRESS", "REVIEW", "DONE"]);
const taskPriority = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);
const globalRole = z.enum(["ADMIN", "MEMBER"]);

export const eventCreateSchema = z.object({
  name: z.string().trim().min(2, "Tên sự kiện tối thiểu 2 ký tự").max(150, "Tên sự kiện tối đa 150 ký tự"),
  description: z.string().trim().max(2000, "Mô tả tối đa 2000 ký tự").nullable().optional(),
  location: z.string().trim().max(200, "Địa điểm tối đa 200 ký tự").nullable().optional(),
  startDate: dateString.nullable().optional(),
  endDate: dateString.nullable().optional(),
  status: eventStatus.optional(),
  budget: z.number().int("Ngân sách phải là số nguyên").min(0, "Ngân sách không được âm").nullable().optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Màu không hợp lệ").optional(),
});

export const eventUpdateSchema = eventCreateSchema.partial();

export const taskCreateSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tên công việc").max(200, "Tên công việc tối đa 200 ký tự"),
  description: z.string().trim().max(4000, "Mô tả tối đa 4000 ký tự").nullable().optional(),
  status: taskStatus.optional(),
  priority: taskPriority.optional(),
  dueDate: dateString.nullable().optional(),
  assigneeId: z.string().trim().min(1).nullable().optional(),
});

export const taskUpdateSchema = taskCreateSchema.partial();

/** Thành viên (không phải quản lý) chỉ được đổi trạng thái công việc của mình. */
export const taskMemberUpdateSchema = z.object({
  status: taskStatus,
});

export const memberAddSchema = z.object({
  userId: z.string().trim().min(1, "Thiếu người dùng"),
  role: memberRole.default("MEMBER"),
});

export const memberUpdateSchema = z.object({
  role: memberRole,
});

export const commentCreateSchema = z.object({
  content: z.string().trim().min(1, "Nội dung bình luận không được để trống").max(2000, "Bình luận tối đa 2000 ký tự"),
});

export const userCreateSchema = z.object({
  name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự").max(80, "Họ tên tối đa 80 ký tự"),
  email: z.string().trim().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(100, "Mật khẩu quá dài"),
  role: globalRole.default("MEMBER"),
});

export const userUpdateSchema = z.object({
  name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự").max(80, "Họ tên tối đa 80 ký tự").optional(),
  role: globalRole.optional(),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(100, "Mật khẩu quá dài").optional(),
});
