import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { FiBell, FiLayers, FiRefreshCw } from "react-icons/fi";
import { CoreButton, CoreEmptyState, CoreLoadingState, CorePagination as Pagination } from "@thinh-17/fe-core";

import { FeedbackMessage } from "../../../../components/FeedbackMessage.jsx";
import { PageHeader as CorePageHeader } from "../../../../components/PageHeader.jsx";
import { useActiveTenant } from "../../../tenant/context/TenantProvider.jsx";
import { useAuthStore } from "../../../auth/store/authStore.js";
import { decodeJwt } from "../../../auth/lib/jwt.js";
import { useNotificationHistory } from "../../../notification/hooks/useNotificationHistory.js";
import { NotificationItem } from "../../../notification/components/NotificationItem.jsx";
import { NotificationDetailDialog } from "../../../notification/components/NotificationDetailDialog.jsx";
import { notificationAccess, notificationError } from "../../../notification/lib/notification.js";
import "./HomePage.css";

export function HomePage() {
    const { selectedTenant } = useActiveTenant();
    const token = useAuthStore((state) => state.internalAccessToken);
    const tenantId = useAuthStore((state) => state.tenantId);
    let claims = {};
    try { claims = decodeJwt(token) || {}; } catch { /* Authentication guard handles invalid tokens. */ }

    return (
        <div className="eco-home">
            <CorePageHeader
                eyebrow="EcoFood Platform / Home"
                title="Welcome to EcoFood"
                description="Your latest notifications in one place."
                aside={
                    selectedTenant && (
                        <div className="eco-home__tenant">
                            <FiLayers size={16} aria-hidden="true" />
                            <span>{selectedTenant.name}</span>
                        </div>
                    )
                }
            />

            {notificationAccess(claims).read ? (
                <HomeNotifications key={`${tenantId}:${token}`} />
            ) : (
                <CoreEmptyState
                    icon={FiBell}
                    title="No notifications for your account"
                    description="Notifications are shown to tenant administrators."
                />
            )}
        </div>
    );
}

function HomeNotifications() {
    const navigate = useNavigate();
    const client = useQueryClient();
    const [page, setPage] = useState(0);
    const [selected, setSelected] = useState(null);
    const { root, capabilities, history } = useNotificationHistory({ page });
    const canRead = !!capabilities.data?.read;
    const error = capabilities.error || history.error;
    const rows = history.data?.content ?? [];

    return (
        <section aria-labelledby="home-notifications-title">
            <div className="eco-home__section-header">
                <h2 id="home-notifications-title">Notifications</h2>
                <div className="eco-home__actions">
                    <CoreButton size="sm" variant="secondary" onClick={() => client.invalidateQueries({ queryKey: root })}>
                        <FiRefreshCw aria-hidden="true" /> Refresh
                    </CoreButton>
                    <CoreButton size="sm" onClick={() => navigate("/notifications")}>View all</CoreButton>
                </div>
            </div>

            {(capabilities.isPending || (canRead && history.isPending)) && <CoreLoadingState title="Loading notifications" />}
            {error && <FeedbackMessage error={error}>{notificationError(error)}</FeedbackMessage>}
            {!error && capabilities.isSuccess && !canRead && (
                <FeedbackMessage tone="warning">You do not have notification access in this tenant.</FeedbackMessage>
            )}
            {!error && canRead && history.isSuccess && !rows.length && (
                <CoreEmptyState icon={FiBell} title="No notifications yet" />
            )}
            {!error && canRead && rows.length > 0 && (
                <>
                    <div className="eco-home__notifications">
                        {rows.map((row) => <NotificationItem key={row.id} row={row} onClick={() => setSelected(row.id)} />)}
                    </div>
                    <Pagination page={page} hasNext={history.data?.hasNext} onPageChange={setPage}
                        disabled={history.isFetching} label="Notification pagination" />
                </>
            )}

            {selected && <NotificationDetailDialog id={selected} root={root} onClose={() => setSelected(null)} />}
        </section>
    );
}
