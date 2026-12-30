import { useState } from 'react';
import { Download, Plus, Printer, Trash2 } from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import { availableStock, formatCurrency, formatOrderStatusLabel, ORDER_STATUSES } from '../../utils/commerce';
import type { CollectionDTO, ProductDTO } from '../../types/domain';

// ── Products Panel ───────────────────────────────────────────────────────────
export function AdminProductsPanel({
  products,
  collections,
  currency,
  onRefresh,
  showToast,
}: {
  products: ProductDTO[];
  collections: CollectionDTO[];
  currency: string;
  onRefresh: () => Promise<void>;
  showToast: (msg: string) => void;
}) {
  const [editing, setEditing] = useState<Partial<ProductDTO> | null>(null);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing({
      name: '',
      shortDescription: '',
      description: '',
      fabricDetails: '',
      careInstructions: '',
      fitInfo: '',
      basePrice: '0',
      compareAtPrice: null,
      status: 'DRAFT',
      featured: false,
      isSample: false,
      collectionIds: [],
      images: [{ id: 0, productId: 0, variantId: null, imageUrl: '', altText: '', sortOrder: 0 }],
      variants: [
        {
          id: 0,
          productId: 0,
          sku: `ANV-${Date.now().toString(36).slice(-5).toUpperCase()}`,
          size: 'M',
          color: 'Soft Ivory',
          colorHex: '#F3EDE3',
          priceOverride: null,
          stockQuantity: 0,
          reservedQuantity: 0,
          lowStockThreshold: 3,
          isActive: true,
        },
      ],
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload = {
        name: editing.name || '',
        slug: editing.slug,
        shortDescription: editing.shortDescription || '',
        description: editing.description || '',
        fabricDetails: editing.fabricDetails || '',
        careInstructions: editing.careInstructions || '',
        fitInfo: editing.fitInfo || '',
        basePrice: Number(editing.basePrice) || 0,
        compareAtPrice: editing.compareAtPrice ? Number(editing.compareAtPrice) : null,
        status: editing.status || 'DRAFT',
        featured: Boolean(editing.featured),
        isSample: Boolean(editing.isSample),
        collectionIds: editing.collectionIds || [],
        images: (editing.images || []).filter((i) => i.imageUrl.trim()).map((i) => ({ imageUrl: i.imageUrl, altText: i.altText })),
        variants: (editing.variants || []).map((v) => ({
          id: v.id && v.id > 0 ? v.id : undefined,
          sku: v.sku,
          size: v.size,
          color: v.color,
          colorHex: v.colorHex,
          priceOverride: v.priceOverride ? Number(v.priceOverride) : null,
          stockQuantity: Number(v.stockQuantity) || 0,
          lowStockThreshold: Number(v.lowStockThreshold) || 3,
          isActive: v.isActive !== false,
        })),
      };

      const isEdit = Boolean(editing.id);
      const res = await authFetch(isEdit ? `/api/admin/products/${editing.id}` : '/api/admin/products', {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) showToast(json.error || 'Could not save product.');
      else {
        showToast(isEdit ? 'Product updated.' : 'Product created.');
        setEditing(null);
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    const res = await authFetch('/api/admin/products/export/csv');
    if (!res.ok) return showToast('Export failed.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'anvi-catalogue.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2D9CE] pb-4">
        <div>
          <h2 className="font-display text-3xl font-light">Products</h2>
          <p className="text-xs text-[#8A8179]">Manage silhouettes, pricing, variants, images, and publishing status.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 border border-[#D4C8BA] bg-[#FFFFFF] px-4 py-2 text-xs hover:border-[#29211E]">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 bg-[#29211E] px-4 py-2 text-xs uppercase tracking-wider text-[#F8F5F0] hover:bg-[#783B42]">
            <Plus className="h-3.5 w-3.5" /> Add Product
          </button>
        </div>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search products..."
        className="w-full max-w-sm border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-sm"
      />

      <div className="overflow-x-auto border border-[#E2D9CE] bg-[#FFFFFF]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E2D9CE] bg-[#EEE7DE]/50 text-xs uppercase tracking-wider text-[#8A8179]">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Variants</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2D9CE]">
            {filtered.map((p) => {
              const totalAvail = p.variants.reduce((sum, v) => sum + availableStock(v.stockQuantity, v.reservedQuantity), 0);
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#29211E]">{p.name}</p>
                    <p className="text-xs text-[#8A8179]">{p.slug}</p>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{formatCurrency(p.basePrice, currency)}</td>
                  <td className="px-4 py-3 tabular-nums text-xs text-[#4A3F3A]">{p.variants.length}</td>
                  <td className="px-4 py-3 tabular-nums text-xs">{totalAvail} avail</td>
                  <td className="px-4 py-3 text-xs">
                    {p.status}
                    {p.isSample ? ' · Sample' : ''}
                  </td>
                  <td className="px-4 py-3 text-right space-x-3 text-xs">
                    <button type="button" onClick={() => setEditing(JSON.parse(JSON.stringify(p)))} className="underline hover:text-[#783B42]">
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
                        showToast('Product archived.');
                        await onRefresh();
                      }}
                      className="text-[#8A8179] hover:text-[#783B42]"
                    >
                      Archive
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Product Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#29211E]/50 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleSave} className="max-h-[90vh] w-full max-w-3xl overflow-y-auto bg-[#F8F5F0] p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2D9CE] pb-3">
              <h3 className="font-display text-3xl font-light">{editing.id ? 'Edit Product' : 'New Product'}</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-xs underline">
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs text-[#8A8179]">Product Name *</label>
                <input required value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-[#8A8179]">Base Price *</label>
                <input required type="number" step="0.01" value={editing.basePrice ?? ''} onChange={(e) => setEditing({ ...editing, basePrice: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-sm tabular-nums" />
              </div>
              <div>
                <label className="text-xs text-[#8A8179]">Compare-At Price (optional)</label>
                <input type="number" step="0.01" value={editing.compareAtPrice ?? ''} onChange={(e) => setEditing({ ...editing, compareAtPrice: e.target.value || null })} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-sm tabular-nums" />
              </div>
              <div>
                <label className="text-xs text-[#8A8179]">Status</label>
                <select value={editing.status || 'DRAFT'} onChange={(e) => setEditing({ ...editing, status: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-sm">
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
              <div className="flex items-end gap-5 pb-2 text-xs">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={Boolean(editing.featured)} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} className="accent-[#783B42]" />
                  Featured
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={Boolean(editing.isSample)} onChange={(e) => setEditing({ ...editing, isSample: e.target.checked })} className="accent-[#783B42]" />
                  Sample Listing
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-[#8A8179]">Short Description</label>
                <input value={editing.shortDescription || ''} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-[#8A8179]">Full Description</label>
                <textarea rows={3} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-[#8A8179]">Fabric Details</label>
                <input value={editing.fabricDetails || ''} onChange={(e) => setEditing({ ...editing, fabricDetails: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-[#8A8179]">Care Instructions</label>
                <input value={editing.careInstructions || ''} onChange={(e) => setEditing({ ...editing, careInstructions: e.target.value })} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-sm" />
              </div>
            </div>

            {/* Collections */}
            <div>
              <p className="text-xs text-[#8A8179]">Collections</p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs">
                {collections.map((c) => {
                  const active = (editing.collectionIds || []).includes(c.id);
                  return (
                    <label key={c.id} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={(e) => {
                          const prev = editing.collectionIds || [];
                          setEditing({ ...editing, collectionIds: e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id) });
                        }}
                        className="accent-[#783B42]"
                      />
                      {c.name}
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Images */}
            <div className="space-y-2 border-t border-[#E2D9CE] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-[#8A8179]">Gallery Images</span>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      images: [...(editing.images || []), { id: 0, productId: 0, variantId: null, imageUrl: '', altText: '', sortOrder: 0 }],
                    })
                  }
                  className="text-xs text-[#783B42]"
                >
                  + Add Image
                </button>
              </div>
              {(editing.images || []).map((img, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    placeholder="Image URL"
                    value={img.imageUrl}
                    onChange={(e) => {
                      const next = [...(editing.images || [])];
                      next[i] = { ...next[i], imageUrl: e.target.value };
                      setEditing({ ...editing, images: next });
                    }}
                    className="flex-1 border border-[#D4C8BA] bg-[#FFFFFF] px-2.5 py-1.5 text-xs"
                  />
                  <button type="button" onClick={() => setEditing({ ...editing, images: (editing.images || []).filter((_, idx) => idx !== i) })} className="text-[#8A8179] hover:text-[#783B42]">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Variants */}
            <div className="space-y-2 border-t border-[#E2D9CE] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-[#8A8179]">Variants (SKU / Size / Color / Stock)</span>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      variants: [
                        ...(editing.variants || []),
                        {
                          id: 0,
                          productId: 0,
                          sku: `ANV-${Date.now().toString(36).slice(-4).toUpperCase()}-${(editing.variants || []).length}`,
                          size: 'L',
                          color: 'Soft Ivory',
                          colorHex: '#F3EDE3',
                          priceOverride: null,
                          stockQuantity: 0,
                          reservedQuantity: 0,
                          lowStockThreshold: 3,
                          isActive: true,
                        },
                      ],
                    })
                  }
                  className="text-xs text-[#783B42]"
                >
                  + Add Variant
                </button>
              </div>
              {(editing.variants || []).map((v, i) => (
                <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                  <input
                    required
                    placeholder="SKU"
                    value={v.sku}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[i] = { ...next[i], sku: e.target.value };
                      setEditing({ ...editing, variants: next });
                    }}
                    className="border border-[#D4C8BA] bg-[#FFFFFF] px-2 py-1.5 text-xs sm:col-span-2"
                  />
                  <input
                    required
                    placeholder="Size"
                    value={v.size}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[i] = { ...next[i], size: e.target.value };
                      setEditing({ ...editing, variants: next });
                    }}
                    className="border border-[#D4C8BA] bg-[#FFFFFF] px-2 py-1.5 text-xs"
                  />
                  <input
                    required
                    placeholder="Color"
                    value={v.color}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[i] = { ...next[i], color: e.target.value };
                      setEditing({ ...editing, variants: next });
                    }}
                    className="border border-[#D4C8BA] bg-[#FFFFFF] px-2 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Stock"
                    value={v.stockQuantity}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[i] = { ...next[i], stockQuantity: Number(e.target.value) || 0 };
                      setEditing({ ...editing, variants: next });
                    }}
                    className="border border-[#D4C8BA] bg-[#FFFFFF] px-2 py-1.5 text-xs tabular-nums"
                  />
                  <input
                    type="color"
                    value={v.colorHex}
                    onChange={(e) => {
                      const next = [...(editing.variants || [])];
                      next[i] = { ...next[i], colorHex: e.target.value };
                      setEditing({ ...editing, variants: next });
                    }}
                    aria-label="Color swatch"
                    className="h-8 w-full border border-[#D4C8BA] bg-[#FFFFFF]"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 border-t border-[#E2D9CE] pt-4">
              <button type="button" onClick={() => setEditing(null)} className="border border-[#D4C8BA] px-5 py-2 text-xs">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="bg-[#29211E] px-6 py-2 text-xs uppercase tracking-wider text-[#F8F5F0] hover:bg-[#783B42]">
                {saving ? 'Saving…' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ── Inventory Panel ──────────────────────────────────────────────────────────
export function AdminInventoryPanel({
  variants,
  movements,
  onRefresh,
  showToast,
}: {
  variants: Array<Record<string, any>>;
  movements: Array<Record<string, any>>;
  onRefresh: () => Promise<void>;
  showToast: (msg: string) => void;
}) {
  const [selected, setSelected] = useState<Record<string, any> | null>(null);
  const [movementType, setMovementType] = useState<'RESTOCK' | 'DEDUCTION' | 'CORRECTION'>('RESTOCK');
  const [quantity, setQuantity] = useState(5);
  const [reason, setReason] = useState('');

  const submitAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await authFetch('/api/admin/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify({ productVariantId: selected.variantId, movementType, quantity, reason }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || 'Adjustment failed.');
    else {
      showToast('Stock updated and logged.');
      setSelected(null);
      setReason('');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E2D9CE] pb-4">
        <h2 className="font-display text-3xl font-light">Inventory & Audit Ledger</h2>
        <p className="text-xs text-[#8A8179]">Every adjustment records an immutable movement entry.</p>
      </div>

      <div className="overflow-x-auto border border-[#E2D9CE] bg-[#FFFFFF]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E2D9CE] bg-[#EEE7DE]/50 text-xs uppercase tracking-wider text-[#8A8179]">
            <tr>
              <th className="px-4 py-3 font-medium">SKU</th>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Variant</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Reserved</th>
              <th className="px-4 py-3 font-medium">Available</th>
              <th className="px-4 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2D9CE] tabular-nums">
            {variants.map((v) => {
              const avail = availableStock(v.stockQuantity, v.reservedQuantity);
              return (
                <tr key={v.variantId}>
                  <td className="px-4 py-3 text-xs font-medium">{v.sku}</td>
                  <td className="px-4 py-3">{v.productName}</td>
                  <td className="px-4 py-3 text-xs text-[#4A3F3A]">{v.color} · {v.size}</td>
                  <td className="px-4 py-3">{v.stockQuantity}</td>
                  <td className="px-4 py-3 text-[#8A8179]">{v.reservedQuantity}</td>
                  <td className={`px-4 py-3 font-medium ${avail === 0 ? 'text-[#783B42]' : avail <= v.lowStockThreshold ? 'text-[#B59A6A]' : 'text-[#29211E]'}`}>
                    {avail} {avail === 0 ? '(Out)' : avail <= v.lowStockThreshold ? '(Low)' : ''}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => setSelected(v)} className="text-xs underline hover:text-[#783B42]">
                      Adjust
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selected && (
        <form onSubmit={submitAdjust} className="border border-[#B59A6A] bg-[#EEE7DE]/60 p-5 space-y-4">
          <p className="text-sm font-medium">
            Adjust Stock — {selected.productName} ({selected.sku})
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select value={movementType} onChange={(e) => setMovementType(e.target.value as any)} className="border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs">
              <option value="RESTOCK">Add Stock (Restock)</option>
              <option value="DEDUCTION">Reduce Stock</option>
              <option value="CORRECTION">Set Exact Count</option>
            </select>
            <input type="number" min={0} required value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs tabular-nums" />
            <input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason *" className="border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs sm:col-span-2" />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="bg-[#29211E] px-5 py-2 text-xs uppercase tracking-wider text-[#F8F5F0]">
              Apply Adjustment
            </button>
            <button type="button" onClick={() => setSelected(null)} className="border border-[#D4C8BA] px-5 py-2 text-xs">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div>
        <h3 className="font-display text-2xl font-light mb-3">Recent Stock Movements</h3>
        <div className="overflow-x-auto border border-[#E2D9CE] bg-[#FFFFFF]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2D9CE] bg-[#EEE7DE]/50 uppercase tracking-wider text-[#8A8179]">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">SKU</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Qty</th>
                <th className="px-4 py-2.5">Reason</th>
                <th className="px-4 py-2.5">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2D9CE] tabular-nums">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2.5 text-[#8A8179]">{new Date(m.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-2.5 font-medium">{m.sku}</td>
                  <td className="px-4 py-2.5">{m.movementType}</td>
                  <td className="px-4 py-2.5">{m.quantity}</td>
                  <td className="px-4 py-2.5 text-[#4A3F3A]">{m.reason}</td>
                  <td className="px-4 py-2.5 text-[#8A8179]">{m.createdBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Orders Panel ─────────────────────────────────────────────────────────────
export function AdminOrdersPanel({
  orders,
  currency,
  onRefresh,
  showToast,
}: {
  orders: Array<Record<string, any>>;
  currency: string;
  onRefresh: () => Promise<void>;
  showToast: (msg: string) => void;
}) {
  const [selected, setSelected] = useState<Record<string, any> | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [note, setNote] = useState('');
  const [carrierName, setCarrierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');

  const filtered = orders.filter((o) => {
    if (statusFilter && o.orderStatus !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerSnapshot?.name?.toLowerCase().includes(q) ||
        o.customerSnapshot?.email?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openOrder = (o: Record<string, any>) => {
    setSelected(o);
    setNextStatus(o.orderStatus);
    setCarrierName(o.carrierName || '');
    setTrackingNumber(o.trackingNumber || '');
    setTrackingUrl(o.trackingUrl || '');
    setNote('');
  };

  const updateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await authFetch(`/api/admin/orders/${selected.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ orderStatus: nextStatus, note, carrierName, trackingNumber, trackingUrl }),
    });
    const json = await res.json();
    if (!res.ok) showToast(json.error || 'Could not update order.');
    else {
      showToast(`Order ${selected.orderNumber} updated.`);
      setSelected(null);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2D9CE] pb-4">
        <h2 className="font-display text-3xl font-light">Orders</h2>
        <p className="text-xs text-[#8A8179]">Confirm orders, update fulfillment & tracking, cancel with automatic stock release, and print packing slips.</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order # or customer..." className="w-64 border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs">
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {formatOrderStatusLabel(s)}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto border border-[#E2D9CE] bg-[#FFFFFF]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E2D9CE] bg-[#EEE7DE]/50 text-xs uppercase tracking-wider text-[#8A8179]">
            <tr>
              <th className="px-4 py-3 font-medium">Reference</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Order Status</th>
              <th className="px-4 py-3 font-medium">Payment</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2D9CE]">
            {filtered.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 font-medium tabular-nums text-xs">{o.orderNumber}</td>
                <td className="px-4 py-3">
                  <p className="text-sm">{o.customerSnapshot?.name}</p>
                  <p className="text-xs text-[#8A8179]">{o.customerSnapshot?.email}</p>
                </td>
                <td className="px-4 py-3 text-xs">{formatOrderStatusLabel(o.orderStatus)}</td>
                <td className="px-4 py-3 text-xs text-[#783B42]">{formatOrderStatusLabel(o.paymentStatus)}</td>
                <td className="px-4 py-3 tabular-nums">{formatCurrency(o.grandTotal, o.currency || currency)}</td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => openOrder(o)} className="text-xs underline hover:text-[#783B42]">
                    Manage
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#8A8179]">
                  No orders yet. Orders placed through checkout appear here immediately.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#29211E]/50 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-[#F8F5F0] p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E2D9CE] pb-3">
              <div>
                <h3 className="font-display text-3xl font-light tabular-nums">{selected.orderNumber}</h3>
                <p className="text-xs text-[#8A8179]">Payment status: {formatOrderStatusLabel(selected.paymentStatus)}</p>
              </div>
              <div className="flex gap-3 no-print">
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 border border-[#D4C8BA] px-3 py-1.5 text-xs">
                  <Printer className="h-3.5 w-3.5" /> Invoice
                </button>
                <button type="button" onClick={() => setSelected(null)} className="text-xs underline">
                  Close
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <div>
                <p className="uppercase tracking-wider text-[#8A8179]">Customer</p>
                <p className="mt-1 text-sm text-[#29211E]">{selected.customerSnapshot?.name}</p>
                <p>{selected.customerSnapshot?.email}</p>
                <p>{selected.customerSnapshot?.phone}</p>
              </div>
              <div>
                <p className="uppercase tracking-wider text-[#8A8179]">Delivery</p>
                <p className="mt-1 text-[#4A3F3A]">
                  {selected.addressSnapshot?.addressLine1}, {selected.addressSnapshot?.city}, {selected.addressSnapshot?.state} {selected.addressSnapshot?.postalCode}, {selected.addressSnapshot?.country}
                </p>
              </div>
            </div>

            <ul className="divide-y divide-[#E2D9CE] border-y border-[#E2D9CE] text-xs">
              {(selected.items || []).map((i: any) => (
                <li key={i.id} className="flex justify-between py-2.5">
                  <span>{i.productNameSnapshot} ({i.variantSnapshot}) × {i.quantity}</span>
                  <span className="tabular-nums">{formatCurrency(i.lineTotal, selected.currency)}</span>
                </li>
              ))}
            </ul>

            <form onSubmit={updateOrder} className="space-y-3 no-print">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs text-[#8A8179]">Order Status</label>
                  <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs">
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{formatOrderStatusLabel(s)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-[#8A8179]">Carrier Name</label>
                  <input value={carrierName} onChange={(e) => setCarrierName(e.target.value)} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-xs text-[#8A8179]">Tracking Number</label>
                  <input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-xs text-[#8A8179]">Tracking URL</label>
                  <input value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} className="mt-1 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs" />
                </div>
              </div>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Status change note (stored in order history)" className="w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs" />
              <button type="submit" className="bg-[#29211E] px-6 py-2.5 text-xs uppercase tracking-wider text-[#F8F5F0] hover:bg-[#783B42]">
                Save Order Update
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
