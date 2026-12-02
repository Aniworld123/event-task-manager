"use client";

import { useEffect, useState } from "react";
import { Loader2, Send, Trash2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Avatar from "@/components/ui/Avatar";
import { PriorityBadge } from "@/components/ui/Badge";
import { useI18n } from "@/components/I18nProvider";
import { btnDanger, btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/ui/styles";
import { apiFetch, errorMessage } from "@/lib/api";
import { TASK_PRIORITY_VALUES, TASK_STATUS_ORDER } from "@/lib/constants";
import { formatDate, formatDateTime, toDateInput } from "@/lib/format";
import type { CommentItem, MemberItem, TaskItem, TaskPriority, TaskStatus } from "@/types";

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  members: MemberItem[];
  task: TaskItem | null;
  canManage: boolean;
  currentUserId: string;
  onSaved: (task: TaskItem) => void;
  onDeleted: (taskId: string) => void;
}

export default function TaskModal({
  open,
  onClose,
  eventId,
  members,
  task,
  canManage,
  currentUserId,
  onSaved,
  onDeleted,
}: TaskModalProps) {
  const { t, locale } = useI18n();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [assigneeId, setAssigneeId] = useState("");

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentSending, setCommentSending] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const taskId = task?.id ?? null;
  const isNew = taskId === null;
  const canChangeStatus = canManage || task?.assigneeId === currentUserId;

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? "");
    setDescription(task?.description ?? "");
    setStatus(task?.status ?? "TODO");
    setPriority(task?.priority ?? "MEDIUM");
    setDueDate(toDateInput(task?.dueDate));
    setAssigneeId(task?.assigneeId ?? "");
    setError("");
    setSavedNotice(false);
    setConfirmDelete(false);
    setCommentText("");
    setComments([]);

    if (!taskId) return;

    let cancelled = false;
    setCommentsLoading(true);
    apiFetch<{ task: TaskItem; comments: CommentItem[] }>(`/api/tasks/${taskId}`)
      .then((res) => {
        if (!cancelled) setComments(res.comments);
      })
      .catch(() => {
        if (!cancelled) setComments([]);
      })
      .finally(() => {
        if (!cancelled) setCommentsLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, taskId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      let res: { task: TaskItem };
      if (isNew) {
        res = await apiFetch(`/api/events/${eventId}/tasks`, {
          method: "POST",
          body: JSON.stringify({
            title,
            description: description || null,
            status,
            priority,
            dueDate: dueDate || null,
            assigneeId: assigneeId || null,
          }),
        });
      } else if (canManage) {
        res = await apiFetch(`/api/tasks/${taskId}`, {
          method: "PATCH",
          body: JSON.stringify({
            title,
            description: description || null,
            status,
            priority,
            dueDate: dueDate || null,
            assigneeId: assigneeId || null,
          }),
        });
      } else {
        res = await apiFetch(`/api/tasks/${taskId}`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
        });
      }

      onSaved(res.task);

      if (isNew) {
        onClose();
      } else {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2000);
      }
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!taskId) return;
    setDeleting(true);
    setError("");
    try {
      await apiFetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      onDeleted(taskId);
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!taskId || !commentText.trim()) return;

    setCommentSending(true);
    setError("");
    try {
      const res = await apiFetch<{ comment: CommentItem }>(`/api/tasks/${taskId}/comments`, {
        method: "POST",
        body: JSON.stringify({ content: commentText }),
      });
      setComments((prev) => [...prev, res.comment]);
      setCommentText("");
      if (task) onSaved({ ...task, commentCount: task.commentCount + 1 });
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setCommentSending(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!taskId) return;
    setError("");
    try {
      await apiFetch(`/api/tasks/${taskId}/comments/${commentId}`, { method: "DELETE" });
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      if (task) onSaved({ ...task, commentCount: Math.max(0, task.commentCount - 1) });
    } catch (err) {
      setError(errorMessage(err, t));
    }
  }

  const readOnlyDetails = task && !canManage && (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold text-slate-900">{task.title}</h3>
        {task.description ? (
          <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{task.description}</p>
        ) : (
          <p className="mt-2 text-sm italic text-slate-400">{t("taskModal.noDescription")}</p>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 rounded-lg bg-orange-50/60 p-3 text-sm">
        <div>
          <dt className="text-xs text-slate-500">{t("taskModal.priority")}</dt>
          <dd className="mt-1">
            <PriorityBadge priority={task.priority} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{t("taskModal.dueDate")}</dt>
          <dd className="mt-1 text-slate-700">{formatDate(task.dueDate, locale)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{t("taskModal.assignee")}</dt>
          <dd className="mt-1 text-slate-700">{task.assignee?.name ?? t("task.unassigned")}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{t("taskModal.createdBy")}</dt>
          <dd className="mt-1 text-slate-700">{task.createdBy?.name ?? "—"}</dd>
        </div>
      </dl>

      {canChangeStatus && (
        <div>
          <label htmlFor="task-status-readonly" className={labelCls}>
            {t("taskModal.status")}
          </label>
          <select
            id="task-status-readonly"
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
            className={inputCls}
          >
            {TASK_STATUS_ORDER.map((value) => (
              <option key={value} value={value}>
                {t(`taskStatus.${value}`)}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );

  const editableForm = (canManage || isNew) && (
    <div className="space-y-4">
      <div>
        <label htmlFor="task-title" className={labelCls}>
          {t("taskModal.title")} <span className="text-rose-500">*</span>
        </label>
        <input
          id="task-title"
          type="text"
          required
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("taskModal.titlePlaceholder")}
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor="task-description" className={labelCls}>
          {t("taskModal.description")}
        </label>
        <textarea
          id="task-description"
          rows={3}
          maxLength={4000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("taskModal.descriptionPlaceholder")}
          className={inputCls}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="task-status" className={labelCls}>
            {t("taskModal.status")}
          </label>
          <select
            id="task-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
            className={inputCls}
          >
            {TASK_STATUS_ORDER.map((value) => (
              <option key={value} value={value}>
                {t(`taskStatus.${value}`)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="task-priority" className={labelCls}>
            {t("taskModal.priority")}
          </label>
          <select
            id="task-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className={inputCls}
          >
            {TASK_PRIORITY_VALUES.map((value) => (
              <option key={value} value={value}>
                {t(`priority.${value}`)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="task-due" className={labelCls}>
            {t("taskModal.dueDate")}
          </label>
          <input
            id="task-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="task-assignee" className={labelCls}>
            {t("taskModal.assignee")}
          </label>
          <select
            id="task-assignee"
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value)}
            className={inputCls}
          >
            <option value="">{t("taskModal.unassignedOption")}</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isNew ? t("taskModal.createTitle") : t("taskModal.editTitle")}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSave} className="space-y-4">
        {editableForm}
        {readOnlyDetails}

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <div>
            {!isNew && canManage && (
              <>
                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={deleting}
                      className={btnDanger}
                    >
                      {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                      {t("common.confirmDelete")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className={btnSecondary}
                    >
                      {t("common.cancel")}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    {t("taskModal.delete")}
                  </button>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {savedNotice && <span className="text-sm text-emerald-600">{t("taskModal.saved")}</span>}
            <button type="button" onClick={onClose} className={btnSecondary}>
              {t("common.close")}
            </button>
            {(canManage || isNew || canChangeStatus) && (
              <button type="submit" disabled={saving} className={btnPrimary}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {isNew ? t("taskModal.create") : t("taskModal.save")}
              </button>
            )}
          </div>
        </div>
      </form>

      {!isNew && (
        <div className="mt-6 border-t border-slate-200 pt-4">
          <h4 className="mb-3 text-sm font-semibold text-slate-900">
            {t("taskModal.commentsTitle", { count: comments.length })}
          </h4>

          {commentsLoading ? (
            <p className="text-sm text-slate-400">{t("taskModal.loadingComments")}</p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-slate-400">{t("taskModal.noComments")}</p>
          ) : (
            <ul className="space-y-3">
              {comments.map((comment) => (
                <li key={comment.id} className="flex gap-3">
                  <Avatar name={comment.user.name} size="sm" />
                  <div className="min-w-0 flex-1 rounded-lg bg-orange-50/60 px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-900">
                        {comment.user.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(comment.createdAt, locale)}
                        </span>
                        {(comment.user.id === currentUserId || canManage) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            aria-label={t("taskModal.deleteComment")}
                            className="text-slate-400 transition hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
                      {comment.content}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleAddComment} className="mt-4 flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              maxLength={2000}
              placeholder={t("taskModal.commentPlaceholder")}
              className={inputCls}
            />
            <button
              type="submit"
              disabled={commentSending || !commentText.trim()}
              className={btnPrimary}
              aria-label={t("taskModal.sendComment")}
            >
              {commentSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </div>
      )}
    </Modal>
  );
}
