import { Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { changePercent, costRows, money, monthRows, percent, targetProgress } from "../lib/businessInsights.js";
import { useCountUp } from "../hooks/useCountUp.js";
import { RankingBoard } from "./RankingBoard.jsx";
import "./BusinessInsights.css";

const compact = (value) => new Intl.NumberFormat("vi-VN", { notation: "compact" }).format(value);

function Stat({ label, amount, format, color, change, inverse = false, previousLabel, unit = "%" }) {
  const shown = useCountUp(amount);
  const good = change == null ? "neutral" : (inverse ? change <= 0 : change >= 0) ? "favorable" : "unfavorable";
  const size = change == null ? "" : unit === "%" ? percent(Math.abs(change)) : `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(Math.abs(change))} ${unit}`;
  return <article className="insight-card" style={{ "--kpi": color }}>
    <h2>{label}</h2><strong>{format(shown)}</strong>
    <p className={`business-${good}`}>{change == null ? `No ${previousLabel} data` : `${change >= 0 ? "▲" : "▼"} ${size} vs ${previousLabel}`}</p>
  </article>;
}

function TargetRow({ label, progress, format }) {
  const width = Math.min(100, progress.achieved);
  return <div className="insight-target">
    <h3>{label}</h3>
    <p><strong>{format(progress.actual)}</strong> of {format(progress.expected)} ({percent(progress.achieved)})</p>
    <div className="insight-progress" role="progressbar" aria-label={`${label} target achieved`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(width)}>
      <span style={{ width: `${width}%` }} />
    </div>
    {progress.forecast != null && <p className={progress.forecastAchieved >= 100 ? "business-favorable" : "business-unfavorable"}>
      At the current daily pace the period ends at {format(Math.round(progress.forecast))} ({percent(progress.forecastAchieved)} of target).
    </p>}
  </div>;
}

function TargetProgress({ metrics, selection, currency }) {
  const rows = [
    { label: "Revenue", progress: targetProgress(metrics.revenue, selection), format: (v) => money(v, currency) },
    { label: "Sales volume", progress: targetProgress(metrics.totalSalesVolume, selection), format: (v) => new Intl.NumberFormat("vi-VN").format(v) },
  ].filter((row) => row.progress);
  if (!rows.length) return null;
  return <article className="insight-panel">
    <h2>Target progress</h2>
    {rows.map((row) => <TargetRow key={row.label} {...row} />)}
  </article>;
}

export function BusinessInsights({ insights, targets, trend }) {
  if (!insights) return <div className="insights">{trend}</div>;
  const { current, previous, selection } = insights;
  const currency = selection.currency;
  const previousLabel = selection.period === "QUARTERLY" ? "previous quarter" : "previous year";
  const stat = (label, key, color, format, inverse) => <Stat label={label} amount={current[key]} format={format} color={color} inverse={inverse}
    change={changePercent(current[key], previous.invoices ? previous[key] : null)} previousLabel={previousLabel} />;
  const costs = costRows(insights.costs);
  return <div className="insights">
    {insights.notices?.map((notice) => <p className="business-warning" role="status" key={notice}>{notice}</p>)}
    <div className="insight-cards">
      <Stat label="Gross margin" amount={current.marginPercent} format={percent} color="#15803d" unit="pts" previousLabel={previousLabel}
        change={current.marginPercent == null || previous.marginPercent == null ? null : Number(current.marginPercent) - Number(previous.marginPercent)} />
      {stat("Total cost", "cost", "#d97706", (v) => money(v, currency), true)}
      {stat("Average invoice value", "averageInvoice", "#075acd", (v) => (v == null ? "—" : money(v, currency)))}
      {stat("Invoices", "invoices", "#7c3aed", (v) => new Intl.NumberFormat("vi-VN").format(v))}
    </div>
    <div className="insight-row">
      <article className="insight-panel"><h2>Revenue, cost and profit by month · {selection.year}</h2>
        <div className="business-chart"><ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={monthRows(insights.months)}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5eaf1" vertical={false} /><XAxis dataKey="name" /><YAxis tickFormatter={compact} />
            <Tooltip formatter={(value) => money(value, currency)} /><Legend />
            <Bar dataKey="revenue" name="Revenue" fill="#075acd" isAnimationActive={false} />
            <Bar dataKey="cost" name="Cost" fill="#a8c7f4" isAnimationActive={false} />
            <Line dataKey="profit" name="Profit" stroke="#15803d" strokeWidth={2} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer></div>
      </article>
      <article className="insight-panel"><h2>Cost structure</h2>
        <div className="business-chart"><ResponsiveContainer width="100%" height="100%">
          <BarChart data={costs} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#e5eaf1" horizontal={false} />
            <XAxis type="number" tickFormatter={compact} /><YAxis type="category" dataKey="name" width={90} />
            <Tooltip formatter={(value, name, item) => `${money(value, currency)} (${percent(item.payload.share)})`} />
            <Bar dataKey="value" name="Cost" fill="#075acd" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer></div>
      </article>
    </div>
    <div className="insight-row">
      {trend}
      <TargetProgress metrics={targets} selection={selection} currency={currency} />
    </div>
    <RankingBoard title="Store ranking" nameHeader="Store" rows={insights.stores} currency={currency} />
    <RankingBoard title="Product performance" nameHeader="Product" rows={insights.products} currency={currency} withImage />
    <p className="business-sync">Cost is product cost from each sale's costing (ingredients, packaging, labor, operation, marketing) plus the platform fee. Fixed costs such as rent are not included.</p>
  </div>;
}
