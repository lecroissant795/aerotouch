import React, { useCallback, useEffect, useState } from 'react';
import { Lock, Package, RefreshCw, Search } from 'lucide-react';

type Stage = 'processing' | 'shipped' | 'out_for_delivery' | 'delivered';

interface AdminOrder {
  name: string;
  email: string | null;
  createdAt: string;
  cancelled: boolean;
  fulfillmentStatus: string;
  financialStatus: string;
  total: { amount: string; currencyCode: string } | null;
  customerName: string | null;
  address1: string | null;
  city: string | null;
  country: string | null;
  items: { title: string; quantity: number }[];
  progress: { stage: Stage; estimatedDelivery: string | null; notes: Record<string, string>; updatedAt: string } | null;
}

interface Draft {
  stage: Stage | 'auto';
  note: string;
  estimatedDelivery: string;
}

const NOTE_MAX_LENGTH = 140;

const PASSWORD_KEY = 'aerotouch_admin_pw';

/** Same wording the customer sees on the Track Your Order timeline. */
const stageLabel = (stage: Stage | 'auto', country: string | null) => {
  switch (stage) {
    case 'auto': return 'Automatic (from Shopify)';
    case 'processing': return 'Processing';
    case 'shipped': return 'Out for Delivery';
    case 'out_for_delivery': return country ? `Arrive to ${country}` : 'Arrive to Your Country';
    case 'delivered': return 'Delivered';
  }
};

const STAGES: Stage[] = ['processing', 'shipped', 'out_for_delivery', 'delivered'];

/**
 * Quick-pick wording for the Note field, per stage. Known order details (country, city, address)
 * are filled in; anything unknown stays in [brackets] and is selected for typing after a click.
 */
const noteSuggestions = (stage: Stage | 'auto', order: AdminOrder): string[] => {
  const country = order.country || '[Country]';
  const place = [order.city, order.country].filter(Boolean).join(', ') || '[City, Country]';
  const address = [order.address1, order.city, order.country].filter(Boolean).join(', ') || '[Address]';
  switch (stage) {
    case 'processing':
      return ['Label Created', 'Warehouse Processing', 'Packing'];
    case 'shipped':
      return [
        `Pre-shipment sent to ${country}`,
        'Departed from Warehouse',
        'Arrived at EQuick Operation Center',
        'Departed from EQuick Operation Center',
        'Arrived at Original Airport',
        'Departed at Original Airport',
      ];
    case 'out_for_delivery':
      return [
        `Arrived at International airport ${place}`,
        'Released from Customs',
        'Handed over to final mile carrier',
        'Picked up [Airport]',
        `Your parcel is in transit to delivery depot ${order.city || '[City]'}`,
      ];
    case 'delivered':
      return [`Delivered to ${address}`];
    default:
      return [];
  }
};

const formatMoney = (money: AdminOrder['total']) => {
  if (!money) return '';
  const value = Number(money.amount);
  if (Number.isNaN(value)) return '';
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: money.currencyCode }).format(value);
  } catch {
    return `${value.toFixed(2)} ${money.currencyCode}`;
  }
};

const readStoredPassword = () => {
  try {
    return sessionStorage.getItem(PASSWORD_KEY) || '';
  } catch {
    return '';
  }
};

