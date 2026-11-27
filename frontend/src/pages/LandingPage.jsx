import { Link } from 'react-router-dom';
import { ArrowRight, Bot, CheckCircle2, ShieldCheck, ShoppingBag, UserCheck } from 'lucide-react';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <ShoppingBag className="h-6 w-6 text-indigo-600" />
            <span className="text-lg">ShopCare AI</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Create account
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Bot className="h-3.5 w-3.5" /> AI Support Agent + Human Review
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Orders, refunds and answers,{' '}
              <span className="text-indigo-600">resolved in one chat.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600">
              Raise a support ticket, track your order, and chat with our AI support agent.
              Every refund is verified by the backend against return windows, order ownership,
              and our ₹5,000 human-review threshold.
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
              >
                Start a conversation <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Staff sign in
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-800">Ticket #101 • Damaged item</span>
              <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                Open
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl bg-slate-900 px-3.5 py-2.5 text-white">
                  My wireless earbuds arrived with a cracked case. I&apos;d like a refund.
                </div>
              </div>
              <div className="flex justify-start">
                <div className="max-w-[82%] rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-700">
                  I&apos;m sorry about that! Could you share your Order ID so I can check eligibility?
                </div>
              </div>
              <div className="flex justify-end">
                <div className="rounded-2xl bg-slate-900 px-3.5 py-2 text-white">
                  Order #ORD-1001
                </div>
              </div>
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-700">
                  Delivered 2 days ago, within the 7-day Electronics return window. Refund of ₹2,499 is eligible!
                </div>
              </div>
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">
              <CheckCircle2 className="h-3.5 w-3.5" /> Refund approved • Backend verified
            </div>
          </div>
        </div>

        <section className="mt-16 grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-3 inline-flex rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <Bot className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">AI Chat Agent</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Asks for missing details like Order ID, checks live order status, and retrieves rules from our local return policy.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-3 inline-flex rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Safe Refunds</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Server-side checks enforce ownership, return windows, idempotency keys, and prompt-injection protection.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-3 inline-flex rounded-xl bg-rose-50 p-2.5 text-rose-600">
              <UserCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Human Review</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Refunds above ₹5,000 automatically escalate to support staff to approve, reject, or request more info.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
