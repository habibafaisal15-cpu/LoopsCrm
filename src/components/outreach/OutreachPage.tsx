"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import type { BdPlatform } from "@/data/types";
import { useCrm } from "@/context/CrmContext";
import { Button, Card, Field, Modal, PageHeader } from "@/components/ui";
import { formatDateTime, inWorkRange } from "@/lib/utils";

const copy: Record<BdPlatform, { title: string; subtitle: string; placeholder: string }> = {
  upwork: {
    title: "Upwork",
    subtitle: "Log proposals, messages, interviews and profile work from Upwork.",
    placeholder: "Sent a proposal, replied to a client, updated profile...",
  },
  linkedin: {
    title: "LinkedIn",
    subtitle: "Log outreach, posts, comments and connection work from LinkedIn.",
    placeholder: "Messaged a lead, posted, commented, sent invites...",
  },
};

export function OutreachPage({ platform }: { platform: BdPlatform }) {
  const { bdWork, logBdWork, currentEmployee, canSeeAllWork, employeeById, isSales, isAdmin } = useCrm();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", details: "", workedAt: "" });
  const meta = copy[platform];
  const canLog = isSales || isAdmin;

  const rows = useMemo(
    () =>
      [...bdWork]
        .filter((item) => item.platform === platform)
        .sort((a, b) => +new Date(b.workedAt) - +new Date(a.workedAt)),
    [bdWork, platform],
  );
  const today = rows.filter((item) => inWorkRange(item.workedAt, "today"));

  return (
    <>
      <PageHeader
        title={meta.title}
        subtitle={
          canSeeAllWork
            ? `What the BDs logged on ${meta.title}.`
            : `What ${currentEmployee.greetingName || "you"} did on ${meta.title} today.`
        }
        action={
          canLog ? (
            <Button onClick={() => setOpen(true)}>
              <Plus size={16} />
              Add {meta.title} work
            </Button>
          ) : null
        }
      />

      <div className="kpi-row">
        <Card className="kpi">
          <div className="label">Logged today</div>
          <div className="value">{today.length}</div>
        </Card>
        <Card className="kpi">
          <div className="label">All entries</div>
          <div className="value">{rows.length}</div>
        </Card>
      </div>

      <Card>
        <div className="card-head">
          <h2>{meta.title} log</h2>
        </div>
        <div className="list">
          {rows.length ? (
            rows.map((item) => (
              <div className="list-row" key={item.id}>
                <div className="copy">
                  <strong>{item.title}</strong>
                  <span>
                    {canSeeAllWork ? `${employeeById(item.ownerId)?.name ?? "BD"} · ` : ""}
                    {formatDateTime(item.workedAt)}
                  </span>
                  <span>{item.details}</span>
                </div>
                <span className={`lead-badge ${item.platform}`}>{meta.title}</span>
              </div>
            ))
          ) : (
            <p className="empty-note">Nothing logged yet. Add what you did on {meta.title}.</p>
          )}
        </div>
      </Card>

      <Modal open={open} title={`Log ${meta.title} work`} onClose={() => setOpen(false)}>
        <form
          className="form-grid"
          onSubmit={async (event) => {
            event.preventDefault();
            await logBdWork({
              platform,
              title: form.title,
              details: form.details,
              workedAt: form.workedAt ? new Date(form.workedAt).toISOString() : undefined,
            });
            setOpen(false);
            setForm({ title: "", details: "", workedAt: "" });
          }}
        >
          <Field label="What did you do?">
            <input
              required
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder={meta.placeholder}
            />
          </Field>
          <Field label="Details">
            <input
              value={form.details}
              onChange={(event) => setForm({ ...form, details: event.target.value })}
              placeholder="Who you reached, what was sent, what happened next"
            />
          </Field>
          <Field label="When (optional)">
            <input
              type="datetime-local"
              value={form.workedAt}
              onChange={(event) => setForm({ ...form, workedAt: event.target.value })}
            />
          </Field>
          <div className="modal-actions">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
