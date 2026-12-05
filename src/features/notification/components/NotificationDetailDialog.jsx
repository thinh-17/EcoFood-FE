import { FeedbackMessage } from "../../../components/FeedbackMessage.jsx";
import { CoreLoadingState } from "@thinh-17/fe-core";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowRight, FiMessageSquare, FiRefreshCw } from "react-icons/fi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CoreModal } from "@thinh-17/fe-core";
import { CoreButton } from "@thinh-17/fe-core";
import { StatusBadge } from "../../../components/StatusBadge.jsx";
import { notificationsApi as api } from "../api/notification.api.js";
import { isHtmlContent, notificationComplaintPath, notificationError, readOnlyEmailHtml } from "../lib/notification.js";
import "./NotificationPopup.css";

export function NotificationDetailDialog({ id, root, onClose }) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const capabilities = useQuery({ queryKey: [...root, "capabilities"], queryFn: api.capabilities, enabled: !!id, staleTime: 15000 });
  const retry = useMutation({ mutationFn: (item) => api.retry(item.id, !!item.deliveryUncertain),
    onSuccess: () => client.invalidateQueries({ queryKey: root }) });
  const { mutate: markRead } = useMutation({ mutationFn: api.markRead,
    // Refresh the badge and the highlighted rows in both the popup and the history table.
    onSuccess: () => Promise.all(["unread-count", "history"].map((key) => client.invalidateQueries({ queryKey: [...root, key] }))) });
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  const detail = useQuery({ queryKey: [...root, "detail", id], queryFn: () => api.detail(id),
    enabled: !!id, refetchInterval: 15000, staleTime: 10000 });
  useEffect(() => {
    if (id && detail.data?.id === id && !detail.isError) markRead(id);
  }, [id, detail.data?.id, detail.isError, markRead]);
  useEffect(() => {
    if (!id) return;
    const previous = document.activeElement;
    const dialog = document.querySelector(".notification-detail-dialog");
    dialog?.querySelector("button")?.focus();
    function keydown(event) {
      if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); closeRef.current(); }
      if (event.key !== "Tab") return;
      const items = [...dialog.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')].filter((item) => item.getClientRects().length);
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0]?.focus(); }
    }
    document.addEventListener("keydown", keydown, true);
    return () => { document.removeEventListener("keydown", keydown, true); if (previous?.isConnected) previous.focus(); };
  }, [id]);
  const row = detail.data;
  const complaintPath = row && notificationComplaintPath(row);
  const canRetry = !!capabilities.data?.retry && !detail.isError && row?.type !== "INVOICE_PAID" && row?.status === "FAILED";
  function resend() {
    if (!row.deliveryUncertain || window.confirm("SMTP may have accepted this email. Retrying may send a duplicate. Send it again?")) retry.mutate(row);
  }
  return <CoreModal isOpen={!!id} title="Notification details" size="lg" onClose={onClose} className="notification-detail-dialog"
    footer={<>
      <CoreButton variant="secondary" onClick={onClose}>Close</CoreButton>
      {canRetry && <CoreButton loading={retry.isPending} disabled={retry.isPending} onClick={resend}><FiRefreshCw aria-hidden="true" /> Retry</CoreButton>}
    </>}>
    {detail.isPending && <CoreLoadingState title="Loading notification details" />}
    {detail.isError && <FeedbackMessage error={detail.error}><p>{notificationError(detail.error)}</p><CoreButton variant="secondary" onClick={() => detail.refetch()}>Retry</CoreButton></FeedbackMessage>}
    {row && !detail.isError && <article className="notification-detail">
      <h3>{row.subject || row.type}</h3>
      {retry.error && <FeedbackMessage error={retry.error}>{notificationError(retry.error)}</FeedbackMessage>}
      {complaintPath && <aside className="notification-complaint">
        <span className="notification-complaint__symbol"><FiMessageSquare size={20} aria-hidden="true" /></span>
        <div className="notification-complaint__text">
          <strong>Related complaint</strong>
          <span>Open the complaint to review its history and respond.</span>
        </div>
        <CoreButton onClick={() => { onClose(); navigate(complaintPath); }}>View complaint detail <FiArrowRight aria-hidden="true" /></CoreButton>
      </aside>}
      <dl className="notification-detail-grid">
        <div><dt>Sender</dt><dd>{row.sendFrom || "—"}</dd></div>
        <div><dt>Recipient</dt><dd>{row.sendTo || "—"}</dd></div>
        <div><dt>Event</dt><dd>{row.type || "—"}</dd></div>
        <div><dt>Submission ID</dt><dd>{row.submissionId || "—"}</dd></div>
        <div><dt>Delivery status</dt><dd><StatusBadge status={row.status} /></dd></div>
        <div><dt>Retry attempts</dt><dd>{row.totalAttempts ?? "—"}</dd></div>
        <div><dt>Error</dt><dd>{row.lastError || "—"}{row.deliveryUncertain && " (SMTP outcome unknown)"}</dd></div>
      </dl>
      <h4>Email content</h4>
      {isHtmlContent(row.content)
        ? <iframe className="notification-detail__email" title="Email content" sandbox="" srcDoc={readOnlyEmailHtml(row.content)} />
        : <pre>{row.content || "—"}</pre>}
    </article>}
  </CoreModal>;
}
