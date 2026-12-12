export function canUseNotificationRole(roles) {
  return Array.isArray(roles) && roles.some((role) => ["TENANT_ADMIN", "MASTER_ADMIN", "ENTERPRISE_ADMIN", "ECO_ADMIN"].includes(role));
}
export function notificationAccess(claims = {}) {
  const admin = canUseNotificationRole(claims.roles);
  const permissions = Array.isArray(claims.permissions) ? claims.permissions : [];
  return {
    read: admin && permissions.includes("notification.read.party"),
    retry: admin && permissions.includes("notification.read.party") && permissions.includes("notification.retry.party"),
  };
}
export const notificationEvents = ["COMPLAINT_CREATED", "COMPLAINT_ACCEPTED", "COMPLAINT_RESPONDED", "COMPLAINT_INFO_REQUESTED", "COMPLAINT_RESUMED", "COMPLAINT_RESOLVED"];
export function notificationComplaintPath(notification) {
  if (!notificationEvents.includes(notification?.type) || typeof notification.complaintId !== "string" || !notification.complaintId.trim()) return null;
  return `/complaints?complaintId=${encodeURIComponent(notification.complaintId)}`;
}
// Complaint emails are stored as full HTML documents; other messages are plain text.
export const isHtmlContent = (content) => /^\s*<!DOCTYPE html/i.test(content || "");
export function notificationPreview(content = "") {
  if (!isHtmlContent(content)) return content;
  return content.replace(/<head\b[\s\S]*?<\/head>|<!--[\s\S]*?-->|<!DOCTYPE[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(lt|gt|quot|#39|nbsp|ndash|amp);/g, (_, name) => ({ lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " ", ndash: "–", amp: "&" })[name])
    .replace(/\s+/g, " ").trim();
}
export function notificationError(error) {
  const status = error?.response?.status;
  return ({ 400: "Invalid notification request.",
    401: "Your session has expired. Please sign in again.",
    403: "You do not have permission to perform this action.",
    404: "The notification is unavailable in this tenant.",
    409: "The record has changed. Refresh before continuing." })[status]
    || "Unable to process the request. Please try again.";
}
export function historyParams(filters, page) {
  const result = { page, size: 20, event: filters.event || undefined, status: filters.status || undefined };
  if (filters.from) result.from = new Date(filters.from).toISOString();
  if (filters.to) result.to = new Date(filters.to).toISOString();
  return result;
}

// The preview shows the email as sent, but its links and buttons must not be usable.
export function readOnlyEmailHtml(html) {
  return String(html || "").replace(/<(a|area)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi,
    (tag) => tag.replace(/\s(?:xlink:)?href\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, ""));
}
