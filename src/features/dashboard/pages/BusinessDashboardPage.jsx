import { FeedbackMessage } from "../../../components/FeedbackMessage.jsx";
import { DashboardTenantPicker } from "../components/DashboardTenantPicker.jsx";
import { DashboardAccessDenied, DashboardNoAccess } from "../components/DashboardAccessDenied.jsx";
import { CoreLoadingState, CoreSelect } from "@thinh-17/fe-core";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { PageHeader as CorePageHeader } from "../../../components/PageHeader.jsx";
import { FiAlertCircle, FiCreditCard, FiDollarSign, FiRefreshCw, FiShoppingBag, FiTrendingUp } from "react-icons/fi";
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useAuthStore } from "../../auth/store/authStore.js";
import { decodeJwt } from "../../auth/lib/jwt.js";
import { businessDashboardApi as api } from "../api/businessDashboard.api.js";
import { KPI_NAMES, canReadBusinessDashboard, dashboardDefaults, dashboardParams, formatDashboardValue, expectedLabel, periodLabel, dashboardError, dashboardChartValue } from "../lib/businessDashboard.js";
import { BusinessInsights } from "../components/BusinessInsights.jsx";
import { useCountUp } from "../hooks/useCountUp.js";
import "./BusinessDashboardPage.css";

