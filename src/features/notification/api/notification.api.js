import { apiClient, unwrapData } from "../../../services/apiClient.js";

const base = "/api/v1/notifications";
export const notificationsApi = {
  unreadCount: () => apiClient.get(`${base}/unread-count`).then(unwrapData),
  markRead: (id) => apiClient.post(`${base}/${encodeURIComponent(id)}/read`).then(unwrapData),
  capabilities: () => apiClient.get(`${base}/capabilities`).then(unwrapData),
  history: (params) => apiClient.get(base, { params }).then(unwrapData),
  detail: (id) => apiClient.get(`${base}/${encodeURIComponent(id)}`).then(unwrapData),
  retry: (id, acknowledgeDuplicateRisk) => apiClient.post(`${base}/${encodeURIComponent(id)}/retry`, { acknowledgeDuplicateRisk }).then(unwrapData),
};
