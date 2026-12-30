import { useState } from 'react';
import { CreditCard, Plus, Save, Trash2 } from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import type { SiteContentMap, StoreSettingsDTO } from '../../types/domain';

export function AdminContentPanel({
  initialContent,
  onSaved,
  showToast,
}: {
  initialContent: SiteContentMap;
  onSaved: () => Promise<void>;
  showToast: (msg: string) => void;
}) {
  const [section, setSection] = useState<keyof SiteContentMap>('hero');
  const [draft, setDraft] = useState<Record<string, any>>(
    () => JSON.parse(JSON.stringify(initialContent[section] ?? {})),
  );
  const [saving, setSaving] = useState(false);

  const selectSection = (key: keyof SiteContentMap) => {
    setSection(key);
    setDraft(JSON.parse(JSON.stringify(initialContent[key] ?? {})));
  };

  const saveSection = async () => {
    setSaving(true);
    try {
      const res = await authFetch(`/api/admin/content/${section}`, {
        method: 'PUT',
        body: JSON.stringify({ payload: draft }),
      });
      if (!res.ok) {
        const err = await res.json();
        showToast(err.error || 'Could not save section.');
      } else {
        showToast(`Saved ${section} content.`);
        await onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  const tabs: Array<{ key: keyof SiteContentMap; label: string }> = [
    { key: 'hero', label: 'Hero' },
    { key: 'announcement', label: 'Announcement Bar' },
    { key: 'brandStory', label: 'Brand Story' },
    { key: 'fabricStory', label: 'Fabric Sourcing' },
    { key: 'uAndUs', label: 'U & US' },
    { key: 'instagramGallery', label: 'Instagram Gallery' },
    { key: 'sizeGuide', label: 'Size Guide' },
    { key: 'policies', label: 'Policies' },
    { key: 'footer', label: 'Footer' },
  ];

  const updateField = (k: string, v: any) => setDraft((prev) => ({ ...prev, [k]: v }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2D9CE] pb-4">
        <div>
          <h2 className="font-display text-3xl font-light text-[#29211E]">Content & Size Guide</h2>
          <p className="text-xs text-[#8A8179]">Update storefront text, highlights, policies, and size charts without editing code.</p>
        </div>
        <button
          type="button"
          onClick={saveSection}
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[#29211E] px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#F8F5F0] hover:bg-[#783B42]"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving…' : 'Save Section'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => selectSection(t.key)}
            className={`border px-3 py-1.5 text-xs transition-colors ${
              section === t.key
                ? 'border-[#29211E] bg-[#29211E] text-[#F8F5F0]'
                : 'border-[#D4C8BA] bg-[#FFFFFF] text-[#4A3F3A] hover:border-[#29211E]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="border border-[#E2D9CE] bg-[#FFFFFF] p-6 space-y-4">
        {section === 'announcement' && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(draft.enabled)}
              onChange={(e) => updateField('enabled', e.target.checked)}
              className="accent-[#783B42]"
            />
            <span>Show announcement bar on storefront</span>
          </label>
        )}

        {section === 'sizeGuide' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[#8A8179]">Measurement Unit</label>
                <input
                  value={draft.unit || ''}
                  onChange={(e) => updateField('unit', e.target.value)}
                  className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#8A8179]">Reference Image URL (optional)</label>
                <input
                  value={draft.imageUrl || ''}
                  onChange={(e) => updateField('imageUrl', e.target.value)}
                  className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#8A8179]">Fit Notes</label>
              <textarea
                rows={2}
                value={draft.fitNotes || ''}
                onChange={(e) => updateField('fitNotes', e.target.value)}
                className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#8A8179]">Columns (comma-separated)</label>
              <input
                value={(draft.columns || []).join(', ')}
                onChange={(e) =>
                  updateField(
                    'columns',
                    e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  )
                }
                className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#8A8179]">Size Rows</span>
                <button
                  type="button"
                  onClick={() =>
                    updateField('rows', [
                      ...(draft.rows || []),
                      { size: 'NEW', values: (draft.columns || []).map(() => '—') },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs text-[#783B42]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Row
                </button>
              </div>
              {(draft.rows || []).map((row: any, rIdx: number) => (
                <div key={rIdx} className="flex flex-wrap items-center gap-2">
                  <input
                    value={row.size}
                    onChange={(e) => {
                      const next = [...draft.rows];
                      next[rIdx] = { ...next[rIdx], size: e.target.value };
                      updateField('rows', next);
                    }}
                    className="w-20 border border-[#D4C8BA] px-2 py-1.5 text-xs font-medium"
                  />
                  {(draft.columns || []).map((col: string, cIdx: number) => (
                    <input
                      key={col}
                      placeholder={col}
                      value={row.values?.[cIdx] ?? ''}
                      onChange={(e) => {
                        const next = [...draft.rows];
                        const vals = [...(next[rIdx].values || [])];
                        vals[cIdx] = e.target.value;
                        next[rIdx] = { ...next[rIdx], values: vals };
                        updateField('rows', next);
                      }}
                      className="w-24 border border-[#D4C8BA] px-2 py-1.5 text-xs tabular-nums"
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => updateField('rows', draft.rows.filter((_: any, i: number) => i !== rIdx))}
                    aria-label="Remove size row"
                    className="p-1 text-[#8A8179] hover:text-[#783B42]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          Object.entries(draft).map(([key, val]) => {
            if (key === 'enabled' || typeof val === 'object') return null;
            const isLong = String(val).length > 90 || key.toLowerCase().includes('policy') || key === 'body' || key === 'intro' || key === 'description';
            return (
              <div key={key}>
                <label className="block text-xs capitalize text-[#8A8179]">
                  {key.replace(/([A-Z])/g, ' $1')}
                </label>
                {isLong ? (
                  <textarea
                    rows={4}
                    value={String(val ?? '')}
                    onChange={(e) => updateField(key, e.target.value)}
                    className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm"
                  />
                ) : (
                  <input
                    value={String(val ?? '')}
                    onChange={(e) => updateField(key, e.target.value)}
                    className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm"
                  />
                )}
              </div>
            );
          })
        )}

        {section === 'instagramGallery' && Array.isArray(draft.posts) && (
          <div className="space-y-3 border-t border-[#E2D9CE] pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#8A8179]">Managed Gallery Posts</span>
              <button
                type="button"
                onClick={() =>
                  updateField('posts', [
                    ...draft.posts,
                    { id: `ig-${Date.now()}`, imageUrl: '', caption: '', link: 'https://www.instagram.com/anviclothing.in/' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs text-[#783B42]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Post
              </button>
            </div>
            {draft.posts.map((post: any, idx: number) => (
              <div key={post.id || idx} className="grid grid-cols-1 gap-2 border border-[#E2D9CE] p-3 sm:grid-cols-3">
                <input
                  placeholder="Image URL"
                  value={post.imageUrl || ''}
                  onChange={(e) => {
                    const next = [...draft.posts];
                    next[idx] = { ...next[idx], imageUrl: e.target.value };
                    updateField('posts', next);
                  }}
                  className="border border-[#D4C8BA] px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Caption"
                  value={post.caption || ''}
                  onChange={(e) => {
                    const next = [...draft.posts];
                    next[idx] = { ...next[idx], caption: e.target.value };
                    updateField('posts', next);
                  }}
                  className="border border-[#D4C8BA] px-2.5 py-1.5 text-xs"
                />
                <div className="flex gap-2">
                  <input
                    placeholder="Post link"
                    value={post.link || ''}
                    onChange={(e) => {
                      const next = [...draft.posts];
                      next[idx] = { ...next[idx], link: e.target.value };
                      updateField('posts', next);
                    }}
                    className="flex-1 border border-[#D4C8BA] px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => updateField('posts', draft.posts.filter((_: any, i: number) => i !== idx))}
                    className="text-[#8A8179] hover:text-[#783B42]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminSettingsPanel({
  initialSettings,
  onSaved,
  showToast,
}: {
  initialSettings: StoreSettingsDTO;
  onSaved: () => Promise<void>;
  showToast: (msg: string) => void;
}) {
  const [form, setForm] = useState<StoreSettingsDTO>(() => JSON.parse(JSON.stringify(initialSettings)));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json();
        showToast(err.error || 'Could not save settings.');
      } else {
        showToast('Store settings saved.');
        await onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2D9CE] pb-4">
        <div>
          <h2 className="font-display text-3xl font-light text-[#29211E]">Store, Shipping & Payment Readiness</h2>
          <p className="text-xs text-[#8A8179]">Configure brand metadata, shipping zones, tax calculation, and future payment gateway readiness.</p>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[#29211E] px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#F8F5F0] hover:bg-[#783B42]"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving…' : 'Save Settings'}
        </button>
      </div>

      {/* Brand */}
      <section className="border border-[#E2D9CE] bg-[#FFFFFF] p-6 space-y-4">
        <h3 className="font-display text-2xl font-normal">Brand & Contact</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs text-[#8A8179]">Store Name</label>
            <input value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-[#8A8179]">Tagline</label>
            <input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-[#8A8179]">Support Email</label>
            <input value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-[#8A8179]">Support Phone</label>
            <input value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-[#8A8179]">Currency</label>
            <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm">
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="GBP">GBP (£)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-[#8A8179]">Custom Logo URL (optional)</label>
            <input value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] px-3 py-2 text-sm" />
          </div>
        </div>
      </section>

      {/* Shipping Zones */}
      <section className="border border-[#E2D9CE] bg-[#FFFFFF] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl font-normal">Shipping Zones</h3>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                shippingConfiguration: {
                  ...form.shippingConfiguration,
                  zones: [
                    ...form.shippingConfiguration.zones,
                    { id: `z-${Date.now()}`, name: 'New Zone', countries: 'India', flatRate: 0, freeAbove: null, estimatedDelivery: '', active: true },
                  ],
                },
              })
            }
            className="inline-flex items-center gap-1 text-xs text-[#783B42]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Zone
          </button>
        </div>

        <div className="space-y-3">
          {form.shippingConfiguration.zones.map((z, idx) => (
            <div key={z.id} className="grid grid-cols-1 gap-2 border border-[#E2D9CE] p-4 sm:grid-cols-6">
              <input
                value={z.name}
                onChange={(e) => {
                  const zones = [...form.shippingConfiguration.zones];
                  zones[idx] = { ...z, name: e.target.value };
                  setForm({ ...form, shippingConfiguration: { ...form.shippingConfiguration, zones } });
                }}
                placeholder="Zone name"
                className="border border-[#D4C8BA] px-2.5 py-1.5 text-xs sm:col-span-2"
              />
              <input
                value={z.countries}
                onChange={(e) => {
                  const zones = [...form.shippingConfiguration.zones];
                  zones[idx] = { ...z, countries: e.target.value };
                  setForm({ ...form, shippingConfiguration: { ...form.shippingConfiguration, zones } });
                }}
                placeholder="Countries"
                className="border border-[#D4C8BA] px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                value={z.flatRate}
                onChange={(e) => {
                  const zones = [...form.shippingConfiguration.zones];
                  zones[idx] = { ...z, flatRate: Number(e.target.value) || 0 };
                  setForm({ ...form, shippingConfiguration: { ...form.shippingConfiguration, zones } });
                }}
                placeholder="Flat rate"
                className="border border-[#D4C8BA] px-2.5 py-1.5 text-xs tabular-nums"
              />
              <input
                type="number"
                value={z.freeAbove ?? ''}
                onChange={(e) => {
                  const zones = [...form.shippingConfiguration.zones];
                  zones[idx] = { ...z, freeAbove: e.target.value ? Number(e.target.value) : null };
                  setForm({ ...form, shippingConfiguration: { ...form.shippingConfiguration, zones } });
                }}
                placeholder="Free above"
                className="border border-[#D4C8BA] px-2.5 py-1.5 text-xs tabular-nums"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    shippingConfiguration: {
                      ...form.shippingConfiguration,
                      zones: form.shippingConfiguration.zones.filter((item) => item.id !== z.id),
                    },
                  })
                }
                className="text-xs text-[#783B42] hover:underline"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Tax */}
      <section className="border border-[#E2D9CE] bg-[#FFFFFF] p-6 space-y-4">
        <h3 className="font-display text-2xl font-normal">Tax Configuration</h3>
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.taxConfiguration.enabled}
              onChange={(e) => setForm({ ...form, taxConfiguration: { ...form.taxConfiguration, enabled: e.target.checked } })}
              className="accent-[#783B42]"
            />
            Enable Tax Calculation
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.taxConfiguration.inclusive}
              onChange={(e) => setForm({ ...form, taxConfiguration: { ...form.taxConfiguration, inclusive: e.target.checked } })}
              className="accent-[#783B42]"
            />
            Prices are Tax-Inclusive
          </label>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#8A8179]">Rate %</span>
            <input
              type="number"
              value={form.taxConfiguration.ratePercent}
              onChange={(e) =>
                setForm({ ...form, taxConfiguration: { ...form.taxConfiguration, ratePercent: Number(e.target.value) || 0 } })
              }
              className="w-20 border border-[#D4C8BA] px-2.5 py-1.5 text-xs tabular-nums"
            />
          </div>
        </div>
      </section>

      {/* Payment Gateway Readiness */}
      <section className="border border-[#B59A6A]/60 bg-[#EEE7DE]/50 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <CreditCard className="h-5 w-5 text-[#783B42]" strokeWidth={1.5} />
          <h3 className="font-display text-2xl font-normal">Payment Provider Architecture (Deferred)</h3>
        </div>
        <p className="text-xs leading-relaxed text-[#4A3F3A]">
          Online payment gateway integration is intentionally inactive in this phase. Orders are stored with payment status <strong className="text-[#29211E]">NOT_INITIATED</strong> and never marked as paid without verified server-side confirmation.
        </p>
        <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
          <div className="border border-[#D4C8BA] bg-[#FFFFFF] p-4">
            <p className="font-medium text-[#29211E]">Razorpay Adapter</p>
            <p className="mt-1 text-[#8A8179]">Ready via RAZORPAY_KEY_ID &amp; webhook HMAC check</p>
          </div>
          <div className="border border-[#D4C8BA] bg-[#FFFFFF] p-4">
            <p className="font-medium text-[#29211E]">Cashfree Adapter</p>
            <p className="mt-1 text-[#8A8179]">Ready via CASHFREE_APP_ID &amp; server verify hook</p>
          </div>
          <div className="border border-[#D4C8BA] bg-[#FFFFFF] p-4">
            <p className="font-medium text-[#29211E]">Stripe Adapter</p>
            <p className="mt-1 text-[#8A8179]">Ready subject to merchant account eligibility</p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.paymentConfiguration.manualMethodEnabled}
            onChange={(e) =>
              setForm({
                ...form,
                paymentConfiguration: { ...form.paymentConfiguration, manualMethodEnabled: e.target.checked },
              })
            }
            className="accent-[#783B42]"
          />
          Display custom manual payment arrangement message at checkout
        </label>
        <div>
          <label className="text-xs text-[#8A8179]">Checkout Notice Copy</label>
          <textarea
            rows={2}
            value={form.paymentConfiguration.manualMethodInstructions}
            onChange={(e) =>
              setForm({
                ...form,
                paymentConfiguration: { ...form.paymentConfiguration, manualMethodInstructions: e.target.value },
              })
            }
            className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-sm"
          />
        </div>
      </section>
    </div>
  );
}
