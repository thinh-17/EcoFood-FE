import { FeedbackMessage } from "../../../components/FeedbackMessage.jsx";
import { useCallback, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CoreButton, CoreEmptyState, CoreLoadingState, CorePopover } from "@thinh-17/fe-core";
import { FiBell, FiCheckCircle, FiMessageSquare, FiRefreshCw } from "react-icons/fi";
import { StatusBadge } from "../../../components/StatusBadge.jsx";
import { useCustomerComplaintUpdates } from "../hooks/useCustomerComplaintUpdates.js";
import { customerComplaintRoot, customerComplaintUpdates } from "../lib/customerComplaintUpdates.js";
import { complaintError } from "../lib/complaint.js";
import { complaintApi } from "../api/complaint.api.js";
import { unreadBadge } from "../../notification/lib/unreadNotifications.js";
import "../../notification/components/NotificationPopup.css";
import "./CustomerComplaintUpdates.css";

export function CustomerComplaintUpdates({ token, tenantId }) {
  const location = useLocation();
  const history = useCustomerComplaintUpdates(token, tenantId);
  const reads = useQuery({ queryKey: [...customerComplaintRoot(token, tenantId), "reads"], queryFn: complaintApi.readEvents,
    enabled: !!token && !!tenantId, staleTime: 10000, refetchInterval: 15000, retry: false });
  // Until the server answers, show no badge rather than flag everything as unread.
  const readIds = reads.data?.eventIds;
  return <CustomerComplaintUpdatesMenu key={location.key} history={history} token={token} tenantId={tenantId} readIds={readIds} />;
}

function CustomerComplaintUpdatesMenu({ history, token, tenantId, readIds }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  const updates = history.isError ? [] : customerComplaintUpdates(history.data?.content).slice(0, 10);
  const isUnread = (update) => !!readIds && !readIds.includes(update.id);
  const count = updates.filter(isUnread).length;
  const badge = unreadBadge(count);
  const path = (id) => `/customer/complaints?tenant=${encodeURIComponent(tenantId)}${id ? `&complaintId=${encodeURIComponent(id)}` : ""}`;
  // An update counts as read only when it is clicked here.
  function openComplaint(update) {
    const id = update.complaintId;
    close();
    if (isUnread(update)) {
      complaintApi.markRead(id, update.id.slice(id.length + 1))
        .then(() => client.invalidateQueries({ queryKey: [...customerComplaintRoot(token, tenantId), "reads"] }))
        .catch(() => { /* Stays unread; the customer can click it again. */ });
    }
    client.invalidateQueries({ queryKey: [...customerComplaintRoot(token, tenantId), "detail", id] });
  }
  return <div className="customer-complaint-updates">
    <button ref={trigger} type="button" className={`customer-complaint-updates__bell${badge ? " customer-complaint-updates__bell--unread" : ""}`}
      aria-label={badge ? `Complaint updates, ${count} unread` : "Complaint updates"} title={badge ? `${count} unread updates` : "Complaint updates"} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(value => !value)}><FiBell size={20} aria-hidden="true" />{badge && <span className="eco-notification-badge" aria-hidden="true">{badge}</span>}</button>
    <CorePopover open={open} onClose={close} triggerRef={trigger} title="Complaint updates" description="Responses from your service and platform teams"
      headerActions={<CoreButton variant="secondary" size="sm" aria-label="Refresh complaint updates" disabled={history.isFetching} onClick={() => history.refetch()}><FiRefreshCw aria-hidden="true" /></CoreButton>}
      footer={<Link to={path()} onClick={close}>View all complaints</Link>}>
      {history.isPending && <CoreLoadingState title="Loading complaint updates" />}
      {history.isError && <FeedbackMessage error={history.error}><p>{complaintError(history.error)}</p><CoreButton variant="secondary" onClick={() => history.refetch()}>Try again</CoreButton></FeedbackMessage>}
      {history.isSuccess && !updates.length && <CoreEmptyState icon={FiMessageSquare} title="No updates yet" description="Your team's responses will appear here once your complaint is being handled." />}
      {updates.map(update => <Link key={update.id} className={`customer-complaint-updates__item${isUnread(update) ? " customer-complaint-updates__item--unread" : ""}`} to={path(update.complaintId)} onClick={() => openComplaint(update)}>
        <span className="customer-complaint-updates__icon" aria-hidden="true">{["RESOLVED", "CLOSED"].includes(update.status) ? <FiCheckCircle size={18} /> : <FiMessageSquare size={18} />}</span>
        <div><span className="eco-record-title"><strong>{update.title}</strong>{isUnread(update) && <span className="eco-unread-tag">New</span>}</span><span className="customer-complaint-updates__subject">{update.subject}</span><span className="customer-complaint-updates__team">{update.team}</span>
          {update.note && <p>{update.note}</p>}<div className="customer-complaint-updates__meta"><StatusBadge status={update.status} />{update.createdAt && <time dateTime={update.createdAt}>{new Date(update.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</time>}</div>
        </div>
      </Link>)}
    </CorePopover>
  </div>;
}
