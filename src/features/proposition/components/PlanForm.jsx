import { FeedbackMessage } from "../../../components/FeedbackMessage.jsx";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CoreSelect } from "@thinh-17/fe-core";
import { CoreButton } from "@thinh-17/fe-core";
import { savePlan, submitPlan, getCurrencySettings } from "../api/proposition.api.js";
import { getProduct, getProductProcesses } from "../../product/api/product.api.js";
import { useTouched } from "../../../hooks/useTouched.js";
import {
  cloneFromSource,
  errorMessage,
  missingPlanCosts,
  planFormState,
  planPayload,
} from "../lib/proposition.js";
import { Field } from "./PropositionFields.jsx";
import { PlanSourceVersionPicker } from "./PlanSourceVersionPicker.jsx";
import { COUNTRIES } from "../../../constants/countries.js";
import { ProductUnitInput } from "../../product/components/ProductUnitInput.jsx";
import { ProductCategoryInput } from "../../product/components/ProductCategoryInput.jsx";
import { ProductCostingPanel } from "../../product/components/ProductCostingPanel.jsx";

const PLAN_STEPS = ["Definition", "Ingredients", "Recipe", "Costing"];
const STEP_DESCRIPTIONS = [
  "A clone of the approved source product for this Plan — every field below is editable.",
  "Add ingredients, or skip this step.",
  "Define preparation instructions, or skip for ready-to-sell plans.",
  "Set the Plan's own cost and selling price. You can save a Draft without one; approval requires it.",
];

const isQuantityInvalid = (value) => !(value !== "" && Number.isFinite(Number(value)) && Number(value) > 0);
const isDurationInvalid = (value) => !(value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0 && Number.isInteger(Number(value)));

const TENANT_TYPES = [["BRAND", "Brand"], ["ECOSYSTEM_PARTNER", "Ecosystem Partner"]];

