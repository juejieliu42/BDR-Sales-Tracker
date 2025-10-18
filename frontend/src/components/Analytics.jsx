import { useEffect, useMemo, useState, memo } from 'react';
import axios from 'axios';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  Cell
} from 'recharts';

import MetricCard from './MetricCard';

const timeframeOptions = ['mtd', 7, 30, 90];
const timeframeLabels = {
  'mtd': 'Month to Date',
  7: 'Last 7 Days',
  30: 'Last 30 Days',
  90: 'Last 90 Days'
};

const metricColors = {
  dials: '#2563eb',
  conversations: '#0ea5e9',
  qdcs: '#f97316',
  sqos: '#8b5cf6'
};

const funnelColors = ['#2563eb', '#0ea5e9', '#f97316', '#8b5cf6'];
const arrowSymbol = '\u2192';

const formatDateLabel = (iso) => {
  if (!iso) return '';
  const [year, month, day] = iso.split('-').map(Number);
  const dt = new Date(year, month - 1, day);
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const toIsoDate = (jsDate) => jsDate.toISOString().split('T')[0];

const getDateRange = (timeframe) => {
  const endDate = new Date();
  let startDate;

  if (timeframe === 'mtd') {
    // Start from the first day of the current month
    startDate = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
  } else {
    // Use the number of days specified
    startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - (timeframe - 1));
  }

  return { startDate, endDate };
};

const buildTrendDescriptor = (current, previous, contextLabel, { precision = 0, suffix = '' } = {}) => {
  const diff = current - previous;
  const absolute = Math.abs(diff);
  const threshold = precision > 0 ? Math.pow(10, -precision) / 2 : 0.5;
  if (absolute < threshold) {
    return { direction: 'flat', text: `No change ${contextLabel}` };
  }
  const direction = diff > 0 ? 'up' : 'down';
  const formattedDiff = `${diff > 0 ? '+' : '-'}${absolute.toFixed(precision)}${suffix}`;
  return { direction, text: `${formattedDiff} ${contextLabel}` };
};

