import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  Search,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { auditApi, escalationsApi, refundsApi, ticketsApi } from '../api/client';
import { EmptyState, ErrorBanner, LoadingSpinner, StatusBadge } from '../components/UiPrimitives';

export function SupportDashboard() {
  const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' | 'escalations' | 'audit'
  const [tickets, setTickets] = useState([]);
  const [escalations, setEscalations] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [auditEvents, setAuditEvents] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [internalNote, setInternalNote] = useState('');
  const [customerMessage, setCustomerMessage] = useState('');
  const [reviewingId, setReviewingId] = useState(null);

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [tRes, eRes, rRes, aRes] = await Promise.all([
        ticketsApi.list({ q: search, status: statusFilter, priority: priorityFilter }),
        escalationsApi.list(),
        refundsApi.list(),
        auditApi.list(),
      ]);
      setTickets(tRes.tickets || []);
      setEscalations(eRes.escalations || []);
      setRefunds(rRes.refunds || []);
      setAuditEvents(aRes.events || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [statusFilter, priorityFilter]);

  async function inspectTicket(id) {
    setError('');
    try {
      const res = await ticketsApi.get(id);
      setSelectedTicket(res);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleReview(escalationId, decision) {
    setReviewingId(escalationId);
    setError('');
    try {
      await escalationsApi.review(escalationId, {
        decision,
        internal_note: internalNote,
        customer_message: customerMessage,
      });
      setInternalNote('');
      setCustomerMessage('');
      await loadAll();
      if (selectedTicket?.ticket?.id) {
        await inspectTicket(selectedTicket.ticket.id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setReviewingId(null);
    }
  }

  async function handleStatusChange(ticketId, status) {
    try {
      await ticketsApi.update(ticketId, { status });
      await loadAll();
      if (selectedTicket?.ticket?.id === ticketId) {
        await inspectTicket(ticketId);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  const pendingEscalationsCount = escalations.filter((e) => e.decision === 'pending').length;
  const pendingRefundsCount = refunds.filter((r) => r.status === 'pending_escalation').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Support Staff Operations Console</h1>
        <p className="text-sm text-slate-500">
          Resolve customer queries, review high-value escalations (&gt; ₹5,000), and monitor security audit logs.
        </p>
      </div>

      {/* 4 KPI Summary Boxes */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Tickets</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{tickets.length}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">All customer support requests</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">Pending Escalations</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">{pendingEscalationsCount}</p>
          <p className="mt-0.5 text-[11px] text-rose-600/80">Awaiting staff decision</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Pending Refunds</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">{pendingRefundsCount}</p>
          <p className="mt-0.5 text-[11px] text-amber-700/80">Orders &gt; ₹5,000 held for review</p>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Audit Events</p>
          <p className="mt-1 text-2xl font-bold text-indigo-700">{auditEvents.length}</p>
          <p className="mt-0.5 text-[11px] text-indigo-700/80">Refunds, escalations &amp; blocks</p>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {/* 3 Clean Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('tickets')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'tickets'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ClipboardList className="h-4 w-4" /> All Tickets
        </button>
        <button
          onClick={() => setActiveTab('escalations')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'escalations'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShieldAlert className="h-4 w-4" /> Escalations &amp; Refunds
          {pendingEscalationsCount > 0 && (
            <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] text-white">
              {pendingEscalationsCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'audit'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Activity className="h-4 w-4" /> Audit Log
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading support console..." />
      ) : activeTab === 'tickets' ? (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadAll()}
                placeholder="Search tickets by subject, description, or Order ID..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="escalated">Escalated</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <button
              onClick={loadAll}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Search
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-2.5">
              {tickets.length === 0 ? (
                <EmptyState title="No matching tickets" description="Try clearing your search or status filters." />
              ) : (
                tickets.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => inspectTicket(t.id)}
                    className={`cursor-pointer rounded-xl border p-4 transition ${
                      selectedTicket?.ticket?.id === t.id
                        ? 'border-indigo-500 bg-indigo-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        #{t.id} {t.subject}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge value={t.priority} />
                        <StatusBadge value={t.status} />
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Customer: {t.customer_name} ({t.customer_email}) {t.order_id ? `• ${t.order_id}` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              {!selectedTicket ? (
                <p className="text-sm text-slate-500">
                  Select a ticket on the left to inspect order details and conversation history.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        #{selectedTicket.ticket.id} — {selectedTicket.ticket.subject}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {selectedTicket.ticket.customer_name} • {selectedTicket.ticket.category}
                      </p>
                    </div>
                    <Link
                      to={`/tickets/${selectedTicket.ticket.id}`}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
                    >
                      Open Chat
                    </Link>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold text-slate-600">Update Status:</label>
                    <select
                      value={selectedTicket.ticket.status}
                      onChange={(e) => handleStatusChange(selectedTicket.ticket.id, e.target.value)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                    >
                      <option value="open">open</option>
                      <option value="in_progress">in_progress</option>
                      <option value="escalated">escalated</option>
                      <option value="resolved">resolved</option>
                      <option value="closed">closed</option>
                    </select>
                  </div>

                  {selectedTicket.order && (
                    <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                      <p className="font-semibold">
                        Order {selectedTicket.order.id}: {selectedTicket.order.item_name}
                      </p>
                      <p>
                        ₹{Number(selectedTicket.order.total_amount).toLocaleString('en-IN')} • {selectedTicket.order.category} • Status:{' '}
                        {selectedTicket.order.status}
                      </p>
                    </div>
                  )}

                  <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-slate-100 p-3">
                    {selectedTicket.messages.map((m) => (
                      <div key={m.id} className="text-xs">
                        <span className="font-bold uppercase text-slate-700">{m.sender_type}: </span>
                        <span className="text-slate-600">{m.content}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : activeTab === 'escalations' ? (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">Escalation Review Queue</h2>
            {escalations.length === 0 ? (
              <EmptyState title="No escalations" description="High-value refunds (> ₹5,000) will appear here for staff review." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {escalations.map((esc) => (
                  <div key={esc.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Ticket #{esc.ticket_id} {esc.order_id ? `• ${esc.order_id}` : ''}
                        </p>
                        <p className="text-xs text-slate-600">{esc.summary}</p>
                      </div>
                      <StatusBadge value={esc.decision} />
                    </div>

                    {esc.refund_amount && (
                      <p className="text-xs font-semibold text-rose-700">
                        Requested Refund: ₹{Number(esc.refund_amount).toLocaleString('en-IN')}
                      </p>
                    )}

                    {esc.decision === 'pending' && (
                      <div className="space-y-2 border-t border-slate-100 pt-2">
                        <input
                          type="text"
                          placeholder="Internal staff note (hidden from customer)..."
                          value={internalNote}
                          onChange={(e) => setInternalNote(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Optional message to customer..."
                          value={customerMessage}
                          onChange={(e) => setCustomerMessage(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            disabled={reviewingId === esc.id}
                            onClick={() => handleReview(esc.id, 'approved')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Refund
                          </button>
                          <button
                            disabled={reviewingId === esc.id}
                            onClick={() => handleReview(esc.id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                          <button
                            disabled={reviewingId === esc.id}
                            onClick={() => handleReview(esc.id, 'more_info_requested')}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                          >
                            <HelpCircle className="h-3.5 w-3.5" /> Request Info
                          </button>
                        </div>
                      </div>
                    )}

                    {esc.internal_note && (
                      <p className="rounded bg-slate-50 p-2 text-xs text-slate-600">
                        <span className="font-semibold">Internal Note:</span> {esc.internal_note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">Refund Queue</h2>
            {refunds.length === 0 ? (
              <EmptyState title="No refund records yet" />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Order ID</th>
                      <th className="px-4 py-3 font-semibold">Amount</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Reason</th>
                      <th className="px-4 py-3 font-semibold">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {refunds.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-900">{r.order_id}</td>
                        <td className="px-4 py-3 font-semibold">₹{Number(r.amount).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3"><StatusBadge value={r.status} /></td>
                        <td className="px-4 py-3 text-slate-600">{r.reason}</td>
                        <td className="px-4 py-3 text-slate-400">{new Date(r.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Audit Log Tab */
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">Security &amp; Refund Audit Trail</h2>
          {auditEvents.length === 0 ? (
            <EmptyState title="No audit events recorded yet" />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Actor</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Entity</th>
                    <th className="px-4 py-3 font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="px-4 py-3 font-mono font-semibold text-indigo-700">{ev.action}</td>
                      <td className="px-4 py-3 text-slate-800">{ev.actor_name || ev.actor_email || 'System'}</td>
                      <td className="px-4 py-3 text-slate-500">{ev.actor_role || 'system'}</td>
                      <td className="px-4 py-3 font-mono text-slate-600">
                        {ev.entity_type} #{ev.entity_id}
                      </td>
                      <td className="px-4 py-3 text-slate-400">{new Date(ev.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