export function PlanForm({
  proposition: p,
  plan,
  onCancel,
  onSaved,
  onStepChange,
  extraFooterActions,
  submitAction,
  readOnly = false,
}) {
  const [form, setForm] = useState(() => planFormState(plan, p));
  const [step, setStep] = useState(0);
  const [validation, setValidation] = useState("");
  // Set once a save is attempted without every required cost; a field stops
  // being highlighted as soon as the user fills it in.
  const [costErrorsShown, setCostErrorsShown] = useState(false);
  const invalidCosts = costErrorsShown ? missingPlanCosts(form.costing) : [];
  const { touched, touch, touchAll } = useTouched();
  useEffect(() => { onStepChange?.(step); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const changeRow = (field, index, key, value) => set(field, form[field].map((row, i) => i === index ? { ...row, [key]: value } : row));
  const remove = (field, index) => set(field, form[field].filter((_, i) => i !== index));
  // A Plan binds its own Product, and its own version of that Product —
  // independently of its siblings and of the Proposition itself, which no
  // longer pins a single Product at all. Names for the Select below; the
  // Proposition response only carries ids.
  const products = useQuery({
    queryKey: ["propositions", p.id, "products"],
    queryFn: ({ signal }) =>
      Promise.all((p.productIds ?? []).map((id) => getProduct(id, signal))),
  });
  // A Plan binds its own Product version — independently of its siblings
  // and of the Proposition itself, which no longer pins one at all — so a
  // future change to this specific version only ever affects this Plan.
  const processes = useQuery({
    queryKey: ["products", form.productId, "processes"],
    queryFn: ({ signal }) => getProductProcesses(form.productId, signal),
    enabled: Boolean(form.productId),
  });
  const versions = processes.data ?? [];
  const chooseProduct = (productId) => {
    setForm((current) => ({ ...current, productId, productVersion: "" }));
  };
  const chooseVersion = (version) => {
    const match = versions.find((x) => x.version === version);
    setForm((current) => ({
      ...current,
      productVersion: version,
      // Re-clone from whichever version is picked — that's the whole point
      // of picking one, for a new Plan and an existing Draft/Rejected Plan
      // alike. Just opening the editor never triggers this (no onChange
      // fires on mount), so an untouched existing Plan's own saved content
      // is left alone; only an explicit version switch replaces it.
      ...(match ? cloneFromSource(match) : {}),
    }));
  };
  // The Plan's countries follow from the Sub-Tenants ticked for it.
  const toggleTenant = (id) =>
    setForm((previous) => {
      const ticked = previous.tenantIds.includes(id)
        ? previous.tenantIds.filter((item) => item !== id)
        : [...previous.tenantIds, id];
      const chosen = p.eligibleTenants.filter((t) => ticked.includes(t.id));
      return {
        ...previous,
        tenantIds: chosen.map((t) => t.id),
        regionIds: [...new Set(chosen.map((t) => t.country).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
      };
    });
  // A new Plan always takes the creating Tenant's currency; an existing Plan keeps its own.
  const settings = useQuery({
    queryKey: ["proposition-currency-settings"],
    queryFn: ({ signal }) => getCurrencySettings(signal),
    enabled: !plan,
  });
  const currency = plan ? form.currency : (settings.data?.defaultCurrency ?? form.currency);
  const mutation = useMutation({
    mutationFn: async ({ body, submit }) => {
      const result = await savePlan(p.id, plan?.id, body);
      if (!submit) return result;
      // A brand-new Plan — the only case this fires from (see the
      // "Create & Submit for Review" button below) — comes back appended
      // last to the Proposition's plan list; submitPlan then needs its own
      // id plus the just-updated revision, not the stale one `p` still has.
      const saved = plan ?? result.plans[result.plans.length - 1];
      return submitPlan(p.id, saved.id, result.revision);
    },
    onSuccess: onSaved,
  });
  function goNext() {
    touchAll(["productId", "productVersion", "name", "tenants"]);
    if (step === 0 && (!form.productId || !form.productVersion || !form.name.trim() || !form.tenantIds.length)) {
      setValidation("A source product, its version, Plan name and at least one Sub-Tenant are required.");
      return;
    }
    setValidation("");
    setStep(step + 1);
  }
  function submitWith(submit) {
    touchAll(["productId", "productVersion", "name", "tenants"]);
    try {
      const body = planPayload({ ...form, currency }, p);
      setValidation("");
      mutation.mutate({ body, submit });
    } catch (error) {
      setValidation(error.message);
      if (error.costFields?.length) {
        // Costs live on the last step — show it so the highlighted fields are visible.
        setCostErrorsShown(true);
        setStep(PLAN_STEPS.length - 1);
      }
    }
  }
  function save() {
    submitWith(false);
  }
  const busy = mutation.isPending;
  return (
    <div className="prop-wizard">
      <aside className="prop-stepper" aria-label="Create Plan steps">
        <ol>
          {PLAN_STEPS.map((label, index) => (
            <li
              key={label}
              className={step === index ? "is-current" : step > index ? "is-complete" : ""}
            >
              <CoreButton
                variant="ghost"
                size="sm"
                className="prop-step-button"
                disabled={busy || index > step}
                aria-current={index === step ? "step" : undefined}
                onClick={() => setStep(index)}
              >
                <span>{index + 1}</span>
                {label}
              </CoreButton>
            </li>
          ))}
        </ol>
        <p>Define the Plan, then save it as a Draft.</p>
      </aside>
      <div className="prop-wizard-content">
        <header className="prop-wizard-heading">
          <small>
            STEP {step + 1} OF {PLAN_STEPS.length}
          </small>
          <h2>{PLAN_STEPS[step]}</h2>
          <p>{STEP_DESCRIPTIONS[step]}</p>
        </header>
        <fieldset className="prop-wizard-fields" disabled={busy || readOnly}>
          {step === 0 && (
            <>
              <div className="prop-grid">
                <label
                  className={touched.productId && !form.productId ? "fe-field-invalid" : ""}
                >
                  Source product *
                  <CoreSelect
                    disabled={products.isPending || products.isError}
                    value={form.productId}
                    onChange={(value) => {
                      touch("productId")();
                      chooseProduct(value);
                    }}
                    options={[
                      {
                        value: "",
                        label: products.isPending ? "Loading products..." : "Select a product",
                      },
                      ...(products.data ?? []).map((row) => ({
                        value: row.id,
                        label: row.code ? `${row.name} (${row.code})` : row.name,
                      })),
                    ]}
                  />
                  {products.isError && (
                    <span className="fe-field-error">{errorMessage(products.error)}</span>
                  )}
                  {touched.productId && !form.productId && (
                    <span className="fe-field-error">A source product is required.</span>
                  )}
                </label>
                <label
                  className={touched.productVersion && !form.productVersion ? "fe-field-invalid" : ""}
                >
                  Source product version *
                  <PlanSourceVersionPicker
                    value={form.productVersion === "" ? null : form.productVersion}
                    versions={versions}
                    loading={processes.isPending}
                    disabled={processes.isPending || processes.isError}
                    onChange={(version) => {
                      touch("productVersion")();
                      chooseVersion(version);
                    }}
                  />
                  {processes.isError && (
                    <span className="fe-field-error">
                      {errorMessage(processes.error)}
                    </span>
                  )}
                  {touched.productVersion && !form.productVersion && (
                    <span className="fe-field-error">
                      A source product version is required.
                    </span>
                  )}
                </label>
                <Field
                  label="Plan name *"
                  required
                  value={form.name}
                  onChange={(value) => set("name", value)}
                  onBlur={touch("name")}
                  labelClassName={touched.name && !form.name.trim() ? "fe-field-invalid" : ""}
                  error={
                    touched.name &&
                    !form.name.trim() && <span className="fe-field-error">Plan name is required.</span>
                  }
                />
                {plan?.code && (
                  <label>
                    Plan code
                    <input disabled value={plan.code} />
                  </label>
                )}
              </div>
              <fieldset className={touched.tenants && !form.tenantIds.length ? "prop-tenant-picker fe-field-invalid" : "prop-tenant-picker"}>
                <legend>Sub-Tenants *</legend>
                {TENANT_TYPES.map(([type, label]) => {
                  const tenants = p.eligibleTenants.filter((t) => t.partnerType === type);
                  return tenants.length > 0 && (
                    <div key={type}>
                      <strong>{label}</strong>
                      {tenants.map((tenant) => (
                        <label className="prop-check" key={tenant.id}>
                          <input
                            type="checkbox"
                            checked={form.tenantIds.includes(tenant.id)}
                            disabled={!tenant.country}
                            onChange={() => { touch("tenants")(); toggleTenant(tenant.id); }}
                          />
                          {tenant.name} ({COUNTRIES.find((c) => c.code === tenant.country)?.name ?? tenant.country ?? "no onboarding country"})
                        </label>
                      ))}
                    </div>
                  );
                })}
                {touched.tenants && !form.tenantIds.length && (
                  <span className="fe-field-error">Select at least one Sub-Tenant.</span>
                )}
              </fieldset>
              <ProductCategoryInput value={form.category} onChange={(value) => set("category", value)} />
              <label>
                Description
                <textarea
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                />
              </label>
            </>
          )}
          {step === 1 && (
            <>
              <div className="prop-section-heading">
                <h3>Ingredients ({form.ingredients.length})</h3>
                <CoreButton
                  variant="secondary"
                  size="sm"
                  onClick={() => set("ingredients", [...form.ingredients, { name: "", quantity: "", unit: "g", note: "" }])}
                >
                  + Add ingredient
                </CoreButton>
              </div>
              {!form.ingredients.length && <p className="prop-muted">No ingredients added. You can continue without them.</p>}
              {form.ingredients.map((item, index) => {
                const nameInvalid = touched[`ingredient-name-${index}`] && !item.name.trim();
                const quantityInvalid = touched[`ingredient-quantity-${index}`] && isQuantityInvalid(item.quantity);
                return (
                  <div className="prop-subcard" key={index}>
                    <div className="prop-ingredient-row">
                      <Field
                        label="Ingredient name *"
                        value={item.name}
                        onChange={(value) => changeRow("ingredients", index, "name", value)}
                        onBlur={touch(`ingredient-name-${index}`)}
                        labelClassName={nameInvalid ? "fe-field-invalid" : ""}
                        error={nameInvalid && <span className="fe-field-error">Ingredient name is required.</span>}
                      />
                      <Field
                        label="Quantity *"
                        type="number"
                        min="0"
                        step="any"
                        value={item.quantity}
                        onChange={(value) => changeRow("ingredients", index, "quantity", value)}
                        onBlur={touch(`ingredient-quantity-${index}`)}
                        labelClassName={quantityInvalid ? "fe-field-invalid" : ""}
                        error={quantityInvalid && <span className="fe-field-error">Quantity is required.</span>}
                      />
                      <ProductUnitInput value={item.unit} onChange={(value) => changeRow("ingredients", index, "unit", value)} />
                      <CoreButton variant="secondary" size="sm" onClick={() => remove("ingredients", index)}>
                        Remove
                      </CoreButton>
                    </div>
                    <Field label="Note" value={item.note} onChange={(value) => changeRow("ingredients", index, "note", value)} />
                  </div>
                );
              })}
            </>
          )}
          {step === 2 && (
            <>
              <label className="prop-check">
                <input type="checkbox" checked={form.recipeEnabled} onChange={(e) => set("recipeEnabled", e.target.checked)} />
                Enable recipe
              </label>
              {form.recipeEnabled ? (
                <>
                  <Field label="Recipe name" value={form.recipeName} onChange={(value) => set("recipeName", value)} />
                  <div className="prop-grid">
                    <Field label="Preparation time (minutes)" type="number" min="0" step="1" value={form.preparationMinutes} onChange={(value) => set("preparationMinutes", value)} />
                    <Field label="Cooking time (minutes)" type="number" min="0" step="1" value={form.cookingMinutes} onChange={(value) => set("cookingMinutes", value)} />
                  </div>
                  {form.steps.map((item, index) => {
                    const stepNameInvalid = touched[`step-name-${index}`] && !item.name.trim();
                    const durationInvalid = touched[`step-duration-${index}`] && isDurationInvalid(item.durationMinutes);
                    return (
                      <div className="prop-subcard" key={index}>
                        <strong>Step {index + 1}</strong>
                        <div className="prop-grid">
                          <Field
                            label="Step name *"
                            value={item.name}
                            onChange={(value) => changeRow("steps", index, "name", value)}
                            onBlur={touch(`step-name-${index}`)}
                            labelClassName={stepNameInvalid ? "fe-field-invalid" : ""}
                            error={stepNameInvalid && <span className="fe-field-error">Step name is required.</span>}
                          />
                          <Field
                            label="Duration (minutes) *"
                            type="number"
                            min="0"
                            step="1"
                            value={item.durationMinutes}
                            onChange={(value) => changeRow("steps", index, "durationMinutes", value)}
                            onBlur={touch(`step-duration-${index}`)}
                            labelClassName={durationInvalid ? "fe-field-invalid" : ""}
                            error={durationInvalid && <span className="fe-field-error">Duration (minutes) is required.</span>}
                          />
                        </div>
                        <Field label="Instructions" value={item.description} onChange={(value) => changeRow("steps", index, "description", value)} />
                        <CoreButton variant="secondary" size="sm" onClick={() => remove("steps", index)}>
                          Remove step
                        </CoreButton>
                      </div>
                    );
                  })}
                  <CoreButton
                    variant="secondary"
                    size="sm"
                    onClick={() => set("steps", [...form.steps, { name: "", description: "", durationMinutes: 0 }])}
                  >
                    + Add step
                  </CoreButton>
                  <Field label="Recipe note" value={form.recipeNote} onChange={(value) => set("recipeNote", value)} />
                </>
              ) : (
                <p className="prop-muted">No recipe required. Continue to costing.</p>
              )}
            </>
          )}
          {step === 3 && (
            <>
              <label>
                Currency
                <input disabled value={currency} />
                <small>Set by the Tenant's onboarding country. Applies to all costs and the selling price.</small>
              </label>
              <ProductCostingPanel currency={currency} costing={form.costing} onChange={(value) => set("costing", value)} showBasePrice={false} invalidFields={invalidCosts} />
              <div className="prop-subcard">
                <strong>Selling price</strong>
                <div className="prop-grid">
                  <Field label="Selling price" type="number" min="0" step="any" value={form.sellingPrice} onChange={(value) => set("sellingPrice", value)} />
                  <label>
                    Currency
                    <input disabled value={currency} />
                  </label>
                </div>
                <Field label="Pricing note" value={form.pricingNote} onChange={(value) => set("pricingNote", value)} />
              </div>
              <p className="prop-muted">You may save a draft without a selling price; it's required before submitting for review.</p>
            </>
          )}
        </fieldset>
        {(validation || mutation.isError) && (
          <FeedbackMessage error={mutation.error}>
            {validation || errorMessage(mutation.error)}
            {mutation.error?.response?.status === 409 &&
              " Close and reopen to load the latest revision."}
          </FeedbackMessage>
        )}
        <footer className="prop-actions prop-wizard-actions">
          <CoreButton variant="secondary" disabled={busy} onClick={onCancel}>
            {readOnly ? "Close" : "Cancel"}
          </CoreButton>
          {step > 0 && (
            <CoreButton variant="secondary" disabled={busy} onClick={() => setStep(step - 1)}>
              Back
            </CoreButton>
          )}
          {extraFooterActions}
          {!readOnly && step === 1 && (
            <CoreButton variant="secondary" disabled={busy} onClick={() => { set("ingredients", []); setStep(2); }}>
              Skip ingredients
            </CoreButton>
          )}
          {!readOnly && step === 2 && (
            <CoreButton variant="secondary" disabled={busy} onClick={() => { set("recipeEnabled", false); setStep(3); }}>
              Skip recipe
            </CoreButton>
          )}
          {!readOnly && step >= 1 && (
            <CoreButton loading={busy} onClick={save}>
              Save Plan
            </CoreButton>
          )}
          {step < PLAN_STEPS.length - 1 ? (
            <CoreButton disabled={busy} onClick={goNext}>
              Next
            </CoreButton>
          ) : (
            submitAction ??
            // A brand-new Plan — an existing one goes through PlanDetail's
            // own submitAction instead. A selling price is required before
            // submit (see PropositionValidation.plan's approving check), so
            // gate it the same way Save Plan already tolerates its absence.
            (!readOnly && !plan && (
              <CoreButton
                loading={busy}
                disabled={busy || !form.sellingPrice}
                onClick={() => submitWith(true)}
              >
                Create & Submit for Review
              </CoreButton>
            ))
          )}
        </footer>
      </div>
    </div>
  );
}
