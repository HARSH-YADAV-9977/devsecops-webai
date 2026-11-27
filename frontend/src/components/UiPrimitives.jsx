import { useState } from 'react';
import { AlertCircle, BookOpen, Loader2, LogOut, ShieldCheck, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PolicyModal } from './PolicyModal';

const BADGE_STYLES = {
  open: 'bg-sky-100 text-sky-800',
  in_progress: 'bg-amber-100 text-amber-800',
  escalated: 'bg-rose-100 text-rose-800',
  resolved: 'bg-emerald-100 text-emerald-800',
  closed: 'bg-slate-200 text-slate-700',
  approved: 'bg-emerald-100 text-emerald-800',
  pending_escalation: 'bg-rose-100 text-rose-800',
  pending: 'bg-amber-100 text-amber-800',
  rejected: 'bg-red-100 text-red-800',
  more_info_requested: 'bg-amber-100 text-amber-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  shipped: 'bg-sky-100 text-sky-800',
  cancelled: 'bg-slate-200 text-slate-700',
  high: 'bg-rose-100 text-rose-800',
  medium: 'bg-amber-100 text-amber-800',
  low: 'bg-slate-100 text-slate-700',
};

export function StatusBadge({ value }) {
  const key = String(value || '').toLowerCase();
  const cls = BADGE_STYLES[key] || 'bg-slate-100 text-slate-700';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${cls}`}>
      {String(value || '').replace(/_/g, ' ')}
    </span>
  );
}

/**
 * Renders **bold** spans cleanly inside chat bubbles without raw markdown asterisks.
 */
export function FormattedMessage({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="space-y-1 leading-relaxed">
      {lines.map((line, idx) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={idx} className={line.trim() === '' ? 'h-1' : ''}>
            {parts.map((part, pIdx) =>
              part.startsWith('**') && part.endsWith('**') ? (
                <strong key={pIdx} className="font-semibold">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <span key={pIdx}>{part}</span>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
      <div className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="text-xs font-semibold text-rose-700 hover:underline">
          Dismiss
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Navbar() {
  const { user, logout } = useAuth();
  const [policyOpen, setPolicyOpen] = useState(false);

  if (!user) return null;

  const isStaff = user.role === 'support_agent';

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to={isStaff ? '/support' : '/dashboard'} className="flex items-center gap-2 font-bold text-slate-900">
            {isStaff ? (
              <ShieldCheck className="h-6 w-6 text-indigo-600" />
            ) : (
              <ShoppingBag className="h-6 w-6 text-indigo-600" />
            )}
            <span>ShopCare AI</span>
            {isStaff && (
              <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                Staff Console
              </span>
            )}
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setPolicyOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Return &amp; Refund Policies</span>
              <span className="sm:hidden">Policies</span>
            </button>

            <div className="hidden text-right md:block">
              <p className="text-sm font-medium text-slate-800">{user.name}</p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>
      <PolicyModal open={policyOpen} onClose={() => setPolicyOpen(false)} />
    </>
  );
}
