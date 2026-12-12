import { useQuery } from "@tanstack/react-query";
import { invoiceDashboardApi as api } from "../api/invoiceDashboard.api.js";
export function useInvoiceTenants(scope) {
  return useQuery({ queryKey: ["invoice-dashboard", scope, "tenants"], queryFn: api.tenants, retry: false });
}
