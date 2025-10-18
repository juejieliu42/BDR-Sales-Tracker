
import { Link } from 'react-router-dom';

import logo from '../assets/ChatGPT Image Oct 5, 2025, 09_30_49 PM.png';

const featureCards = [
  {
    title: 'Unified Metrics',
    description: 'Log dials, emails, conversations, QDCs, and SQOs in seconds and keep every activity synced to live goals.',
    icon: 'activity',
  },
  {
    title: 'Pipeline Control',
    description: 'Organize accounts by intent, capture BANT notes, and schedule nudges before follow-ups go cold.',
    icon: 'briefcase',
  },
  {
    title: 'Compensation Clarity',
    description: 'Forecast commissions, track accelerators, and monitor progress toward annual targets.',
    icon: 'trending-up',
  },
];

const stats = [
  { value: '5x', label: 'Faster activity capture' },
  { value: '32%', label: 'Increase in booked meetings' },
  { value: '12 hrs', label: 'Reporting time saved each month' },
];

const iconMap = {
  activity: (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  briefcase: (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="7" width="18" height="13" rx="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 12h18" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  'trending-up': (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
      <polyline points="23 7 16.5 13.5 13 10 5 18" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="17 7 23 7 23 13" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-8 py-6">
          <Link to="/" className="flex items-center gap-4 group">
            <img src={logo} alt="BDR Logo" className="w-24 h-24 object-contain transition group-hover:scale-105" />
            <span className="text-2xl font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
              BDR Command Center
            </span>
          </Link>
          <nav className="flex items-center gap-5 text-sm font-medium">
            <Link to="/login" className="text-slate-700 transition hover:text-blue-600">
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-2.5 text-white shadow-lg shadow-blue-500/30 transition hover:shadow-xl hover:scale-105"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-8 pb-24">
        <section className="grid gap-16 py-20 lg:grid-cols-2 lg:items-center">
          <div className="space-y-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
              Built for BDR & SDR Teams
            </span>
            <h1 className="text-5xl font-semibold leading-tight text-slate-900 sm:text-6xl">
              Track activity, coach pipeline, and forecast commissions in one workspace.
            </h1>
            <p className="text-xl text-slate-600 leading-relaxed">
              Give reps a focused cockpit to log touches, follow up on intent signals, and visualize earnings without juggling spreadsheets.
            </p>
            <div className="flex flex-col gap-4 sm:flex-row">
              <Link
                to="/register"
                className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-8 py-4 text-center text-base font-semibold text-white shadow-xl shadow-blue-500/30 transition hover:shadow-2xl hover:scale-105"
              >
                Start Free Trial
              </Link>
              <Link
                to="/login"
                className="rounded-xl border-2 border-slate-300 px-8 py-4 text-center text-base font-semibold text-slate-700 transition hover:border-blue-500 hover:text-blue-600 hover:scale-105"
              >
                View Dashboard
              </Link>
            </div>
            <dl className="flex flex-wrap gap-8 text-left">
              {stats.map((stat) => (
                <div key={stat.label} className="space-y-2">
                  <dt className="text-4xl font-semibold text-blue-600">{stat.value}</dt>
                  <dd className="text-sm text-slate-600">{stat.label}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-3xl border border-blue-100 bg-white p-10 shadow-2xl shadow-blue-500/10">
            <div className="grid gap-5">
              <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 p-6 border border-blue-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">Today at a Glance</p>
                <p className="mt-4 text-base text-slate-700">42 dials, 6 meetings, and 2 opportunities moved to SQO.</p>
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-md border border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">Follow-up Health</p>
                <p className="mt-4 text-base text-slate-700">Three accounts need attention today. Automated reminders are queued.</p>
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-md border border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">Commission Forecast</p>
                <p className="mt-4 text-base text-slate-700">On pace for 128% to annual target.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-6 sm:grid-cols-3">
          {featureCards.map((card) => (
            <div
              key={card.title}
              className="flex h-full flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-8 shadow-lg shadow-slate-900/5 transition hover:shadow-xl hover:-translate-y-1"
            >
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg">
                {iconMap[card.icon]}
              </span>
              <h3 className="text-xl font-semibold text-slate-900">{card.title}</h3>
              <p className="text-base text-slate-600 leading-relaxed">{card.description}</p>
            </div>
          ))}
        </section>

        <section className="mt-20 grid gap-10 lg:grid-cols-2">
          <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-10 shadow-xl">
            <h2 className="text-3xl font-semibold text-slate-900">A workspace reps actually enjoy</h2>
            <ul className="space-y-4 text-base text-slate-600">
              <li className="flex items-start gap-3">
                <span className="text-blue-600 font-semibold">✓</span>
                <span>Real-time goal pacing across daily, weekly, and monthly targets.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-blue-600 font-semibold">✓</span>
                <span>Follow-up reminders guided by account intent and last touch.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-blue-600 font-semibold">✓</span>
                <span>Commission planner with accelerators, quota attainment, and YTD compensation.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-blue-600 font-semibold">✓</span>
                <span>Export-ready data for leadership, revenue operations, and finance teams.</span>
              </li>
            </ul>
          </div>
          <div className="space-y-6 rounded-3xl bg-gradient-to-br from-blue-50 to-indigo-50 p-10 border border-blue-100 shadow-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">Trusted by Revenue Teams</p>
            <blockquote className="text-xl leading-relaxed text-slate-800 font-medium italic">
              "Our reps finally have a single hub to manage outreach, pipeline, and compensation. Adoption jumped from scattered spreadsheets to one workspace in a week."
            </blockquote>
            <p className="text-base font-semibold text-slate-700">Taylor Brooks, Director of Business Development</p>
          </div>
        </section>

        <section className="mt-20 rounded-3xl bg-gradient-to-r from-blue-500 via-indigo-600 to-purple-600 p-12 shadow-2xl">
          <div className="text-center text-white">
            <h2 className="text-4xl font-semibold">Ready to convert more pipeline?</h2>
            <p className="mt-4 text-lg opacity-90">
              Launch your workspace in minutes. Invite your team, import accounts, and keep activity, follow-ups, and earnings in sync.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                to="/register"
                className="rounded-xl bg-white px-8 py-4 text-base font-semibold text-blue-600 shadow-xl transition hover:shadow-2xl hover:scale-105"
              >
                Create Account
              </Link>
              <Link
                to="/login"
                className="rounded-xl border-2 border-white px-8 py-4 text-base font-semibold text-white transition hover:bg-white hover:text-blue-600 hover:scale-105"
              >
                Existing User? Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} BDR Command Center. Built for high-velocity revenue teams.
      </footer>
    </div>
  );
}

export default LandingPage;