function Analytics({ apiUrl, ready = true, token }) {
  const [timeframe, setTimeframe] = useState('mtd');
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState(null);
  const [funnel, setFunnel] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!ready || !token) {
      setSummary(null);
      setTrend(null);
      setFunnel(null);
      return;
    }
    let cancelled = false;
    const fetchAnalytics = async () => {
      setLoading(true);
      setError(null);

      const { startDate, endDate } = getDateRange(timeframe);
      const windowDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

      const config = {
        headers: { Authorization: `Bearer ${token}` }
      };

      try {
        const [summaryResponse, trendResponse, funnelResponse] = await Promise.all([
          axios.get(`${apiUrl}/api/analytics/summary`, {
            ...config,
            params: {
              start: toIsoDate(startDate),
              end: toIsoDate(endDate)
            }
          }),
          axios.get(`${apiUrl}/api/analytics/trend`, {
            ...config,
            params: { window: windowDays }
          }),
          axios.get(`${apiUrl}/api/analytics/funnel`, {
            ...config,
            params: { window: windowDays }
          })
        ]);

        if (!cancelled) {
          setSummary(summaryResponse.data);
          setTrend(trendResponse.data);
          setFunnel(funnelResponse.data);
        }
      } catch (fetchError) {
        if (!cancelled) {
          console.error('Failed to load analytics', fetchError);
          setError('Unable to load analytics. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchAnalytics();
    return () => {
      cancelled = true;
    };
  }, [apiUrl, timeframe, ready, token]);

  const hasData = useMemo(() => {
    if (!summary) return false;
    // Always show graphs if we have summary data, even if all values are zero
    // The user should see empty graphs rather than "no data" message
    return true;
  }, [summary]);

  const comparisonLabel = summary
    ? `vs prior ${summary.range.days}-day period`
    : 'vs prior period';

  const kpiCards = useMemo(() => {
    if (!summary) return [];
    const cards = [];
    const previous = summary.previous;

    const dialsTrend = buildTrendDescriptor(
      summary.totals.dials,
      previous.totals.dials,
      comparisonLabel
    );
    cards.push({
      key: 'dials',
      title: 'Total Dials',
      value: summary.totals.dials,
      caption: `Avg per day: ${summary.averages.dials.toFixed(1)}`,
      trendDirection: dialsTrend.direction,
      trendText: dialsTrend.text
    });

    const conversationTrend = buildTrendDescriptor(
      summary.totals.conversations,
      previous.totals.conversations,
      comparisonLabel
    );
    cards.push({
      key: 'conversations',
      title: 'Total Conversations',
      value: summary.totals.conversations,
      caption: `Dial ${arrowSymbol} Conversation: ${summary.conversions.dial_to_conversation.toFixed(1)}%`,
      trendDirection: conversationTrend.direction,
      trendText: conversationTrend.text
    });

    const qdcTrend = buildTrendDescriptor(
      summary.totals.qdcs,
      previous.totals.qdcs,
      comparisonLabel
    );
    cards.push({
      key: 'qdcs',
      title: 'Qualified Discovery Calls',
      value: summary.totals.qdcs,
      caption: `Conversation ${arrowSymbol} QDC: ${summary.conversions.conversation_to_qdc.toFixed(1)}%`,
      trendDirection: qdcTrend.direction,
      trendText: qdcTrend.text
    });

    const sqoTrend = buildTrendDescriptor(
      summary.totals.sqos,
      previous.totals.sqos,
      comparisonLabel
    );
    cards.push({
      key: 'sqos',
      title: 'Sales Qualified Opportunities',
      value: summary.totals.sqos,
      caption: `QDC ${arrowSymbol} SQO: ${summary.conversions.qdc_to_sqo.toFixed(1)}%`,
      trendDirection: sqoTrend.direction,
      trendText: sqoTrend.text
    });

    return cards;
  }, [summary, comparisonLabel]);

  const trendData = useMemo(() => {
    if (!trend || !trend.points) return [];
    return trend.points.map((point) => ({
      ...point,
      label: formatDateLabel(point.date)
    }));
  }, [trend]);

  const funnelData = funnel?.stages?.map((stage, index) => ({
    ...stage,
    fill: funnelColors[index] ?? funnelColors[funnelColors.length - 1]
  })) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Sales Analytics</h2>
          <p className="text-sm text-slate-500">
            Visualize activity volume and conversion health across your prospecting funnel.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium uppercase text-slate-400">Range</span>
          <div className="flex gap-2">
            {timeframeOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setTimeframe(option)}
                className={`rounded-full border px-3 py-1 text-sm font-medium ${
                  timeframe === option
                    ? 'border-primary bg-primary text-white'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {timeframeLabels[option] || `${option}d`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-100 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-6 animate-pulse">
          {/* KPI Cards Skeleton */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-xl bg-white p-6 shadow-sm">
                <div className="h-4 bg-slate-200 rounded w-2/3 mb-4"></div>
                <div className="h-8 bg-slate-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-slate-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
          {/* Chart Skeletons */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="h-4 bg-slate-200 rounded w-1/4 mb-4"></div>
            <div className="h-72 bg-slate-100 rounded"></div>
          </div>
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="h-4 bg-slate-200 rounded w-1/4 mb-4"></div>
            <div className="h-64 bg-slate-100 rounded"></div>
          </div>
        </div>
      ) : null}

      {!loading && summary ? (
        <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {kpiCards.map((card) => (
              <MetricCard key={card.key} {...card} />
            ))}
          </section>

          {hasData ? (
            <>
              <section className="rounded-xl bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">Activity Trend</h3>
                    <p className="text-xs text-slate-500">
                      Daily counts for the past {summary.range.days} days.
                    </p>
                  </div>
                </div>
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer>
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                      <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ fontSize: 12 }}
                        formatter={(value, name) => [Number(value).toLocaleString(), name.toUpperCase()]}
                      />
                      <Legend verticalAlign="top" height={32} iconType="circle" formatter={(value) => value.toUpperCase()} />
                      <Line type="monotone" dataKey="dials" stroke={metricColors.dials} strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="conversations" stroke={metricColors.conversations} strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="qdcs" stroke={metricColors.qdcs} strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="sqos" stroke={metricColors.sqos} strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="rounded-xl bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">Pipeline Conversion Funnel</h3>
                    <p className="text-xs text-slate-500">
                      Drop-off from initial dials through closed SQOs for the selected window.
                    </p>
                  </div>
                </div>
                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                  <div className="h-64 w-full">
                    <ResponsiveContainer>
                      <BarChart data={funnelData} layout="vertical" margin={{ left: 32, right: 32 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" stroke="#94a3b8" allowDecimals={false} />
                        <YAxis type="category" dataKey="label" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(value) => Number(value).toLocaleString()} />
                        <Bar dataKey="value" radius={[4, 4, 4, 4]}>
                          {funnelData.map((entry, index) => (
                            <Cell key={entry.key} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-3 text-sm text-slate-600">
                    <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <span>Dials per Conversation</span>
                      <span className="font-semibold text-slate-900">
                        {summary.totals.conversations > 0
                          ? (summary.totals.dials / summary.totals.conversations).toFixed(1)
                          : '0'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <span>Conversations per QDC</span>
                      <span className="font-semibold text-slate-900">
                        {summary.totals.qdcs > 0
                          ? (summary.totals.conversations / summary.totals.qdcs).toFixed(1)
                          : '0'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <span>QDCs per SQO</span>
                      <span className="font-semibold text-slate-900">
                        {summary.totals.sqos > 0
                          ? (summary.totals.qdcs / summary.totals.sqos).toFixed(1)
                          : '0'}
                      </span>
                    </div>
                  <ul className="space-y-2 text-xs text-slate-500">
                      <li>
                        Dials: {summary.totals.dials.toLocaleString()} | Conversations: {summary.totals.conversations.toLocaleString()}
                      </li>
                      <li>
                        QDCs: {summary.totals.qdcs.toLocaleString()} | SQOs: {summary.totals.sqos.toLocaleString()}
                      </li>
                    </ul>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No activity logged in this range yet. Try a wider window or add new metrics.
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

export default memo(Analytics);










