"use client";

import Link from "next/link";
import { FINANCE_KINDS, type FinanceEntry, type FinanceKind } from "@/data/types";
import { useCrm } from "@/context/CrmContext";
import { Card } from "@/components/ui";
import { formatPkr } from "@/lib/utils";

const MONEY_IN: FinanceKind[] = ["revenue", "earning", "investment"];
const MONEY_OUT: FinanceKind[] = ["expense"];

function sumKinds(rows: FinanceEntry[], kinds: FinanceKind[]) {
  return rows.filter((item) => kinds.includes(item.kind)).reduce((sum, item) => sum + item.amount, 0);
}

function groupByTitle(rows: FinanceEntry[]) {
  const map = new Map<string, { title: string; amount: number; count: number }>();
  for (const item of rows) {
    const key = item.title.trim().toLowerCase() || item.kind;
    const current = map.get(key);
    if (current) {
      current.amount += item.amount;
      current.count += 1;
    } else {
      map.set(key, {
        title: item.title.trim() || FINANCE_KINDS.find((kind) => kind.id === item.kind)?.label || item.kind,
        amount: item.amount,
        count: 1,
      });
    }
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount);
}

export function FinanceOverview({ compact = false }: { compact?: boolean }) {
  const { financeEntries, canSeeFinance } = useCrm();
  if (!canSeeFinance) return null;

  const cameIn = sumKinds(financeEntries, MONEY_IN);
  const wentOut = sumKinds(financeEntries, MONEY_OUT);
  const net = cameIn - wentOut;
  const used = groupByTitle(financeEntries.filter((item) => MONEY_OUT.includes(item.kind)));
  const sources = groupByTitle(financeEntries.filter((item) => MONEY_IN.includes(item.kind)));
  const shownUsed = compact ? used.slice(0, 6) : used;
  const shownSources = compact ? sources.slice(0, 6) : sources;

  return (
    <div className="stack">
      <div className="kpi-row">
        <Card className="kpi">
          <div className="label">Came in</div>
          <div className="value">{formatPkr(cameIn)}</div>
          <div className="trend">Revenue, earnings and investment</div>
        </Card>
        <Card className="kpi">
          <div className="label">Went out</div>
          <div className="value">{formatPkr(wentOut)}</div>
          <div className="trend">Expenses HR logged</div>
        </Card>
        <Card className="kpi">
          <div className="label">Net</div>
          <div className="value">{formatPkr(net)}</div>
          <div className="trend">{financeEntries.length} {financeEntries.length === 1 ? "entry" : "entries"}</div>
        </Card>
      </div>

      <div className="settings-grid">
        <Card>
          <div className="card-head">
            <h2>Where it was used</h2>
            {compact ? (
              <Link href="/finance" className="muted-link">
                Full finance
              </Link>
            ) : null}
          </div>
          {shownUsed.length ? (
            <div className="list">
              {shownUsed.map((row) => (
                <div className="list-row" key={row.title}>
                  <div className="copy">
                    <strong>{row.title}</strong>
                    <span>
                      {row.count} {row.count === 1 ? "expense" : "expenses"}
                    </span>
                  </div>
                  <span className="lead-badge expense">{formatPkr(row.amount)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-note">No expenses logged yet. HR adds where money was spent.</p>
          )}
        </Card>
        <Card>
          <div className="card-head">
            <h2>Where it came from</h2>
          </div>
          {shownSources.length ? (
            <div className="list">
              {shownSources.map((row) => (
                <div className="list-row" key={row.title}>
                  <div className="copy">
                    <strong>{row.title}</strong>
                    <span>
                      {row.count} {row.count === 1 ? "inflow" : "inflows"}
                    </span>
                  </div>
                  <span className="lead-badge revenue">{formatPkr(row.amount)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-note">No money in yet. HR logs revenue, earnings and investment.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
