import { db } from "./db";
import { canSeeFinance } from "./auth";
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
  if (!kind) throw new Error("Pick revenue, investment, expense or budget");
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

export async function deleteFinanceEntry(actor: Employee, id: string) {
  if (!canSeeFinance(actor.role)) throw new Error("Only admin can remove finance entries");
  const current = await db.financeEntry.findUnique({ where: { id } });
  if (!current) throw new Error("Finance entry not found");
  await db.financeEntry.delete({ where: { id } });
  return { id };
}
