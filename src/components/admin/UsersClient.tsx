"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Avatar from "@/components/ui/Avatar";
import { GlobalRoleBadge } from "@/components/ui/Badge";
import { useI18n } from "@/components/I18nProvider";
import { btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/ui/styles";
import { apiFetch, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { GlobalRole, UserItem } from "@/types";

interface UsersClientProps {
  initialUsers: UserItem[];
  currentUserId: string;
}

const GLOBAL_ROLES: GlobalRole[] = ["ADMIN", "MEMBER"];

export default function UsersClient({ initialUsers, currentUserId }: UsersClientProps) {
  const { t, locale } = useI18n();
  const [users, setUsers] = useState<UserItem[]>(initialUsers);
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<GlobalRole>("MEMBER");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState("");

  function openModal() {
    setName("");
    setEmail("");
    setPassword("");
    setRole("MEMBER");
    setFormError("");
    setModalOpen(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const res = await apiFetch<{ user: UserItem }>("/api/users", {
        method: "POST",
        body: JSON.stringify({ name, email, password, role }),
      });
      setUsers((prev) => [...prev, res.user]);
      setModalOpen(false);
    } catch (err) {
      setFormError(errorMessage(err, t));
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(userId: string, newRole: GlobalRole) {
    setBusyId(userId);
    setError("");
    try {
      const res = await apiFetch<{ user: UserItem }>(`/api/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole }),
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(userId: string) {
    setBusyId(userId);
    setError("");
    try {
      await apiFetch(`/api/users/${userId}`, { method: "DELETE" });
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t("users.title")}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("users.subtitle", { count: users.length })}
          </p>
        </div>
        <button type="button" onClick={openModal} className={btnPrimary}>
          <Plus className="h-4 w-4" />
          {t("users.add")}
        </button>
      </div>

      {error && (
        <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-orange-50/60">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600">
                  {t("users.table.user")}
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                  {t("users.table.role")}
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                  {t("users.table.events")}
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                  {t("users.table.tasks")}
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                  {t("users.table.created")}
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                const busy = busyId === user.id;
                return (
                  <tr key={user.id} className="hover:bg-orange-50/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={user.name} />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900">
                            {user.name}
                            {isSelf && (
                              <span className="ml-2 text-xs font-normal text-slate-400">
                                ({t("common.you")})
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {isSelf ? (
                        <GlobalRoleBadge role={user.role} />
                      ) : (
                        <select
                          value={user.role}
                          disabled={busy}
                          onChange={(e) => handleRoleChange(user.id, e.target.value as GlobalRole)}
                          aria-label={t("users.roleAria", { name: user.name })}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30 disabled:opacity-50"
                        >
                          {GLOBAL_ROLES.map((value) => (
                            <option key={value} value={value}>
                              {t(`role.${value}`)}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{user.eventCount}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{user.taskCount}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                      {formatDate(user.createdAt, locale)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      {!isSelf &&
                        (confirmDeleteId === user.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDelete(user.id)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                              {t("common.confirm")}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              {t("common.cancel")}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmDeleteId(user.id)}
                            aria-label={t("users.deleteAria", { name: user.name })}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          >
                            {busy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={t("users.modalTitle")}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="user-name" className={labelCls}>
              {t("users.name")} <span className="text-rose-500">*</span>
            </label>
            <input
              id="user-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="user-email" className={labelCls}>
              {t("users.email")} <span className="text-rose-500">*</span>
            </label>
            <input
              id="user-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="user-password" className={labelCls}>
              {t("users.password")} <span className="text-rose-500">*</span>
            </label>
            <input
              id="user-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("auth.passwordMinPlaceholder")}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="user-role" className={labelCls}>
              {t("users.role")}
            </label>
            <select
              id="user-role"
              value={role}
              onChange={(e) => setRole(e.target.value as GlobalRole)}
              className={inputCls}
            >
              {GLOBAL_ROLES.map((value) => (
                <option key={value} value={value}>
                  {t(`role.${value}`)}
                </option>
              ))}
            </select>
          </div>

          {formError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={saving} className={btnPrimary}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("users.create")}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
