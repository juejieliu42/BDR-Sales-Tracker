import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Analytics from './components/Analytics.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { API_URL } from './config.js';
import logo from './assets/ChatGPT Image Oct 5, 2025, 09_30_49 PM.png';

const STORAGE_KEY = 'bdr-goal-settings';

const metricConfig = [
  { key: 'dials', label: 'Dials' },
  { key: 'emails', label: 'Emails' },
  { key: 'conversations', label: 'Conversations' },
  { key: 'qdcs', label: 'QDCs' },
  { key: 'sqos', label: 'SQOs' }
];

const periods = ['daily', 'weekly', 'monthly'];

const periodLabels = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly'
};

const defaultDailyGoals = {
  dials: 80,
  emails: 40,
  conversations: 20,
  qdcs: 3,
  sqos: 2
};

const scaleGoals = (source, factor) =>
  metricConfig.reduce((acc, { key }) => {
    acc[key] = Number(source[key] ?? 0) * factor;
    return acc;
  }, {});

const buildDefaultGoals = () => ({
  daily: { ...defaultDailyGoals },
  weekly: scaleGoals(defaultDailyGoals, 5),
  monthly: scaleGoals(defaultDailyGoals, 22)
});

const ensureGoalStructure = (candidate) => {
  const defaults = buildDefaultGoals();
  return periods.reduce((acc, period) => {
    acc[period] = metricConfig.reduce((metricAcc, { key }) => {
      const raw = candidate?.[period]?.[key];
      const parsed = Number(raw);
      metricAcc[key] =
        Number.isFinite(parsed) && parsed >= 0 ? parsed : defaults[period][key];
      return metricAcc;
    }, {});
    return acc;
  }, {});
};

const loadStoredGoals = () => {
  try {
    const item = localStorage.getItem(STORAGE_KEY);
    if (!item) return buildDefaultGoals();
    const candidate = JSON.parse(item);
    return ensureGoalStructure(candidate);
  } catch {
    return buildDefaultGoals();
  }
};

const saveGoals = (goals) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
  } catch {
    // ignore
  }
};

