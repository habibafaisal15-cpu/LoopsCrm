import { db } from "./db";
import { canAddFinance, canSeeFinance } from "./auth";
import { logActivity } from "./crm";
import { nextId } from "./seed";
import { asFinance } from "./serialize";
import { FINANCE_KINDS, type Employee, type FinanceKind } from "@/data/types";

function parseAmount(value: unknown) {
  const amount = typeof value === "number" ? value : Number(String(value ?? "").replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter an amount greater than 0");
  return Math.round(amount);
}

function parseKind(value: unknown): FinanceKind {
  const kind = FINANCE_KINDS.find((item) => item.id === value)?.id;
  if (!kind) throw new Error("Pick revenue, earnings, investment, expense or budget");
  return kind;
}

function parseDate(value: unknown) {
  const raw = typeof value === "string" && value ? value : new Date().toISOString().slice(0, 10);
  const date = new Date(`${raw.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) throw new Error("Pick a valid date");
  return date;
}

export async function addFinanceEntry(
  actor: Employee,
  input: {
    kind: FinanceKind;
    title: string;
    amount: number;
    notes?: string;
    occurredAt?: string;
    ownerId?: string;
  },
) {
  if (!canAddFinance(actor.role)) throw new Error("Only HR or admin can add finance entries");
  const title = input.title?.trim();
  if (!title) throw new Error("Enter a title");
  const ownerId = canSeeFinance(actor.role) && input.ownerId ? input.ownerId : actor.id;

  const row = await db.financeEntry.create({
    data: {
      id: nextId("fn"),
      kind: parseKind(input.kind),
      title,
      amount: parseAmount(input.amount),
      notes: input.notes?.trim() || "",
      occurredAt: parseDate(input.occurredAt),
      ownerId,
    },
  });

  await logActivity({
    type: "work",
    text: `${actor.greetingName} logged ${row.kind} ${title}`,
    detail: String(row.amount),
    ownerId,
  });

  return asFinance(row);
}

export async function updateFinanceEntry(
  actor: Employee,
  id: string,
  input: {
    kind?: FinanceKind;
    title?: string;
    amount?: number;
    notes?: string;
    occurredAt?: string;
  },
) {
  const current = await db.financeEntry.findUnique({ where: { id } });
  if (!current) throw new Error("Finance entry not found");
  const own = current.ownerId === actor.id;
  if (!canSeeFinance(actor.role) && !(canAddFinance(actor.role) && own)) {
    throw new Error("You can only update your own finance entries");
  }

  const title = input.title !== undefined ? input.title.trim() : current.title;
  if (!title) throw new Error("Enter a title");

  const row = await db.financeEntry.update({
    where: { id },
    data: {
      kind: input.kind ? parseKind(input.kind) : undefined,
      title,
      amount: input.amount !== undefined ? parseAmount(input.amount) : undefined,
      notes: input.notes !== undefined ? input.notes.trim() : undefined,
      occurredAt: input.occurredAt ? parseDate(input.occurredAt) : undefined,
    },
  });

  await logActivity({
    type: "work",
    text: `${actor.greetingName} updated ${row.kind} ${title}`,
    ownerId: row.ownerId,
  });

  return asFinance(row);
}

export async function deleteFinanceEntry(actor: Employee, id: string) {
  const current = await db.financeEntry.findUnique({ where: { id } });
  if (!current) throw new Error("Finance entry not found");
  const own = current.ownerId === actor.id;
  if (!canSeeFinance(actor.role) && !(canAddFinance(actor.role) && own)) {
    throw new Error("Only admin can remove other finance entries");
  }
  await db.financeEntry.delete({ where: { id } });
  return { id };
}
