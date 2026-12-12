import { FeedbackMessage } from "../../../components/FeedbackMessage.jsx";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CoreTable } from "@thinh-17/fe-core";
import { CoreButton } from "@thinh-17/fe-core";
import { PageHeader as CorePageHeader } from "../../../components/PageHeader.jsx";
import { StatusBadge } from "../../../components/StatusBadge.jsx";
import { CorePagination as Pagination } from "@thinh-17/fe-core";
import { useAuthStore } from "../../auth/store/authStore.js";
import { decodeJwt } from "../../auth/lib/jwt.js";
import { notificationAccess, notificationEvents, notificationError } from "../lib/notification.js";
import { useNotificationHistory, emptyNotificationFilters } from "../hooks/useNotificationHistory.js";
import { NotificationDetailDialog } from "../components/NotificationDetailDialog.jsx";
import "../components/NotificationPopup.css";
import "./NotificationPage.css";

export function NotificationPage() {
  const token = useAuthStore((s) => s.internalAccessToken);
  const tenantId = useAuthStore((s) => s.tenantId);
  let claims = {};
  try { claims = decodeJwt(token); } catch { /* Authentication guard handles invalid tokens. */ }
  if (!notificationAccess(claims).read) return <section className="notification-page"><CorePageHeader title="Notifications" /><FeedbackMessage tone="warning">An Admin role and notification.read.party permission are required for this tenant.</FeedbackMessage></section>;
  return <NotificationWorkspace key={`${tenantId}:${token}`} />;
}
function NotificationWorkspace() {
  const client = useQueryClient();
  const [selected, setSelected] = useState(null);
  const [filters, setFilters] = useState(emptyNotificationFilters), [page, setPage] = useState(0);
  const { root, capabilities: cap, history } = useNotificationHistory({ filters, page });
  const rights = cap.data || {};
  function filter(name, value) { setFilters((previous) => ({ ...previous, [name]: value })); setPage(0); }
  const error = cap.error || history.error;
  // The Event button keeps rows reachable by keyboard; its click bubbles to onRowClick.
  const columns = [
    { header: "Event", accessorKey: "type", cell: ({ row }) => <button type="button" className={`notification-row-open${row.original.readAt ? "" : " notification-row-open--unread"}`}>
      {!row.original.readAt && <span className="eco-unread-tag eco-unread-tag--leading">New</span>}{row.original.subject || row.original.type}</button> },
    { header: "Recipient", accessorKey: "sendTo" },
    { header: "Sent at", accessorKey: "sentAt", cell: ({ getValue }) => getValue() ? new Date(getValue()).toLocaleString("en-US") : "—" },
    { header: "Status", accessorKey: "status", cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { header: "Error", accessorKey: "lastError", cell: ({ row }) => <span>{row.original.lastError || "—"}{row.original.deliveryUncertain && " (SMTP outcome unknown)"}</span> },
  ];
  return <section className="notification-page">
    <CorePageHeader title="Notifications" description="Track automatic complaint email delivery for this tenant."
      aside={<CoreButton variant="secondary" onClick={() => client.invalidateQueries({ queryKey: root })}>Refresh</CoreButton>} />
    <p className="notification-description">Service complaints notify authorized admins of the invoice tenant. App Platform complaints notify authorized platform admins. The verified complaint reporter is emailed automatically after every admin action. No notification rules are required.</p>
    {cap.isPending && <p role="status">Checking permissions...</p>}
    {cap.data && !rights.read && <FeedbackMessage tone="warning">You have no active notification read permission for this tenant.</FeedbackMessage>}
    {error && <FeedbackMessage error={error}>{notificationError(error)}</FeedbackMessage>}
    {rights.read && <>
      <div className="notification-filters">
        <label>Event<select value={filters.event} onChange={(e) => filter("event", e.target.value)}><option value="">All</option>{notificationEvents.map((event) => <option key={event}>{event}</option>)}</select></label>
        <label>Status<select value={filters.status} onChange={(e) => filter("status", e.target.value)}><option value="">All</option>{["PENDING", "PROCESSING", "RETRY_PENDING", "SENT", "FAILED"].map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>From (local time)<input type="datetime-local" value={filters.from} onChange={(e) => filter("from", e.target.value)} /></label>
        <label>To (local time)<input type="datetime-local" value={filters.to} onChange={(e) => filter("to", e.target.value)} /></label>
      </div>
      <CoreTable columns={columns} data={history.data?.content || []} loading={history.isPending} emptyTitle="No matching notifications." onRowClick={(row) => setSelected(row.id)} />
      <Pagination page={page} hasNext={history.data?.hasNext} onPageChange={setPage} disabled={history.isFetching} label="Notification pagination" />
      {selected && <NotificationDetailDialog id={selected} root={root} onClose={() => setSelected(null)} />}
    </>}
  </section>;
}
