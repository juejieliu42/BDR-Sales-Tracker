const trendStyles = {
  up: 'text-emerald-600',
  down: 'text-red-500',
  flat: 'text-slate-400'
};

const trendIndicators = {
  up: 'bg-emerald-500',
  down: 'bg-red-500',
  flat: 'bg-slate-400'
};

const srLabels = {
  up: 'Trending up',
  down: 'Trending down',
  flat: 'Flat trend'
};

function MetricCard({ title, value, caption, trendDirection = 'flat', trendText }) {
  const trendClass = trendStyles[trendDirection] ?? trendStyles.flat;
  const indicatorClass = trendIndicators[trendDirection] ?? trendIndicators.flat;
  const srLabel = srLabels[trendDirection] ?? srLabels.flat;
  const displayValue = typeof value === 'number' ? value.toLocaleString() : value;

  return (
    <div className="glass-card relative flex h-full flex-col justify-between overflow-hidden">
      <span className="pointer-events-none absolute -right-8 -top-14 h-24 w-24 rounded-full bg-gradient-to-br from-primary/15 via-sky-200/30 to-amber-200/40 blur-3xl" />
      <div className="space-y-3">
        <div className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">{title}</div>
        <div className="text-3xl font-semibold text-slate-900">{displayValue}</div>
      </div>
      <div className="mt-4 space-y-1 text-xs">
        {trendText ? (
          <div className={`flex items-center gap-2 font-medium ${trendClass}`}>
            <span className={`inline-flex h-2.5 w-2.5 flex-shrink-0 rounded-full ${indicatorClass}`} aria-hidden />
            <span className="sr-only">{srLabel}</span>
            <span>{trendText}</span>
          </div>
        ) : null}
        {caption ? <div className="text-slate-500">{caption}</div> : null}
      </div>
    </div>
  );
}

export default MetricCard;
