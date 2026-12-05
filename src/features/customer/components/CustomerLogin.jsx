import { FeedbackMessage } from "../../../components/FeedbackMessage.jsx";
import { CoreLoadingState } from "@thinh-17/fe-core";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CoreCard, CoreEmptyState } from "@thinh-17/fe-core";
import { CoreButton } from "@thinh-17/fe-core";
import { FiLayers } from "react-icons/fi";
import { customerApi } from "../api/customer.api.js";
import { customerError } from "../lib/customer.lib.js";
import { startCustomerAuth } from "../lib/customerAuth.js";

export function CustomerLogin({ tenant, token = "", invoiceId = "" }) {
  const [error, setError] = useState("");
  const defaultTenant = useQuery({ queryKey: ["customer-default-tenant"], queryFn: customerApi.defaultTenant,
    enabled: !tenant, retry: false });
  const effectiveTenant = tenant || defaultTenant.data?.tenantId;
  const config = useQuery({ queryKey: ["customer-login", effectiveTenant],
    queryFn: () => customerApi.config(effectiveTenant), enabled: !!effectiveTenant, retry: false });
  async function begin() {
    try { setError(""); await startCustomerAuth(config.data, false, token, invoiceId); }
    catch (failure) { setError(customerError(failure)); }
  }
  if (!effectiveTenant) {
    if (defaultTenant.isFetching) return <CoreLoadingState title="Loading sign-in configuration" />;
    return <CoreEmptyState icon={FiLayers} title="Tenant not specified"
      description={defaultTenant.error ? customerError(defaultTenant.error)
        : "Open the Customer Portal from your tenant domain, or from an invoice link, so we can identify the Tenant."} />;
  }
  return <CoreCard className="customer-panel">
    {config.isFetching && <CoreLoadingState title="Loading sign-in configuration" />}
    {(config.error || error) && <FeedbackMessage error={config.error}>{error || customerError(config.error)}</FeedbackMessage>}
    {config.data && <>
      <p>{token ? "Sign in as a Customer to confirm the invoice link and receive a confirmation email."
        : "Sign-in and email verification are handled by Keycloak."}</p>
      <div className="customer-actions">
        <CoreButton onClick={() => begin()}>Log in{token ? " & link invoice" : ""}</CoreButton>
      </div>
    </>}
  </CoreCard>;
}
