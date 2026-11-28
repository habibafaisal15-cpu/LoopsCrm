"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import {
  ATTENDANCE_STATUSES,
  LEAVE_KINDS,
  LEAVE_STATUSES,
  type AttendanceStatus,
  type LeaveKind,
} from "@/data/types";
import { useCrm } from "@/context/CrmContext";
import { Avatar, Button, Card, Field, Modal, PageHeader, RoleBadge } from "@/components/ui";
import { dateKey, formatDate } from "@/lib/utils";

export default function HrPage() {
  const router = useRouter();
  const {
    employees,
    attendance,
    leaveRequests,
    currentEmployee,
    canManageHr,
    markAttendance,
    requestLeave,
    reviewLeave,
    employeeById,
  } = useCrm();
  const today = dateKey();

  const [leaveOpen, setLeaveOpen] = useState(false);
  const [form, setForm] = useState({
    startDate: today,
    endDate: today,
    kind: "casual" as LeaveKind,
    reason: "",
  });

  useEffect(() => {
    if (currentEmployee.role === "hr") router.replace("/finance");
  }, [currentEmployee.role, router]);

  const activePeople = useMemo(
    () => employees.filter((employee) => employee.status === "active"),
    [employees],
  );
  const todayRows = useMemo(
    () => attendance.filter((item) => item.day === today),
    [attendance, today],
  );
  const mineToday = todayRows.find((item) => item.ownerId === currentEmployee.id);
  const myLeave = useMemo(
    () => leaveRequests.filter((item) => item.ownerId === currentEmployee.id),
    [leaveRequests, currentEmployee.id],
  );

  const present = todayRows.filter((item) => item.status === "present" || item.status === "remote").length;
  const late = todayRows.filter((item) => item.status === "late").length;
  const onLeave = todayRows.filter((item) => item.status === "leave").length;
  const unmarked = canManageHr ? Math.max(activePeople.length - todayRows.length, 0) : 0;

  if (currentEmployee.role === "hr") return null;

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle={
          canManageHr
            ? "Attendance, leave requests, and the people roster."
            : "Check in for today and send leave requests. Admin or a manager will review them."
        }
        action={
          <Button onClick={() => setLeaveOpen(true)}>
            <Plus size={16} />
            Request leave
          </Button>
        }
      />

      <div className="kpi-row">
        <Card className="kpi">
          <div className="label">Present today</div>
          <div className="value">{present}</div>
        </Card>
        <Card className="kpi">
          <div className="label">Late</div>
          <div className="value">{late}</div>
        </Card>
        <Card className="kpi">
          <div className="label">On leave</div>
          <div className="value">{onLeave}</div>
        </Card>
        <Card className="kpi">
          <div className="label">{canManageHr ? "Unmarked" : "Pending leave"}</div>
          <div className="value">{canManageHr ? unmarked : myLeave.filter((item) => item.status === "pending").length}</div>
        </Card>
      </div>

      <Card>
        <div className="card-head">
          <h2>Your check-in</h2>
          <span className="muted-link">{formatDate(`${today}T12:00:00`)}</span>
        </div>
        <p className="empty-note" style={{ marginTop: 0 }}>
          {mineToday
            ? `Marked ${ATTENDANCE_STATUSES.find((item) => item.id === mineToday.status)?.label?.toLowerCase()} today.`
            : "Mark yourself for today so HR can see who is in."}
        </p>
        <div className="toolbar">
          {ATTENDANCE_STATUSES.filter((item) => item.id !== "absent" && item.id !== "leave").map((item) => (
            <Button
              key={item.id}
              variant={mineToday?.status === item.id ? "primary" : "outline"}
              onClick={() => void markAttendance({ status: item.id, day: today })}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </Card>

      {canManageHr ? (
        <Card>
          <div className="card-head">
            <h2>Today's attendance</h2>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {activePeople.map((employee) => {
                  const row = todayRows.find((item) => item.ownerId === employee.id);
                  return (
                    <tr key={employee.id}>
                      <td>
                        <strong>{employee.name}</strong>
                      </td>
                      <td>
                        <RoleBadge role={employee.role} />
                      </td>
                      <td>
                        <select
                          value={row?.status ?? ""}
                          onChange={(event) => {
                            const status = event.target.value as AttendanceStatus;
                            if (!status) return;
                            void markAttendance({ ownerId: employee.id, day: today, status });
                          }}
                        >
                          <option value="">Unmarked</option>
                          {ATTENDANCE_STATUSES.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      <Card>
        <div className="card-head">
          <h2>{canManageHr ? "Leave requests" : "Your leave"}</h2>
        </div>
        <div className="list">
          {(canManageHr ? leaveRequests : myLeave).length ? (
            (canManageHr ? leaveRequests : myLeave).map((item) => {
              const person = employeeById(item.ownerId);
              return (
                <div className="list-row" key={item.id}>
                  <div className="copy">
                    <strong>
                      {canManageHr ? person?.name ?? "Teammate" : LEAVE_KINDS.find((kind) => kind.id === item.kind)?.label}
                    </strong>
                    <span>
                      {formatDate(`${item.startDate}T12:00:00`)}
                      {item.startDate !== item.endDate ? ` – ${formatDate(`${item.endDate}T12:00:00`)}` : ""}
                      {canManageHr ? ` · ${LEAVE_KINDS.find((kind) => kind.id === item.kind)?.label}` : ""}
                    </span>
                    <span>{item.reason}</span>
                  </div>
                  <div className="toolbar">
                    <span className={`lead-badge ${item.status}`}>
                      {LEAVE_STATUSES.find((status) => status.id === item.status)?.label}
                    </span>
                    {canManageHr && item.status === "pending" ? (
                      <>
                        <button className="btn outline" onClick={() => void reviewLeave(item.id, { status: "approved" })}>
                          Approve
                        </button>
                        <button className="btn ghost" onClick={() => void reviewLeave(item.id, { status: "rejected" })}>
                          Reject
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="empty-note">No leave requests yet.</p>
          )}
        </div>
      </Card>

      {canManageHr ? (
        <div className="cards-grid">
          {activePeople.map((employee) => {
            const row = todayRows.find((item) => item.ownerId === employee.id);
            return (
              <Card key={employee.id} className="company-card">
                <div className="employee-card-head">
                  <Avatar name={employee.name} size="lg" />
                  <RoleBadge role={employee.role} />
                </div>
                <h3>{employee.name}</h3>
                <p>
                  {employee.title} · {employee.department}
                </p>
                <div className="company-meta">
                  <span className="chip">Joined {formatDate(employee.joinedAt)}</span>
                  <span className={`lead-badge ${row?.status ?? "absent"}`}>
                    {row ? ATTENDANCE_STATUSES.find((item) => item.id === row.status)?.label : "Unmarked"}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      ) : null}

      <Modal open={leaveOpen} title="Request leave" onClose={() => setLeaveOpen(false)}>
        <form
          className="form-grid"
          onSubmit={async (event) => {
            event.preventDefault();
            await requestLeave(form);
            setLeaveOpen(false);
            setForm({ startDate: today, endDate: today, kind: "casual", reason: "" });
          }}
        >
          <Field label="From">
            <input
              required
              type="date"
              value={form.startDate}
              onChange={(event) => setForm({ ...form, startDate: event.target.value })}
            />
          </Field>
          <Field label="To">
            <input
              required
              type="date"
              value={form.endDate}
              onChange={(event) => setForm({ ...form, endDate: event.target.value })}
            />
          </Field>
          <Field label="Type">
            <select
              value={form.kind}
              onChange={(event) => setForm({ ...form, kind: event.target.value as LeaveKind })}
            >
              {LEAVE_KINDS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Reason">
            <input
              required
              value={form.reason}
              onChange={(event) => setForm({ ...form, reason: event.target.value })}
              placeholder="Why you need this leave"
            />
          </Field>
          <div className="modal-actions">
            <Button variant="ghost" onClick={() => setLeaveOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Send request</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
