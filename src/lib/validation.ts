import { z } from "zod";

/**
 * Thông báo lỗi trong schema là khóa của từ điển song ngữ (`validation.*`).
 * `apiRoute` sẽ dịch sang ngôn ngữ người dùng khi trả về response.
 */
const dateString = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "validation.date");

const nameField = z
  .string()
  .trim()
  .min(2, "validation.nameMin")
  .max(80, "validation.nameMax");

const emailField = z.string().trim().email("validation.email");

const passwordField = z
  .string()
  .min(6, "validation.passwordMin")
  .max(100, "validation.passwordMax");

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "validation.passwordRequired"),
});

export const registerSchema = z.object({
  name: nameField,
  email: emailField,
  password: passwordField,
});

const eventStatus = z.enum(["PLANNING", "ACTIVE", "COMPLETED", "CANCELLED"]);
const memberRole = z.enum(["MANAGER", "MEMBER"]);
const taskStatus = z.enum(["TODO", "IN_PROGRESS", "REVIEW", "DONE"]);
const taskPriority = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);
const globalRole = z.enum(["ADMIN", "MEMBER"]);

export const eventCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "validation.eventNameMin")
    .max(150, "validation.eventNameMax"),
  description: z.string().trim().max(2000, "validation.descriptionMax").nullable().optional(),
  location: z.string().trim().max(200, "validation.locationMax").nullable().optional(),
  startDate: dateString.nullable().optional(),
  endDate: dateString.nullable().optional(),
  status: eventStatus.optional(),
  budget: z
    .number({ invalid_type_error: "validation.budgetInt" })
    .int("validation.budgetInt")
    .min(0, "validation.budgetMin")
    .nullable()
    .optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "validation.color").optional(),
});

export const eventUpdateSchema = eventCreateSchema.partial();

export const taskCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "validation.taskTitleRequired")
    .max(200, "validation.taskTitleMax"),
  description: z.string().trim().max(4000, "validation.taskDescriptionMax").nullable().optional(),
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
  userId: z.string().trim().min(1, "validation.userRequired"),
  role: memberRole.default("MEMBER"),
});

export const memberUpdateSchema = z.object({
  role: memberRole,
});

export const commentCreateSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "validation.commentRequired")
    .max(2000, "validation.commentMax"),
});

export const userCreateSchema = z.object({
  name: nameField,
  email: emailField,
  password: passwordField,
  role: globalRole.default("MEMBER"),
});

export const userUpdateSchema = z.object({
  name: nameField.optional(),
  role: globalRole.optional(),
  password: passwordField.optional(),
});
