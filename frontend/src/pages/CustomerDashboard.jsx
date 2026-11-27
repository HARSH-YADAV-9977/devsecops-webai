import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageSquare, Package, Plus, RefreshCw, Sparkles } from 'lucide-react';
import { ordersApi, refundsApi, ticketsApi } from '../api/client';
import { EmptyState, ErrorBanner, LoadingSpinner, StatusBadge } from '../components/UiPrimitives';

const ISSUE_CATEGORIES = [
  'Damaged Product',
  'Defective / Not Working',
  'Wrong Item Delivered',
  'Refund Request',
  'Delivery Delay',
  'General Inquiry',
];

export function CustomerDashboard() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('Damaged Product');
  const [priority, setPriority] = useState('medium');
  const [orderId, setOrderId] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const [oRes, tRes, rRes] = await Promise.all([
        ordersApi.list(),
        ticketsApi.list(),
        refundsApi.list(),
      ]);
      setOrders(oRes.orders || []);
      setTickets(tRes.tickets || []);
      setRefunds(rRes.refunds || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openTicketForOrder(order) {
    setOrderId(order.id);
    setCategory('Refund Request');
    setPriority(Number(order.total_amount) > 5000 ? 'high' : 'medium');
    setSubject(`Support for ${order.id} (${order.item_name})`);
    setShowForm(true);
  }

  async function handleCreateTicket(e) {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      const res = await ticketsApi.create({
        subject,
        category,
        priority,
        order_id: orderId || null,
        description,
      });
      setShowForm(false);
      navigate(`/tickets/${res.ticket.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const openTicketsCount = tickets.filter((t) => !['resolved', 'closed'].includes(t.status)).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      {/* Hero Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-emerald-50 p-6">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" /> ShopCare Support Space
          </span>
          <h1 className="text-2xl font-bold text-slate-900">Need help with an order?</h1>
          <p className="text-sm text-slate-600">
            Track deliveries, raise a support ticket, or chat with our AI support agent for instant policy-checked refunds.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Start a Conversation
        </button>
      </div>

      {/* 3 Practical KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your Orders</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{orders.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Tickets</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600">{openTicketsCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Refund Requests</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{refunds.length}</p>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {showForm && (
        <form
          onSubmit={handleCreateTicket}
          className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">Raise a Support Ticket</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Issue Category <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Priority <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Related Order (Optional)</label>
              <select
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">No specific order</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} — {o.item_name} (₹{o.total_amount})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Subject <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Requesting refund for defective earbuds"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your issue or refund request..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {creating ? 'Creating & Contacting AI...' : 'Create Ticket'}
            </button>
          </div>
        </form>
      )}

      {/* Orders */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-indigo-600" />
          <h2 className="text-lg font-semibold text-slate-900">Your Orders</h2>
        </div>
        {orders.length === 0 ? (
          <EmptyState title="No orders found" description="Orders placed with your account will appear here." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {orders.map((order) => (
              <div key={order.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-indigo-600">{order.id}</span>
                    <StatusBadge value={order.status} />
                  </div>
                  <h3 className="mt-2 font-semibold text-slate-900">{order.item_name}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Category: {order.category} • ₹{Number(order.total_amount).toLocaleString('en-IN')}
                  </p>
                  {order.delivery_date && (
                    <p className="mt-1 text-xs text-slate-400">
                      Delivered {new Date(order.delivery_date).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => openTicketForOrder(order)}
                  className="mt-4 w-full rounded-lg border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Get Help / Request Refund
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tickets & Refunds */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-semibold text-slate-900">Support Tickets</h2>
          </div>
          {tickets.length === 0 ? (
            <EmptyState title="No tickets yet" description="Raise a ticket above to chat with our AI support agent." />
          ) : (
            <div className="space-y-2.5">
              {tickets.map((t) => (
                <Link
                  key={t.id}
                  to={`/tickets/${t.id}`}
                  className="block rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{t.subject}</span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge value={t.priority} />
                      <StatusBadge value={t.status} />
                    </div>
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-500">{t.description}</p>
                  <div className="mt-2 flex items-center gap-3 text-xs text-slate-400">
                    <span>#{t.id}</span>
                    {t.order_id && <span className="font-mono">{t.order_id}</span>}
                    <span>{t.category}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-semibold text-slate-900">Refund Progress</h2>
          </div>
          {refunds.length === 0 ? (
            <EmptyState title="No refund requests" description="Refund requests and their approval progress will appear here." />
          ) : (
            <div className="space-y-2.5">
              {refunds.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {r.order_id} — ₹{Number(r.amount).toLocaleString('en-IN')}
                    </span>
                    <StatusBadge value={r.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{r.reason}</p>
                  <p className="mt-2 text-xs text-slate-400">
                    Requested {new Date(r.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