function DashboardApp() {
  const navigate = useNavigate();
  const { token, user, signOut } = useAuth();

  const [activeTab, setActiveTab] = useState('Dashboard');
  const [settingsTab, setSettingsTab] = useState('goals');
  const [goalsLocked, setGoalsLocked] = useState(true);

  // Create axios instance with auth header
  const api = useMemo(() => {
    const instance = axios.create({
      baseURL: API_URL,
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    return instance;
  }, [token]);

  // Metrics state
  const [metrics, setMetrics] = useState([]);
  const [metricsSummary, setMetricsSummary] = useState(null);
  const [metricForm, setMetricForm] = useState({
    id: null,
    date: '',
    dials: '',
    emails: '',
    conversations: '',
    qdcs: '',
    sqos: ''
  });

  // Accounts state
  const [accounts, setAccounts] = useState([]);
  const [accountForm, setAccountForm] = useState({
    id: null,
    name: '',
    domain: '',
    erp_system: '',
    contacts: '',
    last_touch: '',
    next_step: '',
    bucket: '',
    notes: '',
    natb_need: '',
    natb_authority: '',
    natb_timeline: '',
    natb_budget: ''
  });

  // Commissions state
  const [commissions, setCommissions] = useState([]);
  const [commissionsSummary, setCommissionsSummary] = useState(null);
  const [commissionForm, setCommissionForm] = useState({
    id: null,
    month: '',
    base_salary: '',
    quota: '',
    per_deal_up_to_quota: '',
    per_deal_above_quota: '',
    annual_target: '',
    deals_closed: ''
  });

  // Goals state
  const [goals, setGoals] = useState(() => loadStoredGoals());

  // Today's date
  const [todayDate, setTodayDate] = useState('');

  // Fetch today's date
  useEffect(() => {
    if (!token) return;
    api.get('/today')
      .then(res => setTodayDate(res.data.today))
      .catch(err => console.error('Failed to fetch today date', err));
  }, [token, api]);

  // Fetch metrics
  useEffect(() => {
    if (!token) return;
    api.get('/metrics', { params: { limit: 60 } })
      .then(res => setMetrics(res.data))
      .catch(err => console.error('Failed to fetch metrics', err));
  }, [token, api]);

  // Fetch metrics summary
  useEffect(() => {
    if (!token) return;
    api.get('/metrics/summary')
      .then(res => setMetricsSummary(res.data))
      .catch(err => console.error('Failed to fetch metrics summary', err));
  }, [token, api]);

  // Fetch accounts
  useEffect(() => {
    if (!token) return;
    api.get('/accounts')
      .then(res => setAccounts(res.data))
      .catch(err => console.error('Failed to fetch accounts', err));
  }, [token, api]);

  // Fetch commissions
  useEffect(() => {
    if (!token) return;
    api.get('/commissions')
      .then(res => setCommissions(res.data))
      .catch(err => console.error('Failed to fetch commissions', err));
  }, [token, api]);

  // Fetch commissions summary
  useEffect(() => {
    if (!token) return;
    api.get('/commissions/summary')
      .then(res => setCommissionsSummary(res.data))
      .catch(err => console.error('Failed to fetch commissions summary', err));
  }, [token, api]);

  // Handle sign out
  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (err) {
      console.error('Failed to sign out', err);
    }
  };

  // Metric form handlers
  const handleMetricSubmit = async (e) => {
    e.preventDefault();
    try {
      if (metricForm.id) {
        await api.put(`/metrics/${metricForm.id}`, {
          date: metricForm.date,
          dials: Number(metricForm.dials),
          emails: Number(metricForm.emails),
          conversations: Number(metricForm.conversations),
          qdcs: Number(metricForm.qdcs),
          sqos: Number(metricForm.sqos)
        });
      } else {
        await api.post('/metrics', {
          date: metricForm.date,
          dials: Number(metricForm.dials),
          emails: Number(metricForm.emails),
          conversations: Number(metricForm.conversations),
          qdcs: Number(metricForm.qdcs),
          sqos: Number(metricForm.sqos)
        });
      }
      // Refresh data
      const [metricsRes, summaryRes] = await Promise.all([
        api.get('/metrics', { params: { limit: 60 } }),
        api.get('/metrics/summary')
      ]);
      setMetrics(metricsRes.data);
      setMetricsSummary(summaryRes.data);
      // Reset form
      setMetricForm({
        id: null,
        date: '',
        dials: '',
        emails: '',
        conversations: '',
        qdcs: '',
        sqos: ''
      });
    } catch (err) {
      console.error('Failed to save metric', err);
      alert('Failed to save metric');
    }
  };

  const handleMetricEdit = (metric) => {
    setMetricForm({
      id: metric.id,
      date: metric.date,
      dials: metric.dials,
      emails: metric.emails,
      conversations: metric.conversations,
      qdcs: metric.qdcs,
      sqos: metric.sqos
    });
    setActiveTab('Dashboard');
    // Scroll to form
    setTimeout(() => {
      document.querySelector('#metric-form')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleMetricDelete = async (id) => {
    if (!confirm('Delete this metric entry?')) return;
    try {
      await api.delete(`/metrics/${id}`);
      const [metricsRes, summaryRes] = await Promise.all([
        api.get('/metrics', { params: { limit: 60 } }),
        api.get('/metrics/summary')
      ]);
      setMetrics(metricsRes.data);
      setMetricsSummary(summaryRes.data);
    } catch (err) {
      console.error('Failed to delete metric', err);
      alert('Failed to delete metric');
    }
  };

  // Account form handlers
  const handleAccountSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: accountForm.name,
        domain: accountForm.domain || null,
        erp_system: accountForm.erp_system || null,
        contacts: accountForm.contacts || null,
        last_touch: accountForm.last_touch || null,
        next_step: accountForm.next_step || null,
        bucket: accountForm.bucket || null,
        notes: accountForm.notes || null,
        natb_need: accountForm.natb_need || null,
        natb_authority: accountForm.natb_authority || null,
        natb_timeline: accountForm.natb_timeline || null,
        natb_budget: accountForm.natb_budget || null
      };
      if (accountForm.id) {
        await api.put(`/accounts/${accountForm.id}`, payload);
      } else {
        await api.post('/accounts', payload);
      }
      const res = await api.get('/accounts');
      setAccounts(res.data);
      setAccountForm({
        id: null,
        name: '',
        domain: '',
        erp_system: '',
        contacts: '',
        last_touch: '',
        next_step: '',
        bucket: '',
        notes: '',
        natb_need: '',
        natb_authority: '',
        natb_timeline: '',
        natb_budget: ''
      });
    } catch (err) {
      console.error('Failed to save account', err);
      alert('Failed to save account');
    }
  };

  const handleAccountEdit = (account) => {
    setAccountForm({
      id: account.id,
      name: account.name,
      domain: account.domain || '',
      erp_system: account.erp_system || '',
      contacts: account.contacts || '',
      last_touch: account.last_touch || '',
      next_step: account.next_step || '',
      bucket: account.bucket || '',
      notes: account.notes || '',
      natb_need: account.natb_need || '',
      natb_authority: account.natb_authority || '',
      natb_timeline: account.natb_timeline || '',
      natb_budget: account.natb_budget || ''
    });
    setActiveTab('Accounts');
  };

  const handleAccountDelete = async (id) => {
    if (!confirm('Delete this account?')) return;
    try {
      await api.delete(`/accounts/${id}`);
      const res = await api.get('/accounts');
      setAccounts(res.data);
    } catch (err) {
      console.error('Failed to delete account', err);
      alert('Failed to delete account');
    }
  };

  // Commission form handlers
  const handleCommissionSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        month: commissionForm.month,
        base_salary: Number(commissionForm.base_salary),
        quota: Number(commissionForm.quota),
        per_deal_up_to_quota: Number(commissionForm.per_deal_up_to_quota),
        per_deal_above_quota: Number(commissionForm.per_deal_above_quota),
        annual_target: Number(commissionForm.annual_target),
        deals_closed: Number(commissionForm.deals_closed)
      };
      if (commissionForm.id) {
        await api.put(`/commissions/${commissionForm.id}`, payload);
      } else {
        await api.post('/commissions', payload);
      }
      const [commissionsRes, summaryRes] = await Promise.all([
        api.get('/commissions'),
        api.get('/commissions/summary')
      ]);
      setCommissions(commissionsRes.data);
      setCommissionsSummary(summaryRes.data);
      setCommissionForm({
        id: null,
        month: '',
        base_salary: '',
        quota: '',
        per_deal_up_to_quota: '',
        per_deal_above_quota: '',
        annual_target: '',
        deals_closed: ''
      });
    } catch (err) {
      console.error('Failed to save commission', err);
      alert('Failed to save commission');
    }
  };

  const handleCommissionEdit = (commission) => {
    setCommissionForm({
      id: commission.id,
      month: commission.month,
      base_salary: commission.base_salary,
      quota: commission.quota,
      per_deal_up_to_quota: commission.per_deal_up_to_quota,
      per_deal_above_quota: commission.per_deal_above_quota,
      annual_target: commission.annual_target,
      deals_closed: commission.deals_closed
    });
    setActiveTab('Settings');
    setSettingsTab('commission');
  };

  const handleCommissionDelete = async (id) => {
    if (!confirm('Delete this commission record?')) return;
    try {
      await api.delete(`/commissions/${id}`);
      const [commissionsRes, summaryRes] = await Promise.all([
        api.get('/commissions'),
        api.get('/commissions/summary')
      ]);
      setCommissions(commissionsRes.data);
      setCommissionsSummary(summaryRes.data);
    } catch (err) {
      console.error('Failed to delete commission', err);
      alert('Failed to delete commission');
    }
  };

  // Goals handlers
  const handleGoalChange = (period, metric, value) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    const updated = {
      ...goals,
      [period]: {
        ...goals[period],
        [metric]: parsed
      }
    };
    setGoals(updated);
    saveGoals(updated);
  };

  // Calculate progress
  const calculateProgress = (actual, goal) => {
    if (!goal || goal === 0) return 0;
    return Math.round((actual / goal) * 100);
  };

  // Calculate days since last touch for accounts
  const getAccountAlerts = () => {
    const today = new Date();
    return accounts.map(account => {
      if (!account.last_touch) return { ...account, daysSinceContact: null, alertLevel: null };

      const lastTouch = new Date(account.last_touch);
      const daysDiff = Math.floor((today - lastTouch) / (1000 * 60 * 60 * 24));

      let alertLevel = null;
      if (daysDiff >= 30) alertLevel = 'critical';
      else if (daysDiff >= 14) alertLevel = 'warning';
      else if (daysDiff >= 7) alertLevel = 'info';

      return { ...account, daysSinceContact: daysDiff, alertLevel };
    }).filter(account => account.alertLevel !== null);
  };

  // Render Dashboard tab
  const renderDashboard = () => {
    const accountAlerts = getAccountAlerts();

    return (
    <div className="space-y-8">
      {/* Account Alerts */}
      {accountAlerts.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-yellow-50 to-amber-50 border-2 border-yellow-300 p-6 shadow-lg">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl">⚠️</span>
              <div>
                <h3 className="text-lg font-bold text-amber-900">Account Alerts</h3>
                <p className="text-sm text-amber-700">
                  {accountAlerts.length} account{accountAlerts.length !== 1 ? 's' : ''} need{accountAlerts.length === 1 ? 's' : ''} attention
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('Accounts')}
              className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg text-sm font-semibold transition-all shadow-md"
            >
              View All Accounts
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {accountAlerts.slice(0, 6).map(account => (
              <div
                key={account.id}
                className={`rounded-xl p-4 border-2 ${
                  account.alertLevel === 'critical'
                    ? 'bg-red-50 border-red-300'
                    : account.alertLevel === 'warning'
                    ? 'bg-orange-50 border-orange-300'
                    : 'bg-yellow-50 border-yellow-300'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-bold text-slate-900 text-sm">{account.name}</h4>
                  <span
                    className={`text-xs font-bold px-2 py-1 rounded-full ${
                      account.alertLevel === 'critical'
                        ? 'bg-red-600 text-white'
                        : account.alertLevel === 'warning'
                        ? 'bg-orange-600 text-white'
                        : 'bg-yellow-600 text-white'
                    }`}
                  >
                    {account.daysSinceContact}d
                  </span>
                </div>
                <p className="text-xs text-slate-600 mb-1">
                  Last contact: {new Date(account.last_touch).toLocaleDateString()}
                </p>
                <p className="text-xs font-semibold text-slate-700">
                  {account.alertLevel === 'critical'
                    ? '🔴 Critical: 30+ days'
                    : account.alertLevel === 'warning'
                    ? '🟠 Warning: 14+ days'
                    : '🟡 Follow-up: 7+ days'}
                </p>
              </div>
            ))}
          </div>
          {accountAlerts.length > 6 && (
            <p className="text-sm text-yellow-700 mt-3 text-center">
              + {accountAlerts.length - 6} more account{accountAlerts.length - 6 !== 1 ? 's' : ''} need attention
            </p>
          )}
        </div>
      )}

      {/* Key Metrics Row */}
      {!metricsSummary ? (
        <div className="grid gap-6 md:grid-cols-3 animate-pulse">
          {['daily', 'weekly', 'monthly'].map(period => (
            <div key={period} className="rounded-2xl bg-white/90 backdrop-blur p-6 shadow-lg border border-blue-100">
              <div className="flex items-center justify-between mb-4">
                <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                <div className="h-6 w-12 bg-slate-200 rounded-full"></div>
              </div>
              <div className="mb-6">
                <div className="h-10 bg-slate-200 rounded w-20 mb-2"></div>
                <div className="h-3 bg-slate-200 rounded w-32 mb-1"></div>
                <div className="h-3 bg-slate-200 rounded w-40"></div>
              </div>
              <div className="space-y-3 pt-4 border-t border-slate-100">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="h-3 bg-slate-200 rounded w-24"></div>
                    <div className="h-3 bg-slate-200 rounded w-16"></div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {['daily', 'weekly', 'monthly'].map(period => {
            const summary = metricsSummary[period];
            const goal = goals[period];

            // Calculate total metrics for the period
            const totalCalls = summary.dials + summary.emails;
            const totalProgress = calculateProgress(
              summary.qdcs + summary.sqos,
              goal.qdcs + goal.sqos
            );
            const isOnTrack = totalProgress >= 80;

            return (
              <div key={period} className="rounded-2xl bg-white/90 backdrop-blur p-6 shadow-lg hover:shadow-xl transition-shadow border border-blue-100">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wide">
                    {periodLabels[period]} Performance
                  </h3>
                  <span className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${
                    isOnTrack
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}>
                    {isOnTrack ? '↑' : '↓'} {totalProgress}%
                  </span>
                </div>

                {/* Main Metric */}
                <div className="mb-6">
                  <div className="text-4xl font-bold text-slate-900 mb-1">{totalCalls}</div>
                  <div className="text-sm text-slate-500">Total Outreach</div>
                  <div className="text-xs text-slate-400 mt-1">
                    {summary.dials} calls · {summary.emails} emails
                  </div>
                </div>

                {/* Sub-metrics */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  {metricConfig.slice(2).map(({ key, label }) => {
                    const progress = calculateProgress(summary[key], goal[key]);
                    return (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-xs text-slate-600">{label}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{summary[key]}</span>
                          <span className="text-xs text-slate-400">/ {goal[key]}</span>
                          <span className={`text-xs font-semibold ${
                            progress >= 100 ? 'text-green-600' : progress >= 80 ? 'text-amber-600' : 'text-red-500'
                          }`}>
                            {progress >= 100 ? '✓' : `${progress}%`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Metric Entry Form */}
      <div id="metric-form" className="rounded-2xl bg-white/90 backdrop-blur p-8 shadow-lg border border-blue-100">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              {metricForm.id ? 'Edit Metric Entry' : 'Add Metric Entry'}
            </h3>
            <p className="text-sm text-slate-500 mt-1">Track your daily sales activities</p>
          </div>
          {metricForm.id && (
            <button
              type="button"
              onClick={() => setMetricForm({
                id: null,
                date: '',
                dials: '',
                emails: '',
                conversations: '',
                qdcs: '',
                sqos: ''
              })}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <form onSubmit={handleMetricSubmit} className="space-y-6">
          <div className="grid gap-5 md:grid-cols-3 lg:grid-cols-4">
            <div className="md:col-span-3 lg:col-span-1">
              <label className="mb-2 block text-sm font-semibold text-slate-700">Date</label>
              <input
                type="date"
                required
                value={metricForm.date}
                onChange={(e) => setMetricForm({ ...metricForm, date: e.target.value })}
                className="w-full rounded-xl border-2 border-blue-100 px-4 py-3 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all bg-white"
              />
            </div>
            {metricConfig.map(({ key, label }) => (
              <div key={key}>
                <label className="mb-2 block text-sm font-semibold text-slate-700">{label}</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={metricForm[key]}
                  onChange={(e) => setMetricForm({ ...metricForm, [key]: e.target.value })}
                  className="w-full rounded-xl border-2 border-blue-100 px-4 py-3 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all bg-white"
                  placeholder="0"
                />
              </div>
            ))}
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-blue-600 to-sky-600 px-6 py-3 text-sm font-semibold text-white hover:from-blue-700 hover:to-sky-700 transition-all shadow-md hover:shadow-lg"
            >
              {metricForm.id ? '✓ Update Entry' : '+ Add Entry'}
            </button>
            {metricForm.id && (
              <button
                type="button"
                onClick={() => setMetricForm({
                  id: null,
                  date: '',
                  dials: '',
                  emails: '',
                  conversations: '',
                  qdcs: '',
                  sqos: ''
                })}
                className="rounded-xl border-2 border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Recent Entries */}
      <div className="rounded-2xl bg-white/90 backdrop-blur p-8 shadow-lg border border-blue-100">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Recent Activity</h3>
            <p className="text-sm text-slate-500 mt-1">Your latest metric entries</p>
          </div>
          <span className="text-sm font-medium text-blue-600">{metrics.length} total entries</span>
        </div>
        <div className="overflow-x-auto -mx-2 max-h-[400px] overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b-2 border-blue-100 sticky top-0 bg-white/90 backdrop-blur">
              <tr>
                <th className="pb-3 px-2 font-semibold text-slate-600 uppercase text-xs tracking-wider">Date</th>
                {metricConfig.map(({ key, label }) => (
                  <th key={key} className="pb-3 px-2 font-semibold text-slate-600 uppercase text-xs tracking-wider">{label}</th>
                ))}
                <th className="pb-3 px-2 font-semibold text-slate-600 uppercase text-xs tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metrics.map(metric => (
                <tr key={metric.id} className="hover:bg-blue-50/50 transition-colors">
                  <td className="py-4 px-2 font-medium text-slate-900">{metric.date}</td>
                  {metricConfig.map(({ key }) => (
                    <td key={key} className="py-4 px-2 text-slate-700 font-medium">{metric[key]}</td>
                  ))}
                  <td className="py-4 px-2 text-right">
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => handleMetricEdit(metric)}
                        className="text-blue-600 hover:text-blue-700 font-medium px-3 py-1 rounded-lg hover:bg-blue-50 transition-all"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => handleMetricDelete(metric.id)}
                        className="text-red-600 hover:text-red-700 font-medium px-3 py-1 rounded-lg hover:bg-red-50 transition-all"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {metrics.length === 0 && (
            <div className="py-12 text-center">
              <div className="text-4xl mb-3">📊</div>
              <div className="text-slate-900 font-medium mb-1">No entries yet</div>
              <div className="text-sm text-slate-500">Add your first metric entry above to get started</div>
            </div>
          )}
        </div>
      </div>
    </div>
    );
  };

  // Render Accounts tab
  const renderAccounts = () => (
    <div className="space-y-6">
      {/* Account Form */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-slate-900">
          {accountForm.id ? 'Edit Account' : 'Add Account'}
        </h3>
        <form onSubmit={handleAccountSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Name *</label>
              <input
                type="text"
                required
                value={accountForm.name}
                onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Domain</label>
              <input
                type="text"
                value={accountForm.domain}
                onChange={(e) => setAccountForm({ ...accountForm, domain: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">ERP System</label>
              <input
                type="text"
                value={accountForm.erp_system}
                onChange={(e) => setAccountForm({ ...accountForm, erp_system: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Contacts</label>
              <input
                type="text"
                value={accountForm.contacts}
                onChange={(e) => setAccountForm({ ...accountForm, contacts: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Last Touch</label>
              <input
                type="date"
                value={accountForm.last_touch}
                onChange={(e) => setAccountForm({ ...accountForm, last_touch: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Bucket</label>
              <input
                type="text"
                value={accountForm.bucket}
                onChange={(e) => setAccountForm({ ...accountForm, bucket: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">NATB - Need</label>
              <input
                type="text"
                value={accountForm.natb_need}
                onChange={(e) => setAccountForm({ ...accountForm, natb_need: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">NATB - Authority</label>
              <input
                type="text"
                value={accountForm.natb_authority}
                onChange={(e) => setAccountForm({ ...accountForm, natb_authority: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">NATB - Timeline</label>
              <input
                type="text"
                value={accountForm.natb_timeline}
                onChange={(e) => setAccountForm({ ...accountForm, natb_timeline: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">NATB - Budget</label>
              <input
                type="text"
                value={accountForm.natb_budget}
                onChange={(e) => setAccountForm({ ...accountForm, natb_budget: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Next Step</label>
            <textarea
              value={accountForm.next_step}
              onChange={(e) => setAccountForm({ ...accountForm, next_step: e.target.value })}
              rows="2"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Notes</label>
            <textarea
              value={accountForm.notes}
              onChange={(e) => setAccountForm({ ...accountForm, notes: e.target.value })}
              rows="3"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {accountForm.id ? 'Update' : 'Add'} Account
            </button>
            {accountForm.id && (
              <button
                type="button"
                onClick={() => setAccountForm({
                  id: null,
                  name: '',
                  domain: '',
                  erp_system: '',
                  contacts: '',
                  last_touch: '',
                  next_step: '',
                  bucket: '',
                  notes: '',
                  natb_need: '',
                  natb_authority: '',
                  natb_timeline: '',
                  natb_budget: ''
                })}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Accounts List */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-slate-900">Accounts</h3>
        <div className="space-y-3">
          {accounts.map(account => (
            <div key={account.id} className="rounded-lg border border-slate-200 p-4 hover:border-slate-300">
              <div className="mb-2 flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-slate-900">{account.name}</h4>
                  {account.domain && (
                    <p className="text-sm text-slate-600">{account.domain}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAccountEdit(account)}
                    className="text-sm text-blue-600 hover:text-blue-700"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleAccountDelete(account.id)}
                    className="text-sm text-red-600 hover:text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
              {(account.erp_system || account.contacts || account.bucket) && (
                <div className="mb-2 flex flex-wrap gap-2 text-xs">
                  {account.erp_system && (
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700">
                      ERP: {account.erp_system}
                    </span>
                  )}
                  {account.contacts && (
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700">
                      {account.contacts}
                    </span>
                  )}
                  {account.bucket && (
                    <span className="rounded-full bg-blue-100 px-2 py-1 text-blue-700">
                      {account.bucket}
                    </span>
                  )}
                </div>
              )}
              {account.next_step && (
                <p className="text-sm text-slate-600">
                  <span className="font-medium">Next:</span> {account.next_step}
                </p>
              )}
            </div>
          ))}
          {accounts.length === 0 && (
            <div className="py-8 text-center text-sm text-slate-500">
              No accounts yet. Add your first account above.
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // Render Settings tab
  const renderSettings = () => (
    <div className="space-y-6">
      {/* Settings Sub-tabs */}
      <div className="flex gap-2 bg-white/60 backdrop-blur p-1.5 rounded-xl border border-blue-100 shadow-sm w-fit">
        {['goals', 'commission'].map(tab => (
          <button
            key={tab}
            onClick={() => setSettingsTab(tab)}
            className={`px-6 py-2.5 text-sm font-semibold rounded-lg transition-all ${
              settingsTab === tab
                ? 'bg-gradient-to-r from-blue-600 to-sky-600 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            {tab === 'goals' ? '🎯 Goals' : '💰 Commission Planner'}
          </button>
        ))}
      </div>

      {/* Goals Tab */}
      {settingsTab === 'goals' && (
        <div className="rounded-2xl bg-white/90 backdrop-blur p-8 shadow-lg border border-blue-100">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Set Your Goals</h3>
              <p className="text-sm text-slate-500 mt-1">
                {goalsLocked ? 'Goals are locked. Click Edit to make changes.' : 'You can now edit your goals'}
              </p>
            </div>
            <button
              onClick={() => setGoalsLocked(!goalsLocked)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm transition-all shadow-md hover:shadow-lg ${
                goalsLocked
                  ? 'bg-gradient-to-r from-blue-600 to-sky-600 text-white hover:from-blue-700 hover:to-sky-700'
                  : 'bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:from-green-700 hover:to-emerald-700'
              }`}
            >
              {goalsLocked ? (
                <>
                  <span>🔒</span> Edit Goals
                </>
              ) : (
                <>
                  <span>✓</span> Lock Goals
                </>
              )}
            </button>
          </div>
          <div className="space-y-8">
            {periods.map(period => (
              <div key={period}>
                <h4 className="mb-4 text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                  {periodLabels[period]} Goals
                  {goalsLocked && <span className="text-xs text-slate-400">(Locked)</span>}
                </h4>
                <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
                  {metricConfig.map(({ key, label }) => (
                    <div key={key}>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        {label}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={goals[period][key]}
                        onChange={(e) => {
                          const val = e.target.value;
                          // Allow empty string or valid numbers
                          if (val === '' || /^\d+$/.test(val)) {
                            handleGoalChange(period, key, val);
                          }
                        }}
                        onBlur={(e) => {
                          // If empty on blur, set to 0
                          if (e.target.value === '') {
                            handleGoalChange(period, key, '0');
                          }
                        }}
                        disabled={goalsLocked}
                        placeholder="0"
                        className={`w-full rounded-xl border-2 px-4 py-3 text-sm transition-all ${
                          goalsLocked
                            ? 'bg-slate-50 border-slate-200 text-slate-500 cursor-not-allowed'
                            : 'bg-white border-blue-100 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100'
                        }`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Commission Tab */}
      {settingsTab === 'commission' && (
        <>
          {/* Commission Summary */}
          {commissionsSummary && (
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-base font-semibold text-slate-900">Commission Summary</h3>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-sm text-slate-600">Base Salary</p>
                  <p className="text-xl font-semibold text-slate-900">
                    ${commissionsSummary.base_salary.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">YTD Commission</p>
                  <p className="text-xl font-semibold text-green-600">
                    ${commissionsSummary.ytd_commission.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Total Comp</p>
                  <p className="text-xl font-semibold text-slate-900">
                    ${commissionsSummary.total_comp.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Progress to Target</p>
                  <p className="text-xl font-semibold text-blue-600">
                    {Math.round(commissionsSummary.progress_to_target * 100)}%
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Commission Form */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-base font-semibold text-slate-900">
              {commissionForm.id ? 'Edit Commission Record' : 'Add Commission Record'}
            </h3>
            <form onSubmit={handleCommissionSubmit} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Month (YYYY-MM) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="2025-01"
                    value={commissionForm.month}
                    onChange={(e) => setCommissionForm({ ...commissionForm, month: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Base Salary *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={commissionForm.base_salary}
                    onChange={(e) => setCommissionForm({ ...commissionForm, base_salary: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Quota *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={commissionForm.quota}
                    onChange={(e) => setCommissionForm({ ...commissionForm, quota: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Per Deal (Up to Quota) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={commissionForm.per_deal_up_to_quota}
                    onChange={(e) => setCommissionForm({ ...commissionForm, per_deal_up_to_quota: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Per Deal (Above Quota) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={commissionForm.per_deal_above_quota}
                    onChange={(e) => setCommissionForm({ ...commissionForm, per_deal_above_quota: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Annual Target *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={commissionForm.annual_target}
                    onChange={(e) => setCommissionForm({ ...commissionForm, annual_target: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Deals Closed *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={commissionForm.deals_closed}
                    onChange={(e) => setCommissionForm({ ...commissionForm, deals_closed: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  {commissionForm.id ? 'Update' : 'Add'} Record
                </button>
                {commissionForm.id && (
                  <button
                    type="button"
                    onClick={() => setCommissionForm({
                      id: null,
                      month: '',
                      base_salary: '',
                      quota: '',
                      per_deal_up_to_quota: '',
                      per_deal_above_quota: '',
                      annual_target: '',
                      deals_closed: ''
                    })}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Commission Records */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-base font-semibold text-slate-900">Commission Records</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-700">
                  <tr>
                    <th className="pb-3 font-medium">Month</th>
                    <th className="pb-3 font-medium">Deals Closed</th>
                    <th className="pb-3 font-medium">Commission</th>
                    <th className="pb-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {commissions.map(commission => (
                    <tr key={commission.id} className="hover:bg-slate-50">
                      <td className="py-3 text-slate-900">{commission.month}</td>
                      <td className="py-3 text-slate-700">{commission.deals_closed}</td>
                      <td className="py-3 text-green-600 font-semibold">
                        ${commission.monthly_commission.toLocaleString()}
                      </td>
                      <td className="py-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleCommissionEdit(commission)}
                            className="text-blue-600 hover:text-blue-700"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleCommissionDelete(commission.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {commissions.length === 0 && (
                <div className="py-8 text-center text-sm text-slate-500">
                  No commission records yet. Add your first record above.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-100 via-sky-50 to-slate-100">
      {/* Sidebar */}
      <aside className="w-72 bg-white/80 backdrop-blur-sm border-r border-blue-200/50 flex flex-col shadow-lg fixed left-0 top-0 h-screen overflow-y-auto">
        <div className="p-6 border-b border-blue-200/50">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-xl bg-white border-2 border-blue-200 flex items-center justify-center shadow-md p-2">
              <img src={logo} alt="Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">BDR Tracker</h1>
              <p className="text-sm text-slate-500">Sales Performance</p>
            </div>
          </div>
        </div>

        {/* Favorites Section */}
        <div className="px-4 mb-6 mt-6">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 px-3">Favorites</div>
          <nav className="space-y-1">
            <button
              onClick={() => {
                setActiveTab('Dashboard');
                // Scroll to top of dashboard to see metrics
                setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);
              }}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium text-slate-700 hover:bg-blue-50 w-full text-left transition-all"
            >
              <span>📊</span> Quick Stats
            </button>
            <button
              onClick={() => {
                setActiveTab('Dashboard');
                // Scroll to the metric entry form
                setTimeout(() => {
                  const form = document.getElementById('metric-form');
                  form?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
              }}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium text-slate-700 hover:bg-blue-50 w-full text-left transition-all"
            >
              <span>➕</span> Add Entry
            </button>
          </nav>
        </div>

        {/* Main Menu */}
        <div className="px-4 mb-6 flex-1">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 px-3">Main Menu</div>
          <nav className="space-y-1">
            {['Dashboard', 'Analytics', 'Accounts', 'Settings'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium w-full text-left transition-all ${
                  activeTab === tab
                    ? 'bg-gradient-to-r from-blue-100 to-sky-100 text-blue-900 shadow-sm'
                    : 'text-slate-700 hover:bg-blue-50'
                }`}
              >
                <span>
                  {tab === 'Dashboard' && '🏠'}
                  {tab === 'Analytics' && '📈'}
                  {tab === 'Accounts' && '👥'}
                  {tab === 'Settings' && '⚙️'}
                </span>
                {tab}
              </button>
            ))}
          </nav>
        </div>

        {/* User Info at bottom */}
        <div className="mt-auto p-4 border-t border-blue-200/50 bg-white/40">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-500 to-sky-500 flex items-center justify-center text-white text-sm font-bold shadow-md">
              {user?.user_metadata?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-slate-900 truncate">
                {user?.user_metadata?.full_name || user?.email || 'User'}
              </div>
              <button
                onClick={handleSignOut}
                className="text-xs text-slate-500 hover:text-blue-700 transition-colors font-medium"
              >
                Sign out →
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto ml-72">
        <div className="p-8 max-w-7xl">
          {/* Breadcrumb Header */}
          <div className="mb-8">
            <div className="flex items-center gap-2 text-sm text-slate-600 mb-2">
              <span>Home</span>
              <span>/</span>
              <span className="text-slate-900 font-medium">{activeTab}</span>
            </div>
            <h2 className="text-3xl font-bold text-slate-800 drop-shadow-sm">
              {activeTab === 'Dashboard' ? 'Your Sales Performance' : activeTab}
            </h2>
          </div>

          {/* Content */}
          <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 shadow-xl">
            {activeTab === 'Dashboard' && renderDashboard()}
            {activeTab === 'Analytics' && <Analytics apiUrl={API_URL} ready={Boolean(token)} token={token} />}
            {activeTab === 'Accounts' && renderAccounts()}
            {activeTab === 'Settings' && renderSettings()}
          </div>
        </div>
      </main>
    </div>
  );
}

export default DashboardApp;
