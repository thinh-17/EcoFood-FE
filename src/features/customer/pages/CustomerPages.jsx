import { FeedbackMessage } from "../../../components/FeedbackMessage.jsx";
import { CoreLoadingState } from "@thinh-17/fe-core";
import { CorePagination as Pagination } from "@thinh-17/fe-core";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CoreCard, CoreTable } from "@thinh-17/fe-core";
import { CoreButton } from "@thinh-17/fe-core";
import { PageHeader as CorePageHeader } from "../../../components/PageHeader.jsx";
import { FiFileText, FiMessageSquare } from "react-icons/fi";
import { useAuthStore } from "../../auth/store/authStore.js";
import { customerApi as api } from "../api/customer.api.js";
import { finishCustomerAuth } from "../lib/customerAuth.js";
import { CustomerLogin } from "../components/CustomerLogin.jsx";
import { useCustomerProfile } from "../hooks/useCustomerProfile.js";
import { customerMoney, customerError, customerInvoicePath } from "../lib/customer.lib.js";
import "./CustomerPages.css";

export function CustomerLoginPage() {
  const [params] = useSearchParams();
  const tenant = useAuthStore((s) => s.tenantId);
  return (
    <main className="eco-module-page customer-page">
      <CorePageHeader
        eyebrow="EcoFood Platform / Customer"
        title="Customer Login"
        description="Sign in through Keycloak."
      />
      <CustomerLogin tenant={params.get("tenant") || tenant} />
    </main>
  );
}

export function CustomerCallbackPage() {
  const started = useRef(false);
  const navigate = useNavigate();
  const [error, setError] = useState("");
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    window.history.replaceState({}, "", window.location.pathname);
    finishCustomerAuth(params)
      .then((path) => navigate(path, { replace: true }))
      .catch((e) => setError(customerError(e)));
  }, [navigate]);
  return (
    <main className="eco-module-page customer-page">
      {error ? (
        <>
          <FeedbackMessage error={error}>
            {error}
          </FeedbackMessage>
          <Link to="/customer/login">Log in again</Link>
        </>
      ) : (
        <CoreLoadingState title="Verifying your sign-in" />
      )}
    </main>
  );
}

export function CustomerPortalPage() {
  const bearer = useAuthStore((s) => s.internalAccessToken);
  const currentTenant = useAuthStore((s) => s.tenantId);
  const [params] = useSearchParams();
  const { invoiceId } = useParams();
  const navigate = useNavigate();
  const profile = useCustomerProfile();
  const [page, setPage] = useState(0);
  const history = useQuery({
    queryKey: ["customer", bearer, "invoices", page],
    queryFn: () => api.invoices(page),
    enabled: !!profile.data && !invoiceId,
    retry: false,
  });
  const detail = useQuery({
    queryKey: ["customer", bearer, "invoice", invoiceId],
    queryFn: () => api.invoice(invoiceId),
    enabled: !!profile.data && !!invoiceId,
    retry: false,
  });
  const invoiceColumns = [
    {
      accessorKey: "id",
      header: "Invoice",
      // The button keeps the row reachable by keyboard; its click bubbles to onRowClick.
      cell: ({ row }) => <button type="button" className="customer-row-id">{row.original.id}</button>,
    },
    { accessorKey: "receivedAt", header: "Received date", cell: ({ getValue }) => date(getValue()) },
    {
      accessorKey: "totalAmount",
      header: "Total",
      cell: ({ row }) => customerMoney(row.original.totalAmount, row.original.currency),
    },
  ];

  return (
    <section className="eco-module-page customer-page">
      <CorePageHeader
        eyebrow="EcoFood Platform / Customer"
        title={invoiceId ? "Invoice details" : "Purchase History"}
        description="View the invoices linked to your Customer account."
      />
      {!bearer && <CustomerLogin tenant={params.get("tenant") || currentTenant} invoiceId={invoiceId} />}
      {bearer && profile.isPending && <CoreLoadingState title="Loading profile" />}
      {profile.error && (
        <>
          <FeedbackMessage error={profile.error}>
            {customerError(profile.error)}
          </FeedbackMessage>
          <CustomerLogin tenant={params.get("tenant") || currentTenant} invoiceId={invoiceId} />
        </>
      )}
      {(detail.error || history.error) && (
        <FeedbackMessage error={detail.error || history.error}>
          {customerError(detail.error || history.error)}
        </FeedbackMessage>
      )}
      {profile.data && (
        <>
          {!invoiceId && (
            <>
              <p className="customer-greeting">
                <em>Hi {profile.data.email}</em>
              </p>
              <CoreCard className="customer-panel">
                <h2>
                  <FiFileText /> Purchase History
                </h2>
                <CoreTable
                  columns={invoiceColumns}
                  data={history.data?.content ?? []}
                  loading={history.isPending}
                  onRowClick={(row) => navigate(customerInvoicePath(row.id, profile.data.tenantId))}
                  emptyTitle="No linked invoices yet."
                />
                <Pagination page={page} hasNext={history.data?.hasNext} onPageChange={setPage} disabled={history.isFetching} label="Purchase history pagination" />
              </CoreCard>
            </>
          )}
          {invoiceId && detail.isPending && <CoreLoadingState title="Loading invoice details" />}
          {invoiceId && detail.data && (
            <>
              <InvoiceContent invoice={detail.data} />
              <CoreCard className="customer-panel customer-help">
                <span className="customer-help__symbol"><FiMessageSquare size={22} aria-hidden="true" /></span>
                <div className="customer-help__text">
                  <h2>Need help with this invoice?</h2>
                  <p>File a service complaint and track the response in Customer Care.</p>
                </div>
                <CoreButton onClick={() => navigate(`/customer/complaints?invoiceId=${encodeURIComponent(invoiceId)}`)}>
                  File a complaint
                </CoreButton>
              </CoreCard>
            </>
          )}
        </>
      )}
    </section>
  );
}

function date(value) {
  return value ? new Date(value).toLocaleString("en-US") : "Unknown";
}

export function InvoiceContent({ invoice }) {
  const itemColumns = [
    { accessorKey: "productName", header: "Product" },
    { accessorKey: "quantity", header: "Qty" },
    {
      accessorKey: "unitPrice",
      header: "Unit price",
      cell: ({ row }) => customerMoney(row.original.unitPrice, invoice.currency),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => customerMoney(row.original.amount, invoice.currency),
    },
  ];
  return (
    <CoreCard className="customer-panel">
      <h2>Invoice {invoice.id}</h2>
      {(invoice.tenantId || invoice.tenantName) && <p>Submitted by tenant: {invoice.tenantName || invoice.tenantId}</p>}
      <p>Received date: {date(invoice.receivedAt)}</p>
      <CoreTable columns={itemColumns} data={invoice.items || []} emptyTitle="No items on this invoice." />
      <p className="customer-total">Total: {customerMoney(invoice.totalAmount, invoice.currency)}</p>
    </CoreCard>
  );
}
