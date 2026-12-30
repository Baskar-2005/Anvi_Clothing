import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  Package,
  Settings,
  Shield,
  ShoppingCart,
  Tag,
  Users,
  Warehouse,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../context/StoreContext';
import { authFetch } from '../lib/firebase';
import { formatCurrency, formatOrderStatusLabel, isAdminRole } from '../utils/commerce';
import { AdminInventoryPanel, AdminOrdersPanel, AdminProductsPanel } from './admin/AdminOperations';
import { AdminContentPanel, AdminSettingsPanel } from './admin/AdminContentSettings';
import type { CollectionDTO, ProductDTO, SiteContentMap, StoreSettingsDTO } from '../types/domain';

type AdminTab =
  | 'overview'
  | 'products'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'collections'
  | 'coupons'
  | 'content'
  | 'reviews'
  | 'settings'
  | 'users';

export function AdminPage() {
  const { firebaseUser, profile, authLoading, handleSignIn, handleSignOut, navigate, refreshBootstrap, showToast } = useStore();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [adminProducts, setAdminProducts] = useState<ProductDTO[]>([]);
  const [adminCollections, setAdminCollections] = useState<CollectionDTO[]>([]);
  const [inventoryData, setInventoryData] = useState<{ variants: any[]; movements: any[] }>({ variants: [], movements: [] });
  const [adminOrders, setAdminOrders] = useState<any[]>([]);
  const [adminCustomers, setAdminCustomers] = useState<any[]>([]);
  const [adminCoupons, setAdminCoupons] = useState<any[]>([]);
  const [adminReviews, setAdminReviews] = useState<any[]>([]);
  const [adminEnquiries, setAdminEnquiries] = useState<any[]>([]);
  const [adminContent, setAdminContent] = useState<SiteContentMap>({});
  const [adminSettings, setAdminSettings] = useState<StoreSettingsDTO | null>(null);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Quick-add form states
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [newCoupon, setNewCoupon] = useState({ code: '', discountType: 'PERCENTAGE', discountValue: 10, minimumOrderValue: 0 });

  const loadAll = useCallback(async () => {
    if (!profile || !isAdminRole(profile.role)) return;
    setLoading(true);
    try {
      const [ovRes, prRes, coRes, inRes, orRes, cuRes, cpRes, rvRes, enRes, ctRes, stRes, usRes, alRes] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/admin/products'),
        authFetch('/api/admin/collections'),
        authFetch('/api/admin/inventory'),
        authFetch('/api/admin/orders'),
        authFetch('/api/admin/customers'),
        authFetch('/api/admin/coupons'),
        authFetch('/api/admin/reviews'),
        authFetch('/api/admin/enquiries'),
        authFetch('/api/admin/content'),
        authFetch('/api/admin/settings'),
        authFetch('/api/admin/users'),
        authFetch('/api/admin/audit-logs'),
      ]);
      if (ovRes.ok) setOverview(await ovRes.json());
      if (prRes.ok) setAdminProducts((await prRes.json()).products ?? []);
      if (coRes.ok) setAdminCollections((await coRes.json()).collections ?? []);
      if (inRes.ok) setInventoryData(await inRes.json());
      if (orRes.ok) setAdminOrders((await orRes.json()).orders ?? []);
      if (cuRes.ok) setAdminCustomers((await cuRes.json()).customers ?? []);
      if (cpRes.ok) setAdminCoupons((await cpRes.json()).coupons ?? []);
      if (rvRes.ok) setAdminReviews((await rvRes.json()).reviews ?? []);
      if (enRes.ok) setAdminEnquiries((await enRes.json()).enquiries ?? []);
      if (ctRes.ok) setAdminContent((await ctRes.json()).content ?? {});
      if (stRes.ok) setAdminSettings((await stRes.json()).settings ?? null);
      if (usRes.ok) setAdminUsers((await usRes.json()).users ?? []);
      if (alRes.ok) setAuditLogs((await alRes.json()).logs ?? []);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (authLoading) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center text-sm text-[#8A8179]">
        Verifying admin session…
      </main>
    );
  }

  if (!firebaseUser) {
    return (
      <main className="mx-auto max-w-lg px-6 py-24">
        <div className="border border-[#E2D9CE] bg-[#FFFFFF] p-10 text-center">
          <p className="font-display text-3xl tracking-[0.2em] text-[#29211E]">ANVI</p>
          <h1 className="mt-4 font-display text-3xl font-light">Admin Console</h1>
          <p className="mt-2 text-sm text-[#4A3F3A]">
            Sign in with your authorized Google account to manage catalogue, inventory, orders, content, and store settings.
          </p>
          <button
            type="button"
            onClick={handleSignIn}
            className="mt-7 w-full bg-[#29211E] py-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#F8F5F0] hover:bg-[#783B42]"
          >
            Sign in with Google
          </button>
          <button type="button" onClick={() => navigate('/')} className="mt-4 text-xs underline text-[#8A8179]">
            Return to Storefront
          </button>
        </div>
      </main>
    );
  }

  if (!profile || !isAdminRole(profile.role)) {
    return (
      <main className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="font-display text-4xl font-light text-[#29211E]">Access Restricted</h1>
        <p className="mt-3 text-sm text-[#4A3F3A]">
          Your signed-in account ({firebaseUser.email}) does not have an admin role.
        </p>
        <div className="mt-6 flex justify-center gap-4">
          <button type="button" onClick={handleSignOut} className="border border-[#29211E] px-5 py-2.5 text-xs uppercase tracking-wider">
            Sign Out
          </button>
          <button type="button" onClick={() => navigate('/')} className="bg-[#29211E] px-5 py-2.5 text-xs uppercase tracking-wider text-[#F8F5F0]">
            Storefront
          </button>
        </div>
      </main>
    );
  }

  const currency = adminSettings?.currency ?? 'INR';
  const navItems: Array<{ key: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'products', label: 'Products', icon: Package },
    { key: 'inventory', label: 'Inventory', icon: Warehouse },
    { key: 'orders', label: 'Orders', icon: ShoppingCart },
    { key: 'customers', label: 'Customers', icon: Users },
    { key: 'collections', label: 'Collections', icon: FolderKanban },
    { key: 'coupons', label: 'Coupons', icon: Tag },
    { key: 'content', label: 'Content & Sizes', icon: BookOpen },
    { key: 'reviews', label: 'Reviews & Inbox', icon: MessageSquare },
    { key: 'settings', label: 'Settings & Pay', icon: Settings },
    { key: 'users', label: 'Users & Audit', icon: Shield },
  ];

  const handleSavedRefresh = async () => {
    await Promise.all([loadAll(), refreshBootstrap()]);
  };

  return (
    <div className="min-h-screen bg-[#F8F5F0] text-[#29211E]">
      <div className="mx-auto flex max-w-[1440px] flex-col md:flex-row">
        {/* Sidebar */}
        <aside className="w-full border-b border-[#E2D9CE] bg-[#EEE7DE]/60 md:min-h-[calc(100vh-64px)] md:w-64 md:shrink-0 md:border-b-0 md:border-r">
          <div className="p-5 border-b border-[#D4C8BA]">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#8A8179]">Operations Suite</p>
            <p className="mt-0.5 font-display text-2xl text-[#29211E]">ANVI Admin</p>
            <p className="mt-1 text-xs text-[#4A3F3A] truncate">{profile.email}</p>
            <p className="text-[11px] text-[#783B42]">{profile.role}</p>
          </div>
          <nav className="flex overflow-x-auto gap-1 p-3 md:flex-col md:overflow-visible">
            {navItems.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs transition-colors whitespace-nowrap shrink-0 ${
                  tab === key
                    ? 'bg-[#29211E] text-[#F8F5F0]'
                    : 'text-[#4A3F3A] hover:bg-[#E2D9CE]/70 hover:text-[#29211E]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                {label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Panel */}
        <main className="flex-1 p-5 sm:p-8 overflow-x-hidden">
          {loading && !overview ? (
            <p className="py-12 text-sm text-[#8A8179]">Loading dashboard data…</p>
          ) : (
            <>
              {tab === 'overview' && overview && (
                <div className="space-y-8">
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2D9CE] pb-4">
                    <div>
                      <h1 className="font-display text-4xl font-light">Dashboard Overview</h1>
                      <p className="text-xs text-[#8A8179]">Real database figures only. Paid revenue counts verified PAID orders exclusively.</p>
                    </div>
                    <button type="button" onClick={() => navigate('/')} className="text-xs underline underline-offset-4 hover:text-[#783B42]">
                      View Storefront
                    </button>
                  </div>

                  {overview.hasSampleData && (
                    <div className="border border-[#B59A6A]/60 bg-[#EEE7DE]/70 p-4 text-xs text-[#29211E]">
                      Starter sample silhouettes are currently published so you can test the full catalogue and checkout flow. Replace them with verified product names, prices, fabrics, and stock in Products before public launch.
                    </div>
                  )}

                  {/* KPI Row */}
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[
                      { label: 'Total Orders', value: overview.metrics.totalOrders, sub: `${overview.metrics.todayOrders} today · ${overview.metrics.pendingOrders} pending` },
                      { label: 'Order Value (Gross)', value: formatCurrency(overview.metrics.totalOrderValue, currency), sub: 'Excludes cancelled orders' },
                      { label: 'Verified Paid Revenue', value: formatCurrency(overview.metrics.verifiedPaidRevenue, currency), sub: 'Confirmed PAID only' },
                      { label: 'Outstanding / Pending', value: formatCurrency(overview.metrics.outstandingPayments, currency), sub: `Refunded: ${formatCurrency(overview.metrics.refundedAmount, currency)}` },
                    ].map((kpi) => (
                      <div key={kpi.label} className="border border-[#E2D9CE] bg-[#FFFFFF] p-5">
                        <p className="text-[11px] uppercase tracking-[0.12em] text-[#8A8179]">{kpi.label}</p>
                        <p className="mt-2 font-display text-3xl tabular-nums text-[#29211E]">{kpi.value}</p>
                        <p className="mt-1 text-[11px] text-[#8A8179]">{kpi.sub}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="border border-[#E2D9CE] bg-[#FFFFFF] p-6 lg:col-span-7">
                      <div className="flex items-center gap-2 mb-4">
                        <BarChart3 className="h-4 w-4 text-[#B59A6A]" />
                        <h2 className="font-display text-2xl font-light">Orders by Status</h2>
                      </div>
                      {overview.statusBreakdown.length === 0 ? (
                        <p className="py-10 text-center text-xs text-[#8A8179]">No orders recorded yet.</p>
                      ) : (
                        <div className="h-56 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={overview.statusBreakdown}>
                              <XAxis dataKey="status" tick={{ fontSize: 10 }} />
                              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                              <Tooltip />
                              <Bar dataKey="count" fill="#783B42" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>

                    <div className="border border-[#E2D9CE] bg-[#FFFFFF] p-6 lg:col-span-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-2xl font-light">Inventory Alerts</h2>
                        <span className="text-xs tabular-nums text-[#783B42]">
                          {overview.metrics.lowStockCount} low · {overview.metrics.outOfStockCount} out
                        </span>
                      </div>
                      <ul className="divide-y divide-[#E2D9CE] text-xs">
                        {[...overview.outOfStockVariants, ...overview.lowStockVariants].slice(0, 6).map((v: any) => (
                          <li key={v.id} className="flex justify-between py-2.5 tabular-nums">
                            <span>{v.sku} ({v.color} / {v.size})</span>
                            <span className={v.stockQuantity - v.reservedQuantity <= 0 ? 'text-[#783B42] font-medium' : 'text-[#B59A6A]'}>
                              {Math.max(0, v.stockQuantity - v.reservedQuantity)} left
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Notifications */}
                  <div className="border border-[#E2D9CE] bg-[#FFFFFF] p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-display text-2xl font-light">Unread Alerts & Activity</h2>
                      {overview.unreadNotifications.length > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            await authFetch('/api/admin/notifications/mark-read', { method: 'POST' });
                            loadAll();
                          }}
                          className="text-xs underline text-[#783B42]"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {overview.unreadNotifications.length === 0 ? (
                      <p className="text-xs text-[#8A8179]">No unread alerts.</p>
                    ) : (
                      <ul className="divide-y divide-[#E2D9CE] text-xs">
                        {overview.unreadNotifications.map((n: any) => (
                          <li key={n.id} className="py-2.5">
                            <span className="font-medium text-[#29211E]">{n.subject}</span>
                            <span className="mx-1.5 text-[#8A8179]">·</span>
                            <span className="text-[#4A3F3A]">{n.message}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {tab === 'products' && (
                <AdminProductsPanel
                  products={adminProducts}
                  collections={adminCollections}
                  currency={currency}
                  onRefresh={handleSavedRefresh}
                  showToast={showToast}
                />
              )}

              {tab === 'inventory' && (
                <AdminInventoryPanel
                  variants={inventoryData.variants}
                  movements={inventoryData.movements}
                  onRefresh={handleSavedRefresh}
                  showToast={showToast}
                />
              )}

              {tab === 'orders' && (
                <AdminOrdersPanel
                  orders={adminOrders}
                  currency={currency}
                  onRefresh={handleSavedRefresh}
                  showToast={showToast}
                />
              )}

              {tab === 'customers' && (
                <div className="space-y-6">
                  <h2 className="font-display text-3xl font-light border-b border-[#E2D9CE] pb-4">Customers</h2>
                  <div className="overflow-x-auto border border-[#E2D9CE] bg-[#FFFFFF]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#E2D9CE] bg-[#EEE7DE]/50 text-xs uppercase tracking-wider text-[#8A8179]">
                        <tr>
                          <th className="px-4 py-3">Name</th>
                          <th className="px-4 py-3">Email</th>
                          <th className="px-4 py-3">Phone</th>
                          <th className="px-4 py-3">Orders</th>
                          <th className="px-4 py-3">Order Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2D9CE] tabular-nums">
                        {adminCustomers.map((c) => (
                          <tr key={c.id}>
                            <td className="px-4 py-3 font-medium">{c.name}</td>
                            <td className="px-4 py-3 text-xs">{c.email}</td>
                            <td className="px-4 py-3 text-xs">{c.phone}</td>
                            <td className="px-4 py-3 text-xs">{c.orderCount}</td>
                            <td className="px-4 py-3">{formatCurrency(c.totalOrderValue, currency)}</td>
                          </tr>
                        ))}
                        {adminCustomers.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-4 py-10 text-center text-xs text-[#8A8179]">No customers recorded yet.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'collections' && (
                <div className="space-y-6">
                  <h2 className="font-display text-3xl font-light border-b border-[#E2D9CE] pb-4">Collections</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await authFetch('/api/admin/collections', {
                        method: 'POST',
                        body: JSON.stringify({ name: newColName, description: newColDesc }),
                      });
                      if (res.ok) {
                        setNewColName('');
                        setNewColDesc('');
                        showToast('Collection created.');
                        await handleSavedRefresh();
                      }
                    }}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-4 border border-[#E2D9CE] bg-[#FFFFFF] p-4"
                  >
                    <input required value={newColName} onChange={(e) => setNewColName(e.target.value)} placeholder="Collection name" className="border border-[#D4C8BA] px-3 py-2 text-xs" />
                    <input value={newColDesc} onChange={(e) => setNewColDesc(e.target.value)} placeholder="Short description" className="border border-[#D4C8BA] px-3 py-2 text-xs sm:col-span-2" />
                    <button type="submit" className="bg-[#29211E] px-4 py-2 text-xs uppercase tracking-wider text-[#F8F5F0]">
                      Add Collection
                    </button>
                  </form>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {adminCollections.map((c) => (
                      <div key={c.id} className="border border-[#E2D9CE] bg-[#FFFFFF] p-5 space-y-2">
                        <p className="font-display text-2xl">{c.name}</p>
                        <p className="text-xs text-[#4A3F3A]">{c.description}</p>
                        <p className="text-[11px] text-[#8A8179]">
                          {c.isPublished ? 'Published' : 'Hidden'} · {c.isFeatured ? 'Featured' : 'Standard'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'coupons' && (
                <div className="space-y-6">
                  <h2 className="font-display text-3xl font-light border-b border-[#E2D9CE] pb-4">Coupons & Discounts</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await authFetch('/api/admin/coupons', {
                        method: 'POST',
                        body: JSON.stringify({ ...newCoupon, isActive: false }),
                      });
                      const json = await res.json();
                      if (!res.ok) showToast(json.error || 'Could not create coupon.');
                      else {
                        showToast('Coupon created (inactive until you enable it).');
                        setNewCoupon({ code: '', discountType: 'PERCENTAGE', discountValue: 10, minimumOrderValue: 0 });
                        loadAll();
                      }
                    }}
                    className="grid grid-cols-2 gap-3 sm:grid-cols-5 border border-[#E2D9CE] bg-[#FFFFFF] p-4"
                  >
                    <input required placeholder="CODE" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className="border border-[#D4C8BA] px-3 py-2 text-xs uppercase" />
                    <select value={newCoupon.discountType} onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })} className="border border-[#D4C8BA] px-3 py-2 text-xs">
                      <option value="PERCENTAGE">Percent %</option>
                      <option value="FIXED">Fixed Amount</option>
                    </select>
                    <input type="number" min={1} value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })} className="border border-[#D4C8BA] px-3 py-2 text-xs tabular-nums" />
                    <input type="number" min={0} placeholder="Min order" value={newCoupon.minimumOrderValue} onChange={(e) => setNewCoupon({ ...newCoupon, minimumOrderValue: Number(e.target.value) })} className="border border-[#D4C8BA] px-3 py-2 text-xs tabular-nums" />
                    <button type="submit" className="bg-[#29211E] px-4 py-2 text-xs uppercase tracking-wider text-[#F8F5F0]">
                      Create
                    </button>
                  </form>
                  <div className="divide-y divide-[#E2D9CE] border border-[#E2D9CE] bg-[#FFFFFF]">
                    {adminCoupons.map((cp) => (
                      <div key={cp.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
                        <div>
                          <p className="font-medium tracking-wider">{cp.code}</p>
                          <p className="text-xs text-[#8A8179]">
                            {cp.discountType === 'PERCENTAGE' ? `${cp.discountValue}% off` : formatCurrency(cp.discountValue, currency)} · Min {formatCurrency(cp.minimumOrderValue, currency)} · Used {cp.usedCount}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await authFetch(`/api/admin/coupons/${cp.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ isActive: !cp.isActive }),
                            });
                            loadAll();
                          }}
                          className={`border px-3 py-1.5 text-xs ${cp.isActive ? 'border-[#783B42] text-[#783B42]' : 'border-[#D4C8BA] text-[#4A3F3A]'}`}
                        >
                          {cp.isActive ? 'Active (Click to Pause)' : 'Inactive (Click to Enable)'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'content' && (
                <AdminContentPanel initialContent={adminContent} onSaved={handleSavedRefresh} showToast={showToast} />
              )}

              {tab === 'reviews' && (
                <div className="space-y-10">
                  <section className="space-y-4">
                    <h2 className="font-display text-3xl font-light border-b border-[#E2D9CE] pb-3">Reviews Moderation</h2>
                    {adminReviews.length === 0 ? (
                      <p className="text-xs text-[#8A8179]">No reviews submitted yet.</p>
                    ) : (
                      <div className="divide-y divide-[#E2D9CE] border border-[#E2D9CE] bg-[#FFFFFF]">
                        {adminReviews.map((r) => (
                          <div key={r.id} className="flex flex-wrap items-start justify-between gap-4 p-4 text-sm">
                            <div>
                              <p className="font-medium">{r.displayName} · {r.rating}/5 · {r.approvalStatus}</p>
                              <p className="mt-1 text-xs text-[#4A3F3A]">{r.content}</p>
                            </div>
                            <div className="flex gap-2 text-xs">
                              <button
                                type="button"
                                onClick={async () => {
                                  await authFetch(`/api/admin/reviews/${r.id}`, { method: 'PATCH', body: JSON.stringify({ approvalStatus: 'APPROVED' }) });
                                  await handleSavedRefresh();
                                }}
                                className="border border-[#29211E] px-3 py-1"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await authFetch(`/api/admin/reviews/${r.id}`, { method: 'PATCH', body: JSON.stringify({ approvalStatus: 'HIDDEN' }) });
                                  await handleSavedRefresh();
                                }}
                                className="border border-[#D4C8BA] px-3 py-1"
                              >
                                Hide
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="space-y-4">
                    <h2 className="font-display text-3xl font-light border-b border-[#E2D9CE] pb-3">Customer Enquiries</h2>
                    {adminEnquiries.length === 0 ? (
                      <p className="text-xs text-[#8A8179]">Inbox is empty.</p>
                    ) : (
                      <div className="divide-y divide-[#E2D9CE] border border-[#E2D9CE] bg-[#FFFFFF]">
                        {adminEnquiries.map((enq) => (
                          <div key={enq.id} className="flex flex-wrap items-start justify-between gap-4 p-4 text-sm">
                            <div>
                              <p className="font-medium">{enq.subject} · {enq.status}</p>
                              <p className="text-xs text-[#8A8179]">{enq.customerName} ({enq.email})</p>
                              <p className="mt-1 text-xs text-[#4A3F3A]">{enq.message}</p>
                            </div>
                            <select
                              value={enq.status}
                              onChange={async (e) => {
                                await authFetch(`/api/admin/enquiries/${enq.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: e.target.value }),
                                });
                                loadAll();
                              }}
                              className="border border-[#D4C8BA] px-2.5 py-1 text-xs"
                            >
                              <option value="OPEN">Open</option>
                              <option value="IN_PROGRESS">In Progress</option>
                              <option value="RESOLVED">Resolved</option>
                              <option value="CLOSED">Closed</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {tab === 'settings' && adminSettings && (
                <AdminSettingsPanel initialSettings={adminSettings} onSaved={handleSavedRefresh} showToast={showToast} />
              )}

              {tab === 'users' && (
                <div className="space-y-10">
                  <section className="space-y-4">
                    <h2 className="font-display text-3xl font-light border-b border-[#E2D9CE] pb-3">Users & RBAC Permissions</h2>
                    <div className="overflow-x-auto border border-[#E2D9CE] bg-[#FFFFFF]">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#E2D9CE] bg-[#EEE7DE]/50 uppercase text-[#8A8179]">
                          <tr>
                            <th className="px-4 py-3">Email</th>
                            <th className="px-4 py-3">Name</th>
                            <th className="px-4 py-3">Role</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2D9CE]">
                          {adminUsers.map((u) => (
                            <tr key={u.id}>
                              <td className="px-4 py-3">{u.email}</td>
                              <td className="px-4 py-3">{u.name || '—'}</td>
                              <td className="px-4 py-3">
                                <select
                                  value={u.role}
                                  onChange={async (e) => {
                                    const res = await authFetch(`/api/admin/users/${u.id}/role`, {
                                      method: 'PATCH',
                                      body: JSON.stringify({ role: e.target.value }),
                                    });
                                    if (res.ok) {
                                      showToast('Role updated.');
                                      loadAll();
                                    }
                                  }}
                                  className="border border-[#D4C8BA] px-2 py-1 text-xs"
                                >
                                  {['SUPER_ADMIN', 'ADMIN', 'STAFF', 'INVENTORY_MANAGER', 'ORDER_MANAGER', 'CONTENT_MANAGER', 'CUSTOMER'].map((r) => (
                                    <option key={r} value={r}>{r}</option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-[#E2D9CE] pb-3">
                      <ClipboardList className="h-5 w-5 text-[#B59A6A]" />
                      <h2 className="font-display text-3xl font-light">Audit Log</h2>
                    </div>
                    <div className="overflow-x-auto border border-[#E2D9CE] bg-[#FFFFFF]">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#E2D9CE] bg-[#EEE7DE]/50 uppercase text-[#8A8179]">
                          <tr>
                            <th className="px-4 py-2.5">Timestamp</th>
                            <th className="px-4 py-2.5">Actor</th>
                            <th className="px-4 py-2.5">Action</th>
                            <th className="px-4 py-2.5">Entity</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2D9CE] tabular-nums">
                          {auditLogs.map((l) => (
                            <tr key={l.id}>
                              <td className="px-4 py-2.5 text-[#8A8179]">{new Date(l.createdAt).toLocaleString()}</td>
                              <td className="px-4 py-2.5">{l.actorEmail || l.actorId}</td>
                              <td className="px-4 py-2.5 font-medium">{l.action}</td>
                              <td className="px-4 py-2.5">{l.entityType} #{l.entityId}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
