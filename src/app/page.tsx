"use client";

import { useCrm } from "@/context/CrmContext";
import {
  DealsOverview,
  KpiCards,
  RecentActivity,
  RecentContacts,
  SalesPipeline,
  UpcomingTasks,
} from "@/components/dashboard/DashboardWidgets";
import { TeamWorkBoard } from "@/components/dashboard/TeamWorkBoard";
import { greetingFor, inWorkRange, longDate } from "@/lib/utils";
import { Card } from "@/components/ui";
import { FinanceOverview } from "@/components/finance/FinanceOverview";
import Link from "next/link";
import { DEV_WORK_KINDS } from "@/data/types";
import { formatDateTime } from "@/lib/utils";

export default function DashboardPage() {
  const { profile, canSeeAllWork, canSeeFinance, canSeeLeadDetails, isDeveloper, workLogs, currentEmployee } = useCrm();
  const isHr = currentEmployee.role === "hr";
  const today = workLogs.filter((item) => inWorkRange(item.workedAt, "today"));

  return (
    <>
      <div className="hero">
        <div>
          <h1>
            {greetingFor()}, {profile.greetingName}
          </h1>
          <p>
            {canSeeAllWork && !canSeeLeadDetails
              ? "Team scoreboard only — who made how many calls, leads and follow-ups. No names or numbers."
              : canSeeAllWork
                ? "Team daily work, every lead, and company finances: what came in, what went out, and where it was used."
                : isDeveloper
                  ? "Log today's websites, POS builds, discussions, ideas and extra work."
                  : isHr
                    ? "Add investment, earnings, revenue and expenses in PKR. Admin sees where money was used, how much came in, and how much went out."
                    : "Your daily calls, Upwork, LinkedIn, leads and follow-up reminders."}
          </p>
        </div>
        <time dateTime={new Date().toISOString()}>{longDate()}</time>
      </div>

      {canSeeAllWork ? <TeamWorkBoard compact /> : null}

      {canSeeFinance ? (
        <div className="stack" style={{ marginTop: 24 }}>
          <FinanceOverview compact />
        </div>
      ) : null}

      {canSeeAllWork && !canSeeLeadDetails ? (
        <div className="stack" style={{ marginTop: 24 }}>
          <UpcomingTasks />
        </div>
      ) : null}

      {isDeveloper ? (
        <div className="stack" style={{ marginTop: canSeeAllWork ? 24 : 0 }}>
          <div className="kpi-row">
            <Card className="kpi">
              <div className="label">Logged today</div>
              <div className="value">{today.length}</div>
            </Card>
            {DEV_WORK_KINDS.slice(0, 3).map((kind) => (
              <Card className="kpi" key={kind.id}>
                <div className="label">{kind.label}s today</div>
                <div className="value">{today.filter((item) => item.kind === kind.id).length}</div>
              </Card>
            ))}
          </div>
          <Card>
            <div className="card-head">
              <h2>Today's work</h2>
              <Link href="/work" className="muted-link">
                Add / view all
              </Link>
            </div>
            <div className="list">
              {today.length ? (
                today.map((item) => (
                  <div className="list-row" key={item.id}>
                    <div className="copy">
                      <strong>{item.title}</strong>
                      <span>{formatDateTime(item.workedAt)}</span>
                      <span>{item.details}</span>
                    </div>
                    <span className={`lead-badge ${item.kind}`}>
                      {DEV_WORK_KINDS.find((kind) => kind.id === item.kind)?.label}
                    </span>
                  </div>
                ))
              ) : (
                <p className="empty-note">Nothing logged today yet. Add a website, POS, discussion or idea.</p>
              )}
            </div>
          </Card>
          <UpcomingTasks />
        </div>
      ) : null}

      {isHr ? (
        <div className="stack" style={{ marginTop: 24 }}>
          <Card>
            <div className="card-head">
              <h2>Finance updates</h2>
              <Link href="/finance" className="muted-link">
                Open finance
              </Link>
            </div>
            <p className="empty-note">
              Add where money was used, what came in, and what went out. Admin sees the full company picture.
            </p>
          </Card>
          <UpcomingTasks />
        </div>
      ) : null}

      {!isDeveloper && canSeeLeadDetails ? (
        <div className="dash-grid" style={{ marginTop: canSeeAllWork ? 24 : 0 }}>
          <div className="stack">
            <KpiCards />
            <div className="kpi-row" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <SalesPipeline />
              <DealsOverview />
            </div>
            <RecentContacts />
          </div>
          <div className="stack">
            <UpcomingTasks />
            <RecentActivity />
          </div>
        </div>
      ) : null}
    </>
  );
}
