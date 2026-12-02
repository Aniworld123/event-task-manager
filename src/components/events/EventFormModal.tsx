"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { useI18n } from "@/components/I18nProvider";
import { btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/ui/styles";
import { apiFetch, errorMessage } from "@/lib/api";
import { EVENT_COLORS, EVENT_STATUS_VALUES } from "@/lib/constants";
import { toDateInput } from "@/lib/format";
import type { EventDetail, EventStatus, EventSummary } from "@/types";

export type EventFormValue = EventSummary | EventDetail;

interface EventFormModalProps {
  open: boolean;
  onClose: () => void;
  initial?: EventFormValue | null;
  onSaved: (event: EventFormValue) => void;
}

export default function EventFormModal({ open, onClose, initial, onSaved }: EventFormModalProps) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState<EventStatus>("PLANNING");
  const [budget, setBudget] = useState("");
  const [color, setColor] = useState(EVENT_COLORS[0]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? "");
    setDescription(initial?.description ?? "");
    setLocation(initial?.location ?? "");
    setStartDate(toDateInput(initial?.startDate));
    setEndDate(toDateInput(initial?.endDate));
    setStatus(initial?.status ?? "PLANNING");
    setBudget(initial?.budget !== null && initial?.budget !== undefined ? String(initial.budget) : "");
    setColor(initial?.color ?? EVENT_COLORS[0]);
    setError("");
  }, [open, initial]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    let budgetValue: number | null = null;
    if (budget.trim() !== "") {
      budgetValue = Number(budget);
      if (!Number.isFinite(budgetValue) || budgetValue < 0) {
        setError(t("eventForm.invalidBudget"));
        return;
      }
      budgetValue = Math.round(budgetValue);
    }

    setSaving(true);
    try {
      const res = await apiFetch<{ event: EventFormValue }>(
        initial ? `/api/events/${initial.id}` : "/api/events",
        {
          method: initial ? "PATCH" : "POST",
          body: JSON.stringify({
            name,
            description: description || null,
            location: location || null,
            startDate: startDate || null,
            endDate: endDate || null,
            status,
            budget: budgetValue,
            color,
          }),
        }
      );
      onSaved(res.event);
      onClose();
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? t("eventForm.editTitle") : t("eventForm.createTitle")}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="event-name" className={labelCls}>
            {t("eventForm.name")} <span className="text-rose-500">*</span>
          </label>
          <input
            id="event-name"
            type="text"
            required
            minLength={2}
            maxLength={150}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("eventForm.namePlaceholder")}
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="event-description" className={labelCls}>
            {t("eventForm.description")}
          </label>
          <textarea
            id="event-description"
            rows={3}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("eventForm.descriptionPlaceholder")}
            className={inputCls}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="event-location" className={labelCls}>
              {t("eventForm.location")}
            </label>
            <input
              id="event-location"
              type="text"
              maxLength={200}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t("eventForm.locationPlaceholder")}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="event-status" className={labelCls}>
              {t("eventForm.status")}
            </label>
            <select
              id="event-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as EventStatus)}
              className={inputCls}
            >
              {EVENT_STATUS_VALUES.map((value) => (
                <option key={value} value={value}>
                  {t(`eventStatus.${value}`)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="event-start" className={labelCls}>
              {t("eventForm.startDate")}
            </label>
            <input
              id="event-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="event-end" className={labelCls}>
              {t("eventForm.endDate")}
            </label>
            <input
              id="event-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="event-budget" className={labelCls}>
              {t("eventForm.budget")}
            </label>
            <input
              id="event-budget"
              type="number"
              min={0}
              step={1000}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="0"
              className={inputCls}
            />
          </div>

          <div>
            <span className={labelCls}>{t("eventForm.color")}</span>
            <div className="flex items-center gap-2 pt-1">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={t("eventForm.colorAria", { color: c })}
                  className={`h-7 w-7 rounded-full transition ${
                    color === c ? "ring-2 ring-slate-900 ring-offset-2" : "hover:scale-110"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={btnSecondary}>
            {t("common.cancel")}
          </button>
          <button type="submit" disabled={saving} className={btnPrimary}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {initial ? t("eventForm.save") : t("eventForm.create")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
