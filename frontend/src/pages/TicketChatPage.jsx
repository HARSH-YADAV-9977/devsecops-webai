import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bot, Send, ShieldAlert, User } from 'lucide-react';
import { ticketsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner, FormattedMessage, LoadingSpinner, StatusBadge } from '../components/UiPrimitives';

export function TicketChatPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);

  async function loadTicket() {
    setLoading(true);
    setError('');
    try {
      const res = await ticketsApi.get(id);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTicket();
  }, [id]);

  async function handleSend(e) {
    e.preventDefault();
    if (!messageText.trim()) return;
    setSending(true);
    setError('');
    try {
      const res = await ticketsApi.sendMessage(id, messageText.trim());
      setData((prev) => ({
        ...prev,
        ticket: res.ticket,
        messages: res.messages,
      }));
      setMessageText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading conversation..." />;

  const backPath = user?.role === 'support_agent' ? '/support' : '/dashboard';
  if (!data?.ticket) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 space-y-4">
        <Link to={backPath} className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <ErrorBanner message={error || 'Ticket not found.'} />
      </div>
    );
  }

  const { ticket, messages, order, refunds } = data;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to={backPath}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              #{ticket.id} — {ticket.subject}
            </h1>
            <p className="text-xs text-slate-500">Category: {ticket.category}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge value={ticket.priority} />
          <StatusBadge value={ticket.status} />
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        {/* Chat Column */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
          <div className="border-b border-slate-100 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Conversation History
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4" style={{ maxHeight: '520px' }}>
            {messages.map((m) => {
              const isCustomer = m.sender_type === 'customer';
              const isStaff = m.sender_type === 'staff';
              return (
                <div key={m.id} className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                      isCustomer
                        ? 'bg-indigo-600 text-white'
                        : isStaff
                          ? 'border border-amber-200 bg-amber-50 text-slate-900'
                          : 'border border-slate-200 bg-slate-100 text-slate-900'
                    }`}
                  >
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold opacity-80">
                      {isCustomer ? (
                        <User className="h-3.5 w-3.5" />
                      ) : isStaff ? (
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-700" />
                      ) : (
                        <Bot className="h-3.5 w-3.5 text-indigo-600" />
                      )}
                      <span>
                        {isCustomer ? 'Customer' : isStaff ? 'Support Agent' : 'AI Support Agent'}
                      </span>
                      <span>•</span>
                      <span>{new Date(m.created_at).toLocaleTimeString()}</span>
                    </div>
                    <FormattedMessage text={m.content} />
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSend} className="border-t border-slate-100 p-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Type your message (e.g., 'Please refund ORD-1001')..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !messageText.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {sending ? 'Sending...' : 'Send'}
              </button>
            </div>
          </form>
        </div>

        {/* Context Sidebar */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-semibold text-slate-900">Order Context</h2>
            {order ? (
              <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                <p>
                  <span className="font-semibold text-slate-800">Order ID:</span>{' '}
                  <span className="font-mono">{order.id}</span>
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Item:</span> {order.item_name}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Category:</span> {order.category}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Total:</span> ₹
                  {Number(order.total_amount).toLocaleString('en-IN')}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <span className="font-semibold text-slate-800">Status:</span>
                  <StatusBadge value={order.status} />
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">No order linked to this ticket yet.</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-semibold text-slate-900">Refund Status</h2>
            {refunds && refunds.length > 0 ? (
              <div className="mt-3 space-y-2">
                {refunds.map((r) => (
                  <div key={r.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">₹{Number(r.amount).toLocaleString('en-IN')}</span>
                      <StatusBadge value={r.status} />
                    </div>
                    <p className="mt-1 text-slate-600">{r.reason}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">No refund records for this ticket.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
