import { formatDashboardValue } from "./businessDashboard.js";

export const COST_LABELS = {
  ingredient: "Ingredients", packaging: "Packaging", labor: "Labor", operation: "Operation",
  marketing: "Marketing", platform: "Platform fee",
};

export function money(value, currency) { return formatDashboardValue(value, currency); }

export function changePercent(current, previous) {
  if (current == null || previous == null || Number(previous) === 0) return null;
  return ((Number(current) - Number(previous)) / Math.abs(Number(previous))) * 100;
}

export function percent(value) {
  return value == null ? "—" : `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(Number(value))}%`;
}

export function costRows(costs = {}) {
  const rows = Object.entries(COST_LABELS).map(([key, name]) => ({ key, name, value: Number(costs[key] || 0) }));
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  return rows.map((row) => ({ ...row, share: total ? (row.value / total) * 100 : 0 })).sort((a, b) => b.value - a.value);
}

export function monthRows(months = []) {
  return months.map((m) => ({ name: `M${m.month}`, revenue: Number(m.revenue), cost: Number(m.cost), profit: Number(m.profit) }));
}

// Calendar days are compared in Vietnam time, the same zone the actual figures use.
function vietnamDay(date) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(date).split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

/** Progress against the revenue target; a forecast only while the period is still running. */
export function targetProgress(metric, selection, now = new Date()) {
  if (metric?.actual == null || metric.expected == null || Number(metric.expected) === 0) return null;
  const actual = Number(metric.actual), expected = Number(metric.expected);
  const firstMonth = selection.period === "QUARTERLY" ? (selection.quarter - 1) * 3 : 0;
  const start = Date.UTC(selection.year, firstMonth, 1);
  const end = Date.UTC(selection.year, firstMonth + (selection.period === "QUARTERLY" ? 3 : 12), 1);
  const today = vietnamDay(now);
  const running = today >= start && today < end;
  const forecast = running ? (actual * (end - start)) / (today + 86400000 - start) : null;
  return { actual, expected, achieved: (actual / expected) * 100, forecast, forecastAchieved: forecast == null ? null : (forecast / expected) * 100 };
}

/** "Kdrink Coffee Ben Thanh" -> "BT": store names share their first words, so the last two tell them apart. */
export function initials(name) {
  return String(name ?? "").trim().split(/\s+/).slice(-2).map((word) => word.charAt(0).toUpperCase()).join("");
}
