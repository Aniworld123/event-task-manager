"use client";

import { useMemo, useState } from "react";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { MemberRoleBadge } from "@/components/ui/Badge";
import { useI18n } from "@/components/I18nProvider";
import { btnPrimary, inputCls } from "@/components/ui/styles";
import { apiFetch, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { MemberItem, MemberRole, SimpleUser } from "@/types";

interface MembersPanelProps {
  eventId: string;
  members: MemberItem[];
  canManage: boolean;
  currentUserId: string;
  allUsers: SimpleUser[];
  onChanged: (members: MemberItem[]) => void;
  onError: (message: string) => void;
}

const MEMBER_ROLES: MemberRole[] = ["MANAGER", "MEMBER"];

export default function MembersPanel({
  eventId,
  members,
  canManage,
  currentUserId,
  allUsers,
  onChanged,
  onError,
}: MembersPanelProps) {
  const { t, locale } = useI18n();
  const [selectedUserId, setSelectedUserId] = useState("");
  const [newRole, setNewRole] = useState<MemberRole>("MEMBER");
  const [adding, setAdding] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const availableUsers = useMemo(() => {
    const memberIds = new Set(members.map((m) => m.userId));
    return allUsers.filter((u) => !memberIds.has(u.id));
  }, [allUsers, members]);

  function reportError(err: unknown) {
    onError(errorMessage(err, t));
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUserId) return;

    setAdding(true);
    try {
      const res = await apiFetch<{ member: MemberItem }>(`/api/events/${eventId}/members`, {
        method: "POST",
        body: JSON.stringify({ userId: selectedUserId, role: newRole }),
      });
      onChanged([...members, res.member]);
      setSelectedUserId("");
      setNewRole("MEMBER");
    } catch (err) {
      reportError(err);
    } finally {
      setAdding(false);
    }
  }

  async function handleRoleChange(userId: string, role: MemberRole) {
    setBusyUserId(userId);
    try {
      const res = await apiFetch<{ member: MemberItem }>(
        `/api/events/${eventId}/members/${userId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ role }),
        }
      );
      onChanged(members.map((m) => (m.userId === userId ? res.member : m)));
    } catch (err) {
      reportError(err);
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleRemove(userId: string) {
    setBusyUserId(userId);
    try {
      await apiFetch(`/api/events/${eventId}/members/${userId}`, { method: "DELETE" });
      onChanged(members.filter((m) => m.userId !== userId));
      setConfirmRemoveId(null);
    } catch (err) {
      reportError(err);
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            {t("members.title", { count: members.length })}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            <strong className="font-medium text-slate-700">{t("role.MANAGER")}</strong>{" "}
            {t("members.descriptionManager")}{" "}
            <strong className="font-medium text-slate-700">{t("role.MEMBER")}</strong>{" "}
            {t("members.descriptionMember")}
          </p>
        </div>

        <ul className="divide-y divide-slate-100">
          {members.map((member) => {
            const busy = busyUserId === member.userId;
            return (
              <li
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={member.name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {member.name}
                      {member.userId === currentUserId && (
                        <span className="ml-2 text-xs font-normal text-slate-400">
                          ({t("common.you")})
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-slate-500">{member.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden text-xs text-slate-400 sm:inline">
                    {t("members.joined", { date: formatDate(member.joinedAt, locale) })}
                  </span>

                  {canManage ? (
                    <select
                      value={member.role}
                      disabled={busy}
                      onChange={(e) => handleRoleChange(member.userId, e.target.value as MemberRole)}
                      aria-label={t("members.roleAria", { name: member.name })}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30 disabled:opacity-50"
                    >
                      {MEMBER_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {t(`role.${role}`)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <MemberRoleBadge role={member.role} />
                  )}

                  {canManage &&
                    (confirmRemoveId === member.userId ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemove(member.userId)}
                          className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          {t("common.confirm")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(null)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          {t("common.cancel")}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmRemoveId(member.userId)}
                        aria-label={t("members.removeAria", { name: member.name })}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      >
                        {busy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    ))}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {canManage && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h3 className="text-sm font-semibold text-slate-900">{t("members.addTitle")}</h3>
          {availableUsers.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">{t("members.allAdded")}</p>
          ) : (
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div className="min-w-[220px] flex-1">
                <label htmlFor="member-user" className="mb-1 block text-xs text-slate-500">
                  {t("members.userLabel")}
                </label>
                <select
                  id="member-user"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">{t("members.selectUser")}</option>
                  {availableUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-40">
                <label htmlFor="member-role" className="mb-1 block text-xs text-slate-500">
                  {t("members.roleLabel")}
                </label>
                <select
                  id="member-role"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as MemberRole)}
                  className={inputCls}
                >
                  {MEMBER_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {t(`role.${role}`)}
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit" disabled={adding || !selectedUserId} className={btnPrimary}>
                {adding ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                {t("members.add")}
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
