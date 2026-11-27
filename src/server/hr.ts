import { db } from "./db";
import { canManageHr } from "./auth";
import { logActivity } from "./crm";
import { nextId } from "./seed";
import { asAttendance, asLeaveRequest } from "./serialize";
import { dateKey, eachDateKey } from "@/lib/utils";
import type { AttendanceStatus, Employee, LeaveKind, LeaveStatus } from "@/data/types";

export async function markAttendance(
  actor: Employee,
  input: { ownerId?: string; day?: string; status: AttendanceStatus; notes?: string },
) {
  const ownerId = canManageHr(actor.role) && input.ownerId ? input.ownerId : actor.id;
  const day = input.day || dateKey();
  if (!input.status) throw new Error("Pick an attendance status");

  const row = await db.attendance.upsert({
    where: { ownerId_day: { ownerId, day } },
    create: {
      id: nextId("at"),
      ownerId,
      day,
      status: input.status,
      notes: input.notes || "",
    },
    update: {
      status: input.status,
      notes: input.notes ?? undefined,
    },
  });

  await logActivity({
    type: "work",
    text: `${actor.greetingName} marked attendance ${input.status}`,
    detail: day,
    ownerId,
  });

  return asAttendance(row);
}

export async function requestLeave(
  actor: Employee,
  input: { startDate: string; endDate: string; kind: LeaveKind; reason: string },
) {
  if (!input.startDate || !input.endDate) throw new Error("Pick leave dates");
  if (input.endDate < input.startDate) throw new Error("End date cannot be before start date");
  if (!input.reason?.trim()) throw new Error("Enter a reason for leave");

  const row = await db.leaveRequest.create({
    data: {
      id: nextId("lv"),
      ownerId: actor.id,
      startDate: input.startDate,
      endDate: input.endDate,
      kind: input.kind || "casual",
      reason: input.reason.trim(),
      status: "pending",
    },
  });

  await logActivity({
    type: "work",
    text: `${actor.greetingName} requested ${input.kind} leave`,
    detail: `${input.startDate} to ${input.endDate}`,
    ownerId: actor.id,
  });

  return asLeaveRequest(row);
}

export async function reviewLeave(
  actor: Employee,
  id: string,
  input: { status: Exclude<LeaveStatus, "pending">; reviewNote?: string },
) {
  if (!canManageHr(actor.role)) throw new Error("Only admin, HR or a manager can review leave");
  const current = await db.leaveRequest.findUnique({ where: { id } });
  if (!current) throw new Error("Leave request not found");
  if (current.status !== "pending") throw new Error("This leave request is already closed");
  if (input.status !== "approved" && input.status !== "rejected") {
    throw new Error("Choose approve or reject");
  }

  const row = await db.leaveRequest.update({
    where: { id },
    data: {
      status: input.status,
      reviewNote: input.reviewNote || "",
      reviewedBy: actor.id,
    },
  });

  if (input.status === "approved") {
    for (const day of eachDateKey(current.startDate, current.endDate)) {
      await db.attendance.upsert({
        where: { ownerId_day: { ownerId: current.ownerId, day } },
        create: {
          id: nextId("at"),
          ownerId: current.ownerId,
          day,
          status: "leave",
          notes: current.reason,
        },
        update: {
          status: "leave",
          notes: current.reason,
        },
      });
    }
  }

  await logActivity({
    type: "work",
    text: `${actor.greetingName} ${input.status} a leave request`,
    ownerId: current.ownerId,
  });

  return asLeaveRequest(row);
}
