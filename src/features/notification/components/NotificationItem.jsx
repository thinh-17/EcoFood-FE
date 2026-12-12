import { FiCheckCircle, FiAlertCircle, FiClock } from "react-icons/fi";
import { StatusBadge } from "../../../components/StatusBadge.jsx";
import { notificationPreview } from "../lib/notification.js";
import "./NotificationPopup.css";

// One notification row, shared by the header bell and the Home page.
export function NotificationItem({ row, onClick }) {
  const Icon = row.status === "SENT" ? FiCheckCircle : row.status === "FAILED" ? FiAlertCircle : FiClock;
  const timestamp = row.sentAt || row.createdAt;
  return <button type="button" className={`eco-notification-item${row.readAt ? "" : " eco-notification-item--unread"}`} onClick={onClick}>
    <Icon size={18} aria-hidden="true" className={`eco-notification-item__icon eco-notification-item__icon--${row.status?.toLowerCase()}`} />
    <span className="eco-notification-item__body"><span className="eco-record-title"><strong>{row.subject || row.type}</strong>{!row.readAt && <span className="eco-unread-tag">New</span>}</span><small>{row.type}</small>
      {row.content && <span className="eco-notification-item__preview">{notificationPreview(row.content)}</span>}
      {row.sendTo && <small>{row.sendTo}</small>}
      <span className="eco-notification-item__meta"><StatusBadge status={row.status} />{timestamp && <time dateTime={timestamp}>{new Date(timestamp).toLocaleString()}</time>}</span>
    </span>
  </button>;
}
