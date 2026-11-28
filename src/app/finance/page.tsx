"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { FINANCE_KINDS, type FinanceKind } from "@/data/types";
import { useCrm } from "@/context/CrmContext";
import { FinanceOverview } from "@/components/finance/FinanceOverview";
import { Button, Card, Field, Modal, PageHeader } from "@/components/ui";
import { dateKey, formatDate, formatPkr } from "@/lib/utils";

const emptyForm = {
  kind: "revenue" as FinanceKind,
  title: "",
  amount: "",
  notes: "",
  occurredAt: dateKey(),
  ownerId: "",
};

export default function FinancePage() {
  const {
    financeEntries,
    employees,
    canSeeFinance,
    canAddFinance,
    addFinanceEntry,
    updateFinanceEntry,
    deleteFinanceEntry,
    employeeById,
  } = useCrm();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kindFilter, setKindFilter] = useState("all");
  const [personFilter, setPersonFilter] = useState("all");
  const [form, setForm] = useState(emptyForm);

  const rows = useMemo(() => {
    return financeEntries.filter((item) => {
      if (kindFilter !== "all" && item.kind !== kindFilter) return false;
      if (canSeeFinance && personFilter !== "all" && item.ownerId !== personFilter) return false;
      return true;
    });
  }, [financeEntries, kindFilter, personFilter, canSeeFinance]);

  const people = useMemo(
    () => employees.filter((employee) => employee.status === "active"),
    [employees],
  );

  function closeModal() {
    setOpen(false);
    setEditingId(null);
    setForm({ ...emptyForm, occurredAt: dateKey() });
  }

  function startEdit(id: string) {
    const item = financeEntries.find((row) => row.id === id);
    if (!item) return;
    setEditingId(id);
    setForm({
      kind: item.kind,
      title: item.title,
      amount: String(item.amount),
      notes: item.notes,
      occurredAt: item.occurredAt.slice(0, 10),
      ownerId: item.ownerId,
    });
    setOpen(true);
  }

  if (!canSeeFinance && !canAddFinance) {
    return (
      <PageHeader
        title="Finance"
        subtitle="HR adds company finances. Admin sees where money was used, how much came in, and how much went out."
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Finance"
        subtitle={
          canSeeFinance
            ? "HR adds the numbers. You see where money was used, how much came in, and how much went out."
            : "Add where money was used, what came in, and what went out. Admin sees the full company picture."
        }
        action={
          canAddFinance ? (
            <Button onClick={() => setOpen(true)}>
              <Plus size={16} />
              {canSeeFinance ? "Add entry" : "Update finances"}
            </Button>
          ) : null
        }
      />

      {canSeeFinance ? <FinanceOverview /> : null}

      <Card>
        <div className="card-head">
          <h2>{canSeeFinance ? "Every entry" : "Saved for admin"}</h2>
          {canSeeFinance ? (
            <div className="toolbar">
              <select value={kindFilter} onChange={(event) => setKindFilter(event.target.value)}>
                <option value="all">All types</option>
                {FINANCE_KINDS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <select value={personFilter} onChange={(event) => setPersonFilter(event.target.value)}>
                <option value="all">Everyone</option>
                {people.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>
        {rows.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  {canSeeFinance ? <th>Person</th> : null}
                  <th>Title</th>
                  <th>Type</th>
                  <th>Amount</th>
                  {canAddFinance ? <th></th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => {
                  const person = employeeById(item.ownerId);
                  return (
                    <tr key={item.id}>
                      <td>{formatDate(item.occurredAt)}</td>
                      {canSeeFinance ? (
                        <td>
                          <strong>{person?.name ?? "Teammate"}</strong>
                        </td>
                      ) : null}
                      <td>
                        <strong>{item.title}</strong>
                        {item.notes ? <div className="empty-note">{item.notes}</div> : null}
                      </td>
                      <td>
                        <span className={`lead-badge ${item.kind}`}>
                          {FINANCE_KINDS.find((kind) => kind.id === item.kind)?.label}
                        </span>
                      </td>
                      <td>{formatPkr(item.amount)}</td>
                      {canAddFinance ? (
                        <td>
                          <div className="toolbar">
                            <button className="btn outline" onClick={() => startEdit(item.id)}>
                              Update
                            </button>
                            <button className="btn ghost" onClick={() => void deleteFinanceEntry(item.id)}>
                              Remove
                            </button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-note">
            {canSeeFinance
              ? "No finance entries yet. When HR adds them, they show up here."
              : "Add where money was used, earnings, or revenue. Admin will see the amounts."}
          </p>
        )}
      </Card>

      <Modal
        open={open}
        title={editingId ? "Update finance" : "Add finance entry"}
        onClose={closeModal}
      >
        <form
          className="form-grid"
          onSubmit={async (event) => {
            event.preventDefault();
            const payload = {
              kind: form.kind,
              title: form.title,
              amount: Number(form.amount),
              notes: form.notes,
              occurredAt: form.occurredAt,
              ownerId: canSeeFinance && form.ownerId ? form.ownerId : undefined,
            };
            if (editingId) {
              await updateFinanceEntry(editingId, payload);
            } else {
              await addFinanceEntry(payload);
            }
            closeModal();
          }}
        >
          <Field label="Type">
            <select
              value={form.kind}
              onChange={(event) => setForm({ ...form, kind: event.target.value as FinanceKind })}
            >
              {FINANCE_KINDS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date">
            <input
              required
              type="date"
              value={form.occurredAt}
              onChange={(event) => setForm({ ...form, occurredAt: event.target.value })}
            />
          </Field>
          <Field label="Where / what">
            <input
              required
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder={
                form.kind === "expense" ? "Office rent, salaries, ads..." : "Investment received, monthly revenue..."
              }
            />
          </Field>
          <Field label="Amount (PKR)">
            <input
              required
              type="number"
              min="1"
              step="1"
              value={form.amount}
              onChange={(event) => setForm({ ...form, amount: event.target.value })}
              placeholder="Rs 0"
            />
          </Field>
          {canSeeFinance ? (
            <Field label="Logged for">
              <select
                value={form.ownerId}
                onChange={(event) => setForm({ ...form, ownerId: event.target.value })}
              >
                <option value="">Me</option>
                {people.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
          <Field label="Notes">
            <input
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              placeholder="Optional"
            />
          </Field>
          <div className="modal-actions">
            <Button variant="ghost" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit">{editingId ? "Save update" : "Save entry"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
