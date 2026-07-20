'use client';

import ReorderControls from './ReorderControls';
import { moveItem, withOrder, tempId } from '@/lib/reorder';

const CURRENCY_SYMBOL = { USD: '$', EUR: '€', GBP: '£', INR: '₹' };
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR'];

export default function PricingSection({ pricing = {}, editMode, onChange }) {
  const symbol = CURRENCY_SYMBOL[pricing.currency] || pricing.currency || '$';
  const plans = [...(pricing.milestonePlans || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  function updatePricing(patch) {
    onChange({ ...pricing, ...patch });
  }

  function updatePlan(id, patch) {
    updatePricing({ milestonePlans: plans.map((p) => (p._id === id ? { ...p, ...patch } : p)) });
  }

  function removePlan(id) {
    updatePricing({ milestonePlans: withOrder(plans.filter((p) => p._id !== id)) });
  }

  function movePlan(index, direction) {
    updatePricing({ milestonePlans: moveItem(plans, index, direction) });
  }

  function addPlan() {
    updatePricing({
      milestonePlans: withOrder([
        ...plans,
        { _id: tempId(), label: '', description: '', price: 0, estimatedDays: 0 }
      ])
    });
  }

  if (editMode) {
    return (
      <section aria-labelledby="pricing-heading">
        <p className="section-eyebrow">Rates</p>
        <h2 id="pricing-heading" className="font-display text-2xl font-medium text-ink mb-6">
          Pricing
        </h2>

        <div className="ledger-card p-4 mb-6 flex items-center gap-3">
          <label className="flex-1 flex flex-col gap-1 font-mono text-[10px] uppercase text-ink/40">
            Hourly rate
            <input
              type="number"
              min={0}
              value={pricing.hourlyRate ?? ''}
              onChange={(e) => updatePricing({ hourlyRate: Number(e.target.value) })}
              className="border border-rule bg-paper px-3 py-2 text-sm font-body normal-case"
            />
          </label>
          <label className="flex flex-col gap-1 font-mono text-[10px] uppercase text-ink/40">
            Currency
            <select
              value={pricing.currency || 'USD'}
              onChange={(e) => updatePricing({ currency: e.target.value })}
              className="border border-rule bg-paper px-3 py-2 text-sm font-body normal-case"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>

        <h3 className="font-mono text-xs uppercase tracking-wide text-ink/50 mb-3">
          Milestone packages
        </h3>
        <ul className="space-y-3">
          {plans.map((plan, index) => (
            <li key={plan._id} className="ledger-card flex gap-3 p-3">
              <ReorderControls
                index={index}
                count={plans.length}
                onMoveUp={() => movePlan(index, -1)}
                onMoveDown={() => movePlan(index, 1)}
                onRemove={() => removePlan(plan._id)}
              />
              <div className="flex-1 grid gap-2 sm:grid-cols-2">
                <input
                  value={plan.label}
                  onChange={(e) => updatePlan(plan._id, { label: e.target.value })}
                  placeholder="Package name"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    value={plan.price}
                    onChange={(e) => updatePlan(plan._id, { price: Number(e.target.value) })}
                    placeholder="Price"
                    className="w-1/2 border border-rule bg-paper px-3 py-2 text-sm font-body"
                  />
                  <input
                    type="number"
                    min={0}
                    value={plan.estimatedDays || ''}
                    onChange={(e) => updatePlan(plan._id, { estimatedDays: Number(e.target.value) })}
                    placeholder="Est. days"
                    className="w-1/2 border border-rule bg-paper px-3 py-2 text-sm font-body"
                  />
                </div>
                <textarea
                  value={plan.description || ''}
                  onChange={(e) => updatePlan(plan._id, { description: e.target.value })}
                  placeholder="What's included"
                  rows={2}
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body sm:col-span-2"
                />
              </div>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={addPlan}
          className="mt-4 font-mono text-xs uppercase tracking-wide border border-rule px-4 py-2 hover:bg-parchment"
        >
          + Add package
        </button>
      </section>
    );
  }

  return (
    <section className='max-w-full h-fit p-5 m-auto ' aria-labelledby="pricing-heading">
      <p className="section-eyebrow xl:text-3xl text-blue-500 w-fit text-bold mb-2">Rates</p>
      <h2 id="pricing-heading" className="font-display text-2xl font-medium text-ink mb-6">
        Pricing
      </h2>

      {pricing.hourlyRate != null && (
        <div className="ledger-card p-5 mb-6 flex items-baseline justify-between">
          <span className="font-body text-xl text-ink/70">Hourly rate</span>
          <span className="font-mono text-xl text-ink">
            {symbol}{pricing.hourlyRate}
            <span className="text-sm text-ink/50">/hr</span>
          </span>
        </div>
      )}

      {plans.length > 0 && (
        <>
          <h3 className="font-mono text-2xl uppercase tracking-wide text-ink/50 mb-3">
            Milestone packages
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 text-xl">
            {plans.map((plan) => (
              <div key={plan._id} className="ledger-card p-4 flex flex-col">
                <span className="font-body font-semibold text-ink">{plan.label}</span>
                {plan.description && (
                  <p className="font-body  text-ink/60 mt-1 flex-1">{plan.description}</p>
                )}
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="font-mono  text-teal">
                    {symbol}{plan.price}
                  </span>
                  {plan.estimatedDays && (
                    <span className="font-mono  text-ink/40">
                      ~{plan.estimatedDays}d
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {pricing.hourlyRate == null && !plans.length && (
        <p className="font-body text-sm text-ink/50">No pricing configured yet.</p>
      )}
    </section>
  );
}