export const AdminOrdersPage: React.FC = () => {
  const [password, setPassword] = useState(readStoredPassword);
  const [passwordInput, setPasswordInput] = useState('');
  const [authed, setAuthed] = useState(false);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [savingName, setSavingName] = useState<string | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [endCursor, setEndCursor] = useState<string | null>(null);
  const [hasNext, setHasNext] = useState(false);
  const [storageOk, setStorageOk] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Keep this page out of search engines.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const api = useCallback(
    async (pw: string, init?: RequestInit, query = '') => {
      const response = await fetch(`/api/admin-orders${query}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', 'x-admin-password': pw },
      });
      const data = await response.json().catch(() => ({}));
      return { ok: response.ok, status: response.status, data };
    },
    []
  );

  const load = useCallback(
    async (pw: string, opts: { q?: string; after?: string | null; append?: boolean } = {}) => {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (opts.q) params.set('q', opts.q);
      if (opts.after) params.set('after', opts.after);
      const qs = params.toString();
      try {
        const { ok, status, data } = await api(pw, undefined, qs ? `?${qs}` : '');
        if (!ok) {
          if (status === 401) {
            setAuthed(false);
            try { sessionStorage.removeItem(PASSWORD_KEY); } catch { /* ignore */ }
          }
          setError(data.error || 'Could not load orders.');
          return;
        }
        setAuthed(true);
        setStorageOk(data.progressStorage !== false);
        setOrders((prev) => (opts.append ? [...prev, ...data.orders] : data.orders));
        setHasNext(Boolean(data.pageInfo?.hasNextPage));
        setEndCursor(data.pageInfo?.endCursor || null);
      } catch {
        setError('Network error. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [api]
  );

  // Auto-login with a password remembered for this browser tab.
  useEffect(() => {
    if (password) void load(password);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const pw = passwordInput.trim();
    if (!pw) return;
    setPassword(pw);
    try { sessionStorage.setItem(PASSWORD_KEY, pw); } catch { /* ignore */ }
    void load(pw);
  };

  const handleLogout = () => {
    setAuthed(false);
    setPassword('');
    setPasswordInput('');
    setOrders([]);
    try { sessionStorage.removeItem(PASSWORD_KEY); } catch { /* ignore */ }
  };

  const draftFor = (order: AdminOrder): Draft =>
    drafts[order.name] ?? {
      stage: order.progress?.stage ?? 'auto',
      note: order.progress?.notes?.[order.progress.stage] ?? '',
      estimatedDelivery: order.progress?.estimatedDelivery ?? '',
    };

  /** The note saved for a given stage (each stage keeps its own note). */
  const savedNote = (order: AdminOrder, stage: Draft['stage']) =>
    stage === 'auto' ? '' : order.progress?.notes?.[stage] ?? '';

  const updateDraft = (order: AdminOrder, patch: Partial<Draft>) =>
    setDrafts((prev) => ({ ...prev, [order.name]: { ...draftFor(order), ...patch } }));

  const isDirty = (order: AdminOrder) => {
    const d = draftFor(order);
    const savedStage = order.progress?.stage ?? 'auto';
    const savedEst = order.progress?.estimatedDelivery ?? '';
    return (
      d.stage !== savedStage ||
      (d.stage !== 'auto' &&
        (d.estimatedDelivery.trim() !== savedEst || d.note.trim() !== savedNote(order, d.stage)))
    );
  };

  /** Fill the note from a suggestion, then focus it and select any [placeholder] left to fill in. */
  const applySuggestion = (order: AdminOrder, text: string) => {
    updateDraft(order, { note: text.slice(0, NOTE_MAX_LENGTH) });
    requestAnimationFrame(() => {
      const input = document.getElementById(`note-${order.name}`) as HTMLInputElement | null;
      if (!input) return;
      input.focus();
      const match = /\[[^\]]+\]/.exec(input.value);
      if (match) input.setSelectionRange(match.index, match.index + match[0].length);
    });
  };

  const handleSave = async (order: AdminOrder) => {
    const d = draftFor(order);
    setSavingName(order.name);
    setError('');
    try {
      const { ok, data } = await api(password, {
        method: 'POST',
        body: JSON.stringify({ orderName: order.name, stage: d.stage, estimatedDelivery: d.estimatedDelivery, note: d.note }),
      });
      if (!ok) {
        setError(data.error || 'Could not save.');
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.name === order.name
            ? {
                ...o,
                progress: data.progress
                  ? {
                      stage: data.progress.stage,
                      estimatedDelivery: data.progress.estimatedDelivery,
                      notes: data.progress.notes || {},
                      updatedAt: new Date().toISOString(),
                    }
                  : null,
              }
            : o
        )
      );
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[order.name];
        return next;
      });
      setSavedName(order.name);
      setTimeout(() => setSavedName((n) => (n === order.name ? null : n)), 2500);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSavingName(null);
    }
  };

  if (!authed) {
    return (
      <div className="bg-brand-light min-h-screen pt-28 pb-12">
        <div className="max-w-sm mx-auto px-4">
          <form onSubmit={handleLogin} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 space-y-5">
            <div className="flex items-center gap-2 text-brand-dark font-bold text-lg">
              <Lock className="w-5 h-5" /> Admin
            </div>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Admin password"
              autoComplete="current-password"
              className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-dark text-white font-bold py-3 rounded-lg hover:bg-brand-orange transition-colors disabled:opacity-70"
            >
              {loading ? 'Checking...' : 'Sign in'}
            </button>
            {error && <p className="text-sm text-red-600 text-center">{error}</p>}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-brand-light min-h-screen pt-24 pb-12">
      <div className="container mx-auto px-4 md:px-6 max-w-5xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-brand-dark">Orders &amp; shipping progress</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => load(password, { q: search.trim() })}
              disabled={loading}
              className="inline-flex items-center gap-2 text-sm font-medium text-brand-dark hover:text-brand-orange disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button onClick={handleLogout} className="text-sm text-slate-500 hover:text-brand-dark">Sign out</button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load(password, { q: search.trim() });
          }}
          className="flex gap-2 mb-6"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order number (#1002) or full email"
              className="w-full pl-9 pr-4 py-3 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
            />
          </div>
          <button type="submit" className="px-5 py-3 rounded-lg bg-brand-dark text-white font-bold hover:bg-brand-orange transition-colors">
            Search
          </button>
        </form>

        {!storageOk && (
          <div className="mb-4 p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800">
            Progress can&apos;t be saved yet: Supabase isn&apos;t configured on the server (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY) or the
            <code className="mx-1">order_shipping_progress</code> migration hasn&apos;t been run.
          </div>
        )}
        {error && <div className="mb-4 p-4 rounded-lg bg-red-50 text-sm text-red-600">{error}</div>}

        <div className="space-y-4">
          {orders.map((order) => {
            const d = draftFor(order);
            const dirty = isDirty(order);
            return (
              <div key={order.name} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-brand-dark text-lg">{order.name}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{order.fulfillmentStatus}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{order.financialStatus}</span>
                      {order.cancelled && <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">Cancelled</span>}
                    </div>
                    <p className="text-sm text-slate-600 mt-1">
                      {order.customerName || 'No name'} · {order.email || 'No email'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {order.country ? ` · ${[order.city, order.country].filter(Boolean).join(', ')}` : ''}
                      {order.total ? ` · ${formatMoney(order.total)}` : ''}
                    </p>
                  </div>
                  <ul className="text-sm text-slate-600 md:text-right">
                    {order.items.map((item, i) => (
                      <li key={i} className="flex items-center gap-1.5 md:justify-end">
                        <Package className="w-3.5 h-3.5 text-slate-300" /> {item.title} × {item.quantity}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-[1fr_1.2fr_1fr_auto] gap-3 items-end">
                  <label className="block">
                    <span className="block text-xs font-medium text-slate-500 mb-1">Progress shown to customer</span>
                    <select
                      value={d.stage}
                      onChange={(e) => {
                        // Each stage keeps its own note, so show the note saved for the stage just picked.
                        const stage = e.target.value as Draft['stage'];
                        updateDraft(order, { stage, note: savedNote(order, stage) });
                      }}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
                    >
                      {(['auto', ...STAGES] as const).map((s) => (
                        <option key={s} value={s}>{stageLabel(s, order.country)}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="block text-xs font-medium text-slate-500 mb-1">Note (optional)</span>
                    <input
                      id={`note-${order.name}`}
                      value={d.note}
                      onChange={(e) => updateDraft(order, { note: e.target.value })}
                      disabled={d.stage === 'auto'}
                      maxLength={NOTE_MAX_LENGTH}
                      placeholder="Shown under this step"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange disabled:bg-slate-50 disabled:text-slate-400"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-xs font-medium text-slate-500 mb-1">Estimated delivery (optional)</span>
                    <input
                      value={d.estimatedDelivery}
                      onChange={(e) => updateDraft(order, { estimatedDelivery: e.target.value })}
                      disabled={d.stage === 'auto'}
                      maxLength={80}
                      placeholder="e.g. Dec 28 – Jan 4"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange disabled:bg-slate-50 disabled:text-slate-400"
                    />
                  </label>
                  <button
                    onClick={() => handleSave(order)}
                    disabled={!dirty || savingName === order.name || !storageOk}
                    className="px-5 py-2.5 rounded-lg bg-brand-dark text-white font-bold hover:bg-brand-orange transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {savingName === order.name ? 'Saving...' : savedName === order.name ? 'Saved ✓' : 'Save'}
                  </button>
                </div>

                {noteSuggestions(d.stage, order).length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">Note suggestions:</span>
                    {noteSuggestions(d.stage, order).map((text) => (
                      <button
                        key={text}
                        type="button"
                        onClick={() => applySuggestion(order, text)}
                        className="text-xs px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-orange hover:text-brand-orange transition-colors text-left"
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {!loading && orders.length === 0 && (
            <p className="text-center text-slate-500 py-12">No orders found.</p>
          )}
        </div>

        {hasNext && (
          <div className="text-center mt-6">
            <button
              onClick={() => load(password, { q: search.trim(), after: endCursor, append: true })}
              disabled={loading}
              className="px-6 py-3 rounded-lg border border-slate-200 bg-white font-medium text-brand-dark hover:border-brand-orange disabled:opacity-60"
            >
              {loading ? 'Loading...' : 'Load more'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
