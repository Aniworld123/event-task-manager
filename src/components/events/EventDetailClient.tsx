"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Calendar,
  Kanban,
  LayoutGrid,
  List,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { EventStatusBadge } from "@/components/ui/Badge";
import EventFormModal, { type EventFormValue } from "@/components/events/EventFormModal";
import OverviewPanel from "@/components/events/OverviewPanel";
import TaskBoard from "@/components/tasks/TaskBoard";
import TaskList from "@/components/tasks/TaskList";
import TaskModal from "@/components/tasks/TaskModal";
import MembersPanel from "@/components/members/MembersPanel";
import ActivityFeed from "@/components/activity/ActivityFeed";
import { btnGhost, btnPrimary, btnSecondary, inputCls } from "@/components/ui/styles";
import { apiFetch, errorMessage } from "@/lib/api";
import { TASK_PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { computeStats, sortTasks } from "@/lib/tasks";
import type {
  ActivityItem,
  EventDetail,
  MemberItem,
  SessionUser,
  SimpleUser,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from "@/types";

type Tab = "overview" | "tasks" | "members" | "activity";
type ViewMode = "board" | "list";

interface EventDetailClientProps {
  initialEvent: EventDetail;
  initialTasks: TaskItem[];
  initialActivities: ActivityItem[];
  user: SessionUser;
  allUsers: SimpleUser[];
}

export default function EventDetailClient({
  initialEvent,
  initialTasks,
  initialActivities,
  user,
  allUsers,
}: EventDetailClientProps) {
  const router = useRouter();

  const [event, setEvent] = useState<EventDetail>(initialEvent);
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);
  const [activities, setActivities] = useState<ActivityItem[]>(initialActivities);

  const [tab, setTab] = useState<Tab>("tasks");
  const [view, setView] = useState<ViewMode>("board");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TaskStatus>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | TaskPriority>("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("ALL");

  const [taskModal, setTaskModal] = useState<{ open: boolean; task: TaskItem | null }>({
    open: false,
    task: null,
  });
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [confirmDeleteEvent, setConfirmDeleteEvent] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState(false);
  const [toast, setToast] = useState<{ type: "error" | "success"; message: string } | null>(null);

  const canManage = event.canManage;

  const showToast = useCallback((type: "error" | "success", message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3500);
  }, []);

  const refreshActivities = useCallback(async () => {
    try {
      const res = await apiFetch<{ activities: ActivityItem[] }>(
        `/api/events/${event.id}/activities`
      );
      setActivities(res.activities);
    } catch {
      // Bỏ qua: nhật ký hoạt động không quan trọng bằng thao tác chính.
    }
  }, [event.id]);

  const stats = useMemo(() => computeStats(tasks), [tasks]);
  const eventWithStats = useMemo(() => ({ ...event, stats }), [event, stats]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (priorityFilter !== "ALL" && t.priority !== priorityFilter) return false;
      if (assigneeFilter === "ME" && t.assigneeId !== user.id) return false;
      if (assigneeFilter === "UNASSIGNED" && t.assigneeId !== null) return false;
      if (
        assigneeFilter !== "ALL" &&
        assigneeFilter !== "ME" &&
        assigneeFilter !== "UNASSIGNED" &&
        t.assigneeId !== assigneeFilter
      ) {
        return false;
      }
      if (q) {
        const haystack = `${t.title} ${t.description ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, priorityFilter, assigneeFilter, search, user.id]);

  async function handleStatusChange(taskId: string, status: TaskStatus) {
    const current = tasks.find((t) => t.id === taskId);
    if (!current || current.status === status) return;

    const previous = tasks;
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));

    try {
      const res = await apiFetch<{ task: TaskItem }>(`/api/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? res.task : t)));
    } catch (err) {
      setTasks(previous);
      showToast("error", errorMessage(err));
    }
    void refreshActivities();
  }

  function handleTaskSaved(saved: TaskItem) {
    setTasks((prev) => {
      const exists = prev.some((t) => t.id === saved.id);
      const next = exists ? prev.map((t) => (t.id === saved.id ? saved : t)) : [...prev, saved];
      return sortTasks(next);
    });
    setTaskModal((m) => ({ ...m, task: saved }));
    void refreshActivities();
  }

  function handleTaskDeleted(taskId: string) {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    setTaskModal({ open: false, task: null });
    showToast("success", "Đã xóa công việc");
    void refreshActivities();
  }

  function handleMembersChanged(members: MemberItem[]) {
    setEvent((prev) => ({ ...prev, members }));

    // Thành viên bị xóa sẽ bị bỏ gán khỏi các công việc của sự kiện.
    const memberIds = new Set(members.map((m) => m.userId));
    setTasks((prev) =>
      prev.map((t) =>
        t.assigneeId && !memberIds.has(t.assigneeId) ? { ...t, assigneeId: null, assignee: null } : t
      )
    );
    void refreshActivities();
  }

  function handleEventSaved(saved: EventFormValue) {
    setEvent(saved as EventDetail);
    showToast("success", "Đã lưu thông tin sự kiện");
    void refreshActivities();
  }

  async function handleDeleteEvent() {
    setDeletingEvent(true);
    try {
      await apiFetch(`/api/events/${event.id}`, { method: "DELETE" });
      router.push("/events");
      router.refresh();
    } catch (err) {
      showToast("error", errorMessage(err));
      setDeletingEvent(false);
    }
  }

  const dateText = event.startDate
    ? event.endDate && event.endDate !== event.startDate
      ? `${formatDate(event.startDate)} – ${formatDate(event.endDate)}`
      : formatDate(event.startDate)
    : "Chưa xác định";

  const tabs: { id: Tab; label: string; icon: typeof LayoutGrid; count?: number }[] = [
    { id: "overview", label: "Tổng quan", icon: LayoutGrid },
    { id: "tasks", label: "Công việc", icon: Kanban, count: tasks.length },
    { id: "members", label: "Thành viên", icon: Users, count: event.members.length },
    { id: "activity", label: "Hoạt động", icon: Activity },
  ];

  return (
    <div>
      <Link href="/events" className={btnGhost}>
        <ArrowLeft className="h-4 w-4" />
        Danh sách sự kiện
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className="h-4 w-4 shrink-0 rounded-full"
              style={{ backgroundColor: event.color }}
            />
            <h1 className="text-2xl font-bold text-slate-900">{event.name}</h1>
            <EventStatusBadge status={event.status} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {dateText}
            </span>
            {event.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {event.location}
              </span>
            )}
          </div>
        </div>

        {canManage && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setEventModalOpen(true)} className={btnSecondary}>
              <Pencil className="h-4 w-4" />
              Chỉnh sửa
            </button>
            {confirmDeleteEvent ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDeleteEvent}
                  disabled={deletingEvent}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700 disabled:opacity-60"
                >
                  {deletingEvent && <Loader2 className="h-4 w-4 animate-spin" />}
                  Xác nhận xóa
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteEvent(false)}
                  className={btnSecondary}
                >
                  Hủy
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteEvent(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
                Xóa
              </button>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 mb-6 border-b border-slate-200">
        <nav className="-mb-px flex gap-1 overflow-x-auto">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
                {item.count !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      active ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {tab === "overview" && (
        <OverviewPanel
          event={eventWithStats}
          tasks={tasks}
          onOpenTask={(task) => setTaskModal({ open: true, task })}
        />
      )}

      {tab === "tasks" && (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setView("board")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  view === "board" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Kanban className="h-4 w-4" />
                Bảng
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  view === "list" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <List className="h-4 w-4" />
                Danh sách
              </button>
            </div>

            {canManage && (
              <button
                type="button"
                onClick={() => setTaskModal({ open: true, task: null })}
                className={btnPrimary}
              >
                <Plus className="h-4 w-4" />
                Thêm công việc
              </button>
            )}
          </div>

          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm công việc..."
                className={`${inputCls} pl-9`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "ALL" | TaskStatus)}
              aria-label="Lọc theo trạng thái"
              className={inputCls}
            >
              <option value="ALL">Mọi trạng thái</option>
              {TASK_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as "ALL" | TaskPriority)}
              aria-label="Lọc theo độ ưu tiên"
              className={inputCls}
            >
              <option value="ALL">Mọi độ ưu tiên</option>
              {TASK_PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              aria-label="Lọc theo người phụ trách"
              className={inputCls}
            >
              <option value="ALL">Mọi người phụ trách</option>
              <option value="ME">Của tôi</option>
              <option value="UNASSIGNED">Chưa gán</option>
              {event.members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          {view === "board" ? (
            <TaskBoard
              tasks={filteredTasks}
              canManage={canManage}
              currentUserId={user.id}
              onStatusChange={handleStatusChange}
              onSelect={(task) => setTaskModal({ open: true, task })}
            />
          ) : (
            <TaskList
              tasks={filteredTasks}
              canManage={canManage}
              currentUserId={user.id}
              onStatusChange={handleStatusChange}
              onSelect={(task) => setTaskModal({ open: true, task })}
            />
          )}
        </div>
      )}

      {tab === "members" && (
        <MembersPanel
          eventId={event.id}
          members={event.members}
          canManage={canManage}
          currentUserId={user.id}
          allUsers={allUsers}
          onChanged={handleMembersChanged}
          onError={(message) => showToast("error", message)}
        />
      )}

      {tab === "activity" && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Nhật ký hoạt động</h2>
          <ActivityFeed activities={activities} />
        </div>
      )}

      <TaskModal
        open={taskModal.open}
        onClose={() => setTaskModal({ open: false, task: null })}
        eventId={event.id}
        members={event.members}
        task={taskModal.task}
        canManage={canManage}
        currentUserId={user.id}
        onSaved={handleTaskSaved}
        onDeleted={handleTaskDeleted}
      />

      <EventFormModal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        initial={event}
        onSaved={handleEventSaved}
      />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.type === "error" ? "bg-rose-600" : "bg-emerald-600"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
