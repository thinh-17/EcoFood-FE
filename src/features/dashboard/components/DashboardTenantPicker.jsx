import { CoreMultiSelect } from "@thinh-17/fe-core";

import { tenantLabel } from "../../../lib/tenantLabel.js";
import "./DashboardTenantPicker.css";

const ALL = "__all__";

/** Tenants without access are left out: they can never be selected. */
export function DashboardTenantPicker({ tenants, selected, onChange }) {
  const available = tenants.filter((tenant) => tenant.accessible !== false);
  const all = available.length > 0 && available.every((tenant) => selected.includes(tenant.id));
  const options = [{ value: ALL, label: "All accessible tenants" }, ...available.map((tenant) => ({ value: tenant.id, label: tenantLabel(tenant) }))];
  function change(next) {
    if (next.includes(ALL) !== all) onChange(all ? [] : available.map((tenant) => tenant.id));
    else onChange(next.filter((value) => value !== ALL));
  }
  return <div className="dashboard-tenant-picker">
    <span>Tenant</span>
    <CoreMultiSelect options={options} selected={all ? [ALL, ...selected] : selected} onChange={change}
      placeholder="Select tenants…" searchPlaceholder="Search tenants…" />
  </div>;
}
