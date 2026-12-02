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
import { useI18n } from "@/components/I18nProvider";
import { btnGhost, btnPrimary, btnSecondary, inputCls } from "@/components/ui/styles";
import { apiFetch, errorMessage } from "@/lib/api";
import { TASK_PRIORITY_VALUES, TASK_STATUS_ORDER } from "@/lib/constants";
import { eventDateText } from "@/lib/events";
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
  const { t, locale } = useI18n();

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
    return tasks.filter((task) => {
      if (statusFilter !== "ALL" && task.status !== statusFilter) return false;
      if (priorityFilter !== "ALL" && task.priority !== priorityFilter) return false;
      if (assigneeFilter === "ME" && task.assigneeId !== user.id) return false;
      if (assigneeFilter === "UNASSIGNED" && task.assigneeId !== null) return false;
      if (
        assigneeFilter !== "ALL" &&
        assigneeFilter !== "ME" &&
        assigneeFilter !== "UNASSIGNED" &&
        task.assigneeId !== assigneeFilter
      ) {
        return false;
      }
      if (q) {
        const haystack = `${task.title} ${task.description ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, priorityFilter, assigneeFilter, search, user.id]);

  async function handleStatusChange(taskId: string, status: TaskStatus) {
    const current = tasks.find((task) => task.id === taskId);
    if (!current || current.status === status) return;

    const previous = tasks;
    setTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, status } : task)));

    try {
      const res = await apiFetch<{ task: TaskItem }>(`/api/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setTasks((prev) => prev.map((task) => (task.id === taskId ? res.task : task)));
    } catch (err) {
      setTasks(previous);
      showToast("error", errorMessage(err, t));
    }
    void refreshActivities();
  }

  function handleTaskSaved(saved: TaskItem) {
    setTasks((prev) => {
      const exists = prev.some((task) => task.id === saved.id);
      const next = exists
        ? prev.map((task) => (task.id === saved.id ? saved : task))
        : [...prev, saved];
      return sortTasks(next);
    });
    setTaskModal((m) => ({ ...m, task: saved }));
    void refreshActivities();
  }

  function handleTaskDeleted(taskId: string) {
    setTasks((prev) => prev.filter((task) => task.id !== taskId));
    setTaskModal({ open: false, task: null });
    showToast("success", t("eventDetail.taskDeleted"));
    void refreshActivities();
  }

  function handleMembersChanged(members: MemberItem[]) {
    setEvent((prev) => ({ ...prev, members }));

    // Thành viên bị xóa sẽ bị bỏ gán khỏi các công việc của sự kiện.
    const memberIds = new Set(members.map((m) => m.userId));
    setTasks((prev) =>
      prev.map((task) =>
        task.assigneeId && !memberIds.has(task.assigneeId)
          ? { ...task, assigneeId: null, assignee: null }
          : task
      )
    );
    void refreshActivities();
  }

  function handleEventSaved(saved: EventFormValue) {
    setEvent(saved as EventDetail);
    showToast("success", t("eventForm.saved"));
    void refreshActivities();
  }

  async function handleDeleteEvent() {
    setDeletingEvent(true);
    try {
      await apiFetch(`/api/events/${event.id}`, { method: "DELETE" });
      router.push("/events");
      router.refresh();
    } catch (err) {
      showToast("error", errorMessage(err, t));
      setDeletingEvent(false);
    }
  }

  const tabs: { id: Tab; label: string; icon: typeof LayoutGrid; count?: number }[] = [
    { id: "overview", label: t("eventDetail.tab.overview"), icon: LayoutGrid },
    { id: "tasks", label: t("eventDetail.tab.tasks"), icon: Kanban, count: tasks.length },
    {
      id: "members",
      label: t("eventDetail.tab.members"),
      icon: Users,
      count: event.members.length,
    },
    { id: "activity", label: t("eventDetail.tab.activity"), icon: Activity },
  ];

  return (
    <div>
      <Link href="/events" className={btnGhost}>
        <ArrowLeft className="h-4 w-4" />
        {t("nav.eventList")}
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
              {eventDateText(event, locale)}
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
              {t("common.edit")}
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
                  {t("common.confirmDelete")}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteEvent(false)}
                  className={btnSecondary}
                >
                  {t("common.cancel")}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteEvent(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
                {t("common.delete")}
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
                    ? "border-orange-600 text-orange-600"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
                {item.count !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      active ? "bg-orange-50 text-orange-600" : "bg-slate-100 text-slate-500"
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
                  view === "board"
                    ? "bg-orange-50 text-orange-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Kanban className="h-4 w-4" />
                {t("eventDetail.view.board")}
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  view === "list"
                    ? "bg-orange-50 text-orange-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <List className="h-4 w-4" />
                {t("eventDetail.view.list")}
              </button>
            </div>

            {canManage && (
              <button
                type="button"
                onClick={() => setTaskModal({ open: true, task: null })}
                className={btnPrimary}
              >
                <Plus className="h-4 w-4" />
                {t("eventDetail.addTask")}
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
                placeholder={t("eventDetail.searchTasks")}
                className={`${inputCls} pl-9`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "ALL" | TaskStatus)}
              aria-label={t("task.table.status")}
              className={inputCls}
            >
              <option value="ALL">{t("eventDetail.filter.status")}</option>
              {TASK_STATUS_ORDER.map((value) => (
                <option key={value} value={value}>
                  {t(`taskStatus.${value}`)}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as "ALL" | TaskPriority)}
              aria-label={t("task.table.priority")}
              className={inputCls}
            >
              <option value="ALL">{t("eventDetail.filter.priority")}</option>
              {TASK_PRIORITY_VALUES.map((value) => (
                <option key={value} value={value}>
                  {t(`priority.${value}`)}
                </option>
              ))}
            </select>

            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              aria-label={t("task.table.assignee")}
              className={inputCls}
            >
              <option value="ALL">{t("eventDetail.filter.assignee")}</option>
              <option value="ME">{t("eventDetail.filter.mine")}</option>
              <option value="UNASSIGNED">{t("eventDetail.filter.unassigned")}</option>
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
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            {t("eventDetail.activityTitle")}
          </h2>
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
