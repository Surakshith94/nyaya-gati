"use client";

import {
  formatIndianNumber,
  getReadableCaseName,
  getReadableDocketTag,
} from "@/lib/indianFormat";

interface WorkflowQueuePanelProps {
  workflowQueue: any[];
  onRefresh: () => void;
}

function getPriorityBadgeClasses(priority?: string) {
  const normalized = String(priority || "").toUpperCase();
  if (normalized === "CRITICAL") {
    return "bg-rose-500/15 text-rose-300 border-rose-400/40";
  }
  if (normalized === "HIGH") {
    return "bg-amber-500/15 text-amber-300 border-amber-400/40";
  }
  if (normalized === "MODERATE" || normalized === "MEDIUM") {
    return "bg-cyan-500/15 text-cyan-300 border-cyan-400/40";
  }
  if (normalized === "LOW") {
    return "bg-emerald-500/15 text-emerald-300 border-emerald-400/40";
  }
  return "bg-slate-800 text-slate-300 border-slate-700";
}

function getRiskBadgeClasses(risk?: string) {
  const normalized = String(risk || "LOW").toUpperCase();
  if (normalized === "HIGH" || normalized === "CRITICAL") {
    return "text-rose-300 bg-rose-500/10 border-rose-400/30";
  }
  if (normalized === "MEDIUM" || normalized === "MODERATE") {
    return "text-amber-300 bg-amber-500/10 border-amber-400/30";
  }
  return "text-emerald-300 bg-emerald-500/10 border-emerald-400/30";
}

export default function WorkflowQueuePanel({
  workflowQueue,
  onRefresh,
}: WorkflowQueuePanelProps) {
  return (
    <section className="nyaya-panel rounded-2xl p-5 sm:p-6 mt-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-800/90">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber-400">
              Cause List Telemetry
            </span>
            <span className="rounded-full bg-cyan-500/10 border border-cyan-400/30 px-2.5 py-0.5 text-xs font-medium text-cyan-300 tabular-nums">
              {formatIndianNumber(workflowQueue.length)}{" "}
              {workflowQueue.length === 1 ? "matter" : "matters"}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-slate-50 mt-1">
            Workflow Priority Queue
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Matters ranked dynamically across urgency, legal merit, priority tier, and early-warning risk.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 px-4 py-2 text-xs sm:text-sm font-medium text-amber-200 transition cursor-pointer"
        >
          <span>⟳</span>
          <span>Refresh Queue</span>
        </button>
      </div>

      {workflowQueue.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/50 p-8 text-center mt-5">
          <p className="text-sm font-medium text-slate-300">
            No prioritized pending matters in the cause list queue yet.
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Run prioritization on a pending matter or click Refresh Queue to sync the latest bench order.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto mt-5 rounded-xl border border-slate-800/90 bg-slate-950/60">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/80 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Matter / Case</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Urgency</th>
                <th className="py-3 px-4">Merit</th>
                <th className="py-3 px-4">Risk</th>
                <th className="py-3 px-4 text-right">Queue Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {workflowQueue.map((item: any, index: number) => {
                const readableName = getReadableCaseName(item);
                const docketTag = getReadableDocketTag(item);
                const priorityLabel =
                  item.final_priority || item.priority_level || item.priority || "—";
                const riskLabel = item.risk_level || item.risk || "LOW";

                return (
                  <tr
                    key={`${readableName}-${index}`}
                    className="hover:bg-slate-900/70 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-semibold text-amber-300 tabular-nums">
                      #{formatIndianNumber(item.rank ?? index + 1)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-100">{readableName}</div>
                      {docketTag && docketTag !== readableName && (
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {docketTag}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClasses(
                          priorityLabel
                        )}`}
                      >
                        {priorityLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-200 tabular-nums">
                      {typeof item.urgency_score === "number"
                        ? item.urgency_score.toFixed(3)
                        : "—"}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-200 tabular-nums">
                      {typeof item.merit_score === "number"
                        ? item.merit_score.toFixed(3)
                        : "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${getRiskBadgeClasses(
                          riskLabel
                        )}`}
                      >
                        {riskLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-cyan-300 tabular-nums">
                      {typeof item.queue_score === "number"
                        ? item.queue_score.toFixed(3)
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