export function BusinessDashboardPage() {
  const token = useAuthStore((s) => s.internalAccessToken);
  let claims = {}; try { claims = decodeJwt(token); } catch { /* Auth route handles invalid sessions. */ }
  if (!canReadBusinessDashboard(claims)) return <section className="business-dashboard"><CorePageHeader title="Business Dashboard" /><FeedbackMessage>You do not have Dashboard read access in this tenant.</FeedbackMessage></section>;
  return <DashboardWorkspace key={token} scope={token} />;
}
function DashboardWorkspace({ scope }) {
  const client = useQueryClient(), root = ["business-dashboard", scope];
  const options = useQuery({ queryKey: [...root, "filters"], queryFn: api.filters, retry: false });
  const [draft, setDraft] = useState(null), [kpi, setKpi] = useState("totalSalesVolume");
  const chosen = draft || (options.data ? dashboardDefaults(options.data) : null);
  const params = chosen ? dashboardParams(chosen) : null;
  const ready = !!options.data && !!chosen?.currency && !!chosen?.tenantIds?.length;
  const summary = useQuery({ queryKey: [...root, "summary", params], queryFn: () => api.summary(params), enabled: ready, retry: false });
  const trends = useQuery({ queryKey: [...root, "trends", params], queryFn: () => api.trends(params), enabled: ready, retry: false });
  const comparison = useQuery({ queryKey: [...root, "comparison", params], queryFn: () => api.comparison(params), enabled: ready, retry: false });
  const insights = useQuery({ queryKey: [...root, "insights", params], queryFn: () => api.insights(params), enabled: ready, retry: false });
  function change(field, value) {
    setDraft((previous) => ({ ...(previous || chosen), [field]: value, ...(field === "tenantIds" ? { propositionId: "" } : {}) }));
  }
  const error = options.error || summary.error || trends.error || comparison.error || insights.error;
  const unavailable = error?.response?.status === 403 || error?.response?.status === 401;
  const selectedScope = new Set((options.data?.tenants || []).filter((t) => chosen?.tenantIds.includes(t.id))
    .flatMap((t) => t.scopeTenantIds || [t.id]));
  const availableProps = (options.data?.propositions || []).filter((p) => p.tenantIds.some((id) => selectedScope.has(id)));
  const chartData = (trends.data || []).map((row) => ({ name: periodLabel(row.selection), row,
    actual: dashboardChartValue(row.metrics[kpi]?.actual), expected: dashboardChartValue(row.metrics[kpi]?.expected) }));
  if (options.error?.response?.status === 403 || options.data && !options.data.tenants.some((t) => t.accessible !== false))
    return <DashboardAccessDenied title="Business Dashboard" />;
  return <section className="business-dashboard">
    <CorePageHeader title="Business Dashboard" description="Compare expected and actual performance by tenant, proposition, period and currency." />
    {options.isPending && <CoreLoadingState title="Loading dashboard scope" />}
    {unavailable ? <DashboardNoAccess /> : error && <FeedbackMessage error={error}><FiAlertCircle /> {dashboardError(error)}</FeedbackMessage>}
    {options.data && chosen && <>
      <div className="business-actions"><button className="business-refresh" onClick={() => client.invalidateQueries({ queryKey: root })}><FiRefreshCw /> Refresh</button></div>
      <div className="business-filters">
        <DashboardTenantPicker tenants={options.data.tenants} selected={chosen.tenantIds} onChange={(ids) => change("tenantIds", ids)} />
        <div className="business-field"><span>Proposition</span><CoreSelect aria-label="Proposition" value={chosen.propositionId} onChange={(value) => change("propositionId", value)}
          options={[{ value: "", label: "All within your scope" }, ...availableProps.map((p) => ({ value: p.id, label: p.name }))]} /></div>
        <label>Currency<input disabled value={chosen.currency} /></label>
        <div className="business-field"><span>Year</span><CoreSelect aria-label="Year" value={chosen.year} onChange={(value) => change("year", value)} options={options.data.years.map((y) => ({ value: y, label: String(y) }))} /></div>
        <div className="business-field"><span>Period type</span><CoreSelect aria-label="Period type" value={chosen.period} onChange={(value) => change("period", value)} options={[{ value: "QUARTERLY", label: "Quarterly" }, { value: "YEARLY", label: "Yearly" }]} /></div>
        {chosen.period === "MONTHLY" && <div className="business-field" key="month"><span>Month</span><CoreSelect aria-label="Month" value={chosen.month} onChange={(value) => change("month", value)} options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: String(i + 1) }))} /></div>}
        {chosen.period === "QUARTERLY" && <div className="business-field" key="quarter"><span>Quarter</span><CoreSelect aria-label="Quarter" value={chosen.quarter} onChange={(value) => change("quarter", value)} options={Array.from({ length: 4 }, (_, i) => ({ value: i + 1, label: String(i + 1) }))} /></div>}
      </div>
      {!chosen.tenantIds.length && <p role="status">Select at least one tenant to view dashboard data.</p>}
      {ready && summary.isPending && <CoreLoadingState title="Loading KPIs" />}
      {summary.data && !summary.isError && !unavailable && <>
        <p className="business-period">{periodLabel(summary.data.selection)} · {chosen.currency} · Actual period: Asia/Ho_Chi_Minh</p>
        <div className="business-cards">{Object.entries(KPI_NAMES).map(([name, label]) => <KpiCard key={name} name={name} label={label} metric={summary.data.metrics[name]} selected={kpi === name} onSelect={() => setKpi(name)} />)}</div>
        {summary.data.notices?.map((notice) => <p className="business-warning" role="status" key={notice}>{notice}</p>)}
        {summary.data.metrics.totalSalesVolume.actualStatus === "NO_RECORDED_TRANSACTIONS" && <p role="status">No transactions recorded for the selected filters and period.</p>}
        {insights.isPending && <CoreLoadingState title="Loading insights" />}
        <BusinessInsights insights={insights.isError ? undefined : insights.data} targets={summary.data.metrics} trend={
          <article className="insight-panel">
            <header className="insight-panel__header">
              <h2>Target trend {chosen.year}</h2>
              <CoreSelect className="insight-metric" aria-label="Chart metric" value={kpi} onChange={setKpi} options={Object.entries(KPI_NAMES).map(([value, label]) => ({ value, label }))} />
            </header>
            {trends.isPending && <CoreLoadingState title="Loading trends" />}
            <div className="business-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#e5eaf1" vertical={false} /><XAxis dataKey="name" /><YAxis /><Tooltip content={<KpiTooltip kpi={kpi} />} /><Legend /><Line type="linear" dataKey="actual" name="Actual" stroke={KPI_STYLE[kpi].color} strokeWidth={2} connectNulls={false} isAnimationActive={false} /><Line type="linear" dataKey="expected" name="Expected" stroke="#a8c7f4" connectNulls={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>
          </article>} />
        {comparison.data && (comparison.data.byTenant.length > 0 || comparison.data.byProposition.length > 0)
          && <BreakdownTable comparison={comparison.data} kpi={kpi} options={options.data} />}
        <p className="business-sync">Last updated: {summary.data.lastUpdatedAt ? new Date(summary.data.lastUpdatedAt).toLocaleString("en-US") : "Not available"}.</p>
        <p className="business-sync">Expected values use the current configuration. Quarterly expectations are not split into months. Amounts are converted to {chosen.currency} at the current exchange rates. Costs above budget are not treated as favorable performance.</p>
      </>}
    </>}
  </section>;
}
const KPI_STYLE = {
  revenue: { color: "#075acd", Icon: FiDollarSign },
  totalSalesVolume: { color: "#7c3aed", Icon: FiShoppingBag },
  profit: { color: "#15803d", Icon: FiTrendingUp },
  platformCost: { color: "#d97706", Icon: FiCreditCard },
};
const oneDecimal = (value) => Number(Number(value).toFixed(1));
/** Achievement ring. For costs the percentage is budget used, so going over 100% is the bad side. */
function ProgressRing({ percent, cost }) {
  const value = Number(percent), shown = useCountUp(percent);
  const tone = cost ? (value <= 100 ? "good" : "bad") : value >= 100 ? "good" : value >= 80 ? "near" : "bad";
  return <div className={`kpi-ring kpi-ring--${tone}`}>
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <circle className="kpi-ring__track" cx="18" cy="18" r="15.9155" />
      <circle className="kpi-ring__value" cx="18" cy="18" r="15.9155" strokeDasharray={`${Math.max(0, Math.min(100, value))} 100`} />
    </svg>
    <span className="kpi-ring__text"><b>{oneDecimal(shown)}%</b><small>{cost ? "of budget" : "of target"}</small></span>
  </div>;
}
export function KpiCard({ name, label, metric, selected = false, onSelect }) {
  const missing = metric.actual == null;
  const cost = name.endsWith("Cost");
  const favorable = metric.variance == null ? "neutral" : (cost ? Number(metric.variance) <= 0 : Number(metric.variance) >= 0) ? "favorable" : "unfavorable";
  const { color, Icon } = KPI_STYLE[name] || KPI_STYLE.revenue;
  const actual = useCountUp(metric.actual);
  return <article className={`business-card${selected ? " business-card--selected" : ""}`} data-testid={`kpi-${name}`} style={{ "--kpi": color }}
    role={onSelect ? "button" : undefined} tabIndex={onSelect ? 0 : undefined} aria-pressed={onSelect ? selected : undefined}
    aria-label={onSelect ? label : undefined} onClick={onSelect} onKeyDown={(event) => {
      if (onSelect && ["Enter", " "].includes(event.key)) { event.preventDefault(); onSelect(); }
    }}>
    <header className="kpi-header"><span className="kpi-icon" aria-hidden="true"><Icon /></span><h2>{label}</h2>
      {metric.achievementPercent != null && <ProgressRing percent={metric.achievementPercent} cost={cost} />}
    </header>
    <div className="kpi-figures">
        <strong>{missing ? "—" : formatDashboardValue(actual, metric.unit)}</strong>
        {metric.variance == null
          ? <p className="business-neutral">Variance: Not enough data to compare</p>
          : <p className={`kpi-badge business-${favorable}`}>Variance: {formatDashboardValue(metric.variance, metric.unit)}{metric.variancePercent != null && ` (${oneDecimal(metric.variancePercent)}%)`}</p>}
    </div>
    <p className="business-neutral">Expected: {expectedLabel(metric)}</p>
    {!cost && Number(metric.achievementPercent) >= 100 && <p className="kpi-reached">🎯 Target reached</p>}
    {cost && <small>Budget comparison</small>}
    {missing && metric.actualStatus === "INCOMPLETE" && <p className="business-warning">Insufficient data · {metric.coveredInvoices}/{metric.totalInvoices} invoices with verified data</p>}
    {metric.actualStatus === "NO_RECORDED_TRANSACTIONS" && <small>No transactions recorded</small>}
  </article>;
}
function KpiTooltip({ active, payload, kpi }) {
  const metric = payload?.[0]?.payload?.row?.metrics[kpi];
  if (!active || !metric) return null;
  return <div className="business-tooltip"><p>Actual: {formatDashboardValue(metric.actual, metric.unit)}</p><p>Expected: {expectedLabel(metric)}</p></div>;
}
function BreakdownTable({ comparison, kpi, options }) {
  const rows = comparison.byTenant.length > 1 ? comparison.byTenant : comparison.byProposition;
  return <article className="business-breakdown"><h2>Comparison by {comparison.byTenant.length > 1 ? "Tenant" : "Proposition"}</h2><div className="business-table"><table><thead><tr><th>Scope</th><th>Actual</th><th>Expected</th><th>Variance</th></tr></thead><tbody>{rows.map((row) => {
    const metric = row.summary.metrics[kpi];
    const label = row.tenantId ? options.tenants.find((t) => t.id === row.tenantId)?.name : options.propositions.find((p) => p.id === row.propositionId)?.name;
    return <tr key={`${row.tenantId || ""}/${row.propositionId || ""}`}><td>{label || row.tenantId || row.propositionId}</td><td>{formatDashboardValue(metric.actual, metric.unit)}</td><td>{expectedLabel(metric)}</td><td>{metric.variance == null ? "—" : formatDashboardValue(metric.variance, metric.unit)}</td></tr>;
  })}</tbody></table>{rows.length === 0 && <p>No propositions within your scope.</p>}</div></article>;
}
