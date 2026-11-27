import { useEffect, useState } from 'react';
import { BookOpen, Clock, Search, ShieldAlert, X } from 'lucide-react';
import { policiesApi } from '../api/client';
import { LoadingSpinner } from './UiPrimitives';

export function PolicyModal({ open, onClose }) {
  const [policies, setPolicies] = useState([]);
  const [limitInr, setLimitInr] = useState(5000);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || policies.length > 0) return;
    setLoading(true);
    policiesApi
      .list()
      .then((res) => {
        setPolicies(res.policies || []);
        if (res.autoRefundLimitInr) setLimitInr(res.autoRefundLimitInr);
      })
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  const filtered = policies.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.category.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q) ||
      p.eligibleReasons.some((r) => r.toLowerCase().includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Return &amp; Refund Policies</h2>
              <p className="text-xs text-slate-500">
                Transparent return windows and eligibility guidelines by category (Auto-refund cap: ₹{limitInr.toLocaleString('en-IN')})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-100 px-6 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search category (e.g. Electronics, Apparel, Home, Groceries)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {loading ? (
            <LoadingSpinner label="Loading policies..." />
          ) : filtered.length === 0 ? (
            <p className="text-center text-sm text-slate-500">No matching policy categories found.</p>
          ) : (
            filtered.map((p) => (
              <div key={p.category} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{p.category}</h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      p.windowDays > 0
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    {p.windowLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{p.summary}</p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                      Eligible Reasons
                    </p>
                    <ul className="mt-1 list-disc pl-4 text-xs text-slate-600 space-y-0.5">
                      {p.eligibleReasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700">
                      Exceptions
                    </p>
                    <ul className="mt-1 list-disc pl-4 text-xs text-slate-600 space-y-0.5">
                      {p.exceptions.map((ex) => (
                        <li key={ex}>{ex}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <p className="border-t border-slate-200/70 pt-2 text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700">Condition:</span> {p.condition}
                </p>
              </div>
            ))
          )}

          <div className="flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs text-indigo-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <span>
              <strong>Human Review Rule:</strong> Any refund request above{' '}
              <strong>₹{limitInr.toLocaleString('en-IN')}</strong> is automatically escalated to a human support agent for verification.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
