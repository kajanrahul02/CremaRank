import React, {useMemo, useState} from 'react';
import {ArrowLeft, Check} from 'lucide-react';
import type {
  AnalyticsSummary,
  AuthUser,
  CoffeeItem,
  RoastCategory,
  SortOption,
} from '../types/coffee.ts';

interface LeaderboardAnalyticsViewProps {
  analytics: AnalyticsSummary | null;
  items: CoffeeItem[];
  loading: boolean;
  user: AuthUser | null;
  votingId: number | null;
  sortBy: SortOption;
  roastFilter: RoastCategory | 'All';
  onChangeSort: (sort: SortOption) => void;
  onChangeRoastFilter: (roast: RoastCategory | 'All') => void;
  onVote: (coffeeId: number) => void;
  onBackHome: () => void;
}

export const LeaderboardAnalyticsView: React.FC<LeaderboardAnalyticsViewProps> = ({
  analytics,
  items,
  loading,
  votingId,
  sortBy,
  roastFilter,
  onChangeSort,
  onChangeRoastFilter,
  onVote,
  onBackHome,
}) => {
  const [hoveredBarId, setHoveredBarId] = useState<number | null>(null);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);

  const maxVotes = useMemo(() => {
    if (items.length === 0) {
      return 1;
    }
    return Math.max(...items.map((i) => i.votes), 1);
  }, [items]);

  const activityChart = useMemo(() => {
    const series = analytics?.activitySeries ?? [];
    if (series.length === 0) {
      return {path: '', areaPath: '', points: [] as Array<{x: number; y: number; label: string; votes: number; cumulative: number}>};
    }
    const width = 520;
    const height = 190;
    const padX = 28;
    const padY = 22;
    const maxDaily = Math.max(...series.map((s) => s.votes), 10);

    const points = series.map((pt, idx) => {
      const x = padX + (idx / Math.max(1, series.length - 1)) * (width - padX * 2);
      const y = height - padY - (pt.votes / maxDaily) * (height - padY * 2);
      return {x, y, ...pt};
    });

    const lineCommands = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaCommands = `${lineCommands} L ${points[points.length - 1].x.toFixed(1)} ${height - padY} L ${points[0].x.toFixed(1)} ${height - padY} Z`;

    return {path: lineCommands, areaPath: areaCommands, points};
  }, [analytics]);

  const hoveredDay =
    hoveredDayIdx !== null ? activityChart.points[hoveredDayIdx] ?? null : null;

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      {/* Header & Back Navigation */}
      <div className="flex flex-col gap-6 border-b border-stone-800/80 pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 transition-colors hover:text-stone-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Overview</span>
          </button>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-stone-100 md:text-4xl">
            Leaderboard &amp; Voting Analytics
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-stone-400">
            Real-time rankings, roast category distribution, and cumulative voting activity backed by persistent server records.
          </p>
        </div>

        {/* Interactive Sorting & Roast Filter Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Sort coffees by"
            className="inline-flex items-center gap-1 rounded-lg border border-stone-800 bg-[#141210] p-1"
          >
            {(
              [
                {value: 'votes_desc', label: 'Most Votes'},
                {value: 'votes_asc', label: 'Fewest Votes'},
                {value: 'name_asc', label: 'Name A–Z'},
              ] as Array<{value: SortOption; label: string}>
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeSort(opt.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  sortBy === opt.value
                    ? 'bg-amber-500 text-stone-950 font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter by roast profile"
            className="inline-flex items-center gap-1 rounded-lg border border-stone-800 bg-[#141210] p-1"
          >
            {(['All', 'Light', 'Medium', 'Dark'] as Array<RoastCategory | 'All'>).map((roast) => (
              <button
                key={roast}
                type="button"
                onClick={() => onChangeRoastFilter(roast)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  roastFilter === roast
                    ? 'bg-stone-800 text-stone-100'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {roast}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="mt-8 grid grid-cols-2 divide-y divide-stone-800/80 overflow-hidden rounded-2xl border border-stone-800/90 bg-[#141210] md:grid-cols-4 md:divide-x md:divide-y-0">
        <div className="p-5">
          <div className="text-xs text-stone-400">Total Votes Cast</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-stone-100">
            {loading ? '—' : analytics?.totalVotes ?? 0}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-stone-400">Current #1 Leader</div>
          <div className="mt-2 truncate font-display text-xl font-semibold text-amber-400">
            {loading ? '—' : analytics?.leader?.name ?? 'None'}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-stone-400">Average Votes / Roast</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-stone-100">
            {loading ? '—' : analytics?.averageVotes ?? 0}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-stone-400">Registered Voters</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-stone-100">
            {loading ? '—' : analytics?.registeredVoters ?? 0}
          </div>
        </div>
      </div>

      {/* Visual Charts Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Chart: Vote Distribution Bar Chart */}
        <section className="rounded-2xl border border-stone-800/90 bg-[#141210] p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-stone-100">
                Vote Distribution by Coffee
              </h2>
              <p className="mt-0.5 text-xs text-stone-400">
                Sorted by current filter ({sortBy === 'votes_desc' ? 'Highest first' : sortBy === 'votes_asc' ? 'Lowest first' : 'Alphabetical'})
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-stone-400">
              {items.length} coffees shown
            </span>
          </div>

          <div className="mt-6 space-y-4">
            {items.length === 0 ? (
              <div className="py-10 text-center text-sm text-stone-400">
                No coffees match this roast filter.
              </div>
            ) : (
              items.map((coffee) => {
                const barWidth = Math.max(6, Math.round((coffee.votes / maxVotes) * 100));
                const isHovered = hoveredBarId === coffee.id;
                return (
                  <div
                    key={coffee.id}
                    onMouseEnter={() => setHoveredBarId(coffee.id)}
                    onMouseLeave={() => setHoveredBarId(null)}
                    className="group"
                  >
                    <div className="flex items-baseline justify-between gap-4 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs tabular-nums text-stone-500">
                          #{coffee.rank}
                        </span>
                        <span className="truncate font-medium text-stone-100">
                          {coffee.name}
                        </span>
                        <span className="hidden sm:inline text-xs text-stone-500">
                          · {coffee.roast}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-2 shrink-0 font-mono tabular-nums">
                        <span className="text-sm font-semibold text-stone-100">
                          {coffee.votes}
                        </span>
                        <span className="text-xs text-stone-500">
                          ({coffee.sharePercent}%)
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-stone-900">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          coffee.isLeader
                            ? 'bg-amber-500'
                            : isHovered
                              ? 'bg-stone-300'
                              : 'bg-stone-600'
                        }`}
                        style={{width: `${barWidth}%`}}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right Chart: 7-Day Voting Momentum + Roast Breakdown */}
        <section className="flex flex-col justify-between gap-6 rounded-2xl border border-stone-800/90 bg-[#141210] p-6 lg:col-span-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-stone-100">
                Daily Voting Momentum
              </h2>
              <span className="font-mono text-xs tabular-nums text-amber-400">
                {hoveredDay
                  ? `${hoveredDay.label}: ${hoveredDay.votes} votes`
                  : `${analytics?.activitySeries[analytics.activitySeries.length - 1]?.votes ?? 0} today`}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-stone-400">
              Hover data points to inspect daily vote volume.
            </p>

            <div className="mt-4 overflow-hidden rounded-xl border border-stone-800/70 bg-[#0A0908] p-3">
              <svg
                viewBox="0 0 520 190"
                className="h-44 w-full"
                role="img"
                aria-label="Line and area chart of daily coffee voting activity"
              >
                <defs>
                  <linearGradient id="voteAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Horizontal gridlines */}
                {[40, 95, 150].map((yPos) => (
                  <line
                    key={yPos}
                    x1="28"
                    y1={yPos}
                    x2="492"
                    y2={yPos}
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="3 3"
                  />
                ))}

                {activityChart.areaPath && (
                  <path d={activityChart.areaPath} fill="url(#voteAreaGrad)" />
                )}
                {activityChart.path && (
                  <path
                    d={activityChart.path}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {activityChart.points.map((pt, idx) => (
                  <g key={pt.label}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={hoveredDayIdx === idx ? 6 : 4}
                      fill={hoveredDayIdx === idx ? '#FBBF24' : '#0A0908'}
                      stroke="#F59E0B"
                      strokeWidth="2"
                      className="cursor-pointer transition-all"
                      onMouseEnter={() => setHoveredDayIdx(idx)}
                      onMouseLeave={() => setHoveredDayIdx(null)}
                    />
                    <text
                      x={pt.x}
                      y={184}
                      textAnchor="middle"
                      fill="#78716C"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {pt.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>

          {/* Roast Category Breakdown */}
          <div className="border-t border-stone-800/80 pt-5">
            <h3 className="text-xs font-medium text-stone-300">Share by Roast Profile</h3>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {(analytics?.roastBreakdown ?? []).map((entry) => (
                <div
                  key={entry.roast}
                  className="rounded-lg border border-stone-800/80 bg-[#0A0908] p-3"
                >
                  <div className="text-xs text-stone-400">{entry.roast}</div>
                  <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-stone-100">
                    {entry.votes}
                  </div>
                  <div className="font-mono text-[11px] tabular-nums text-stone-500">
                    {entry.sharePercent}% · {entry.coffeeCount} roast{entry.coffeeCount === 1 ? '' : 's'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Full Ranked Leaderboard Table */}
      <section className="mt-8 overflow-hidden rounded-2xl border border-stone-800/90 bg-[#141210]">
        <div className="border-b border-stone-800/80 px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-stone-100">
            Ranked Coffee Standings
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-800/80 text-xs text-stone-400">
                <th className="px-6 py-3.5 font-medium">Rank</th>
                <th className="px-6 py-3.5 font-medium">Coffee</th>
                <th className="px-6 py-3.5 font-medium">Origin &amp; Process</th>
                <th className="px-6 py-3.5 font-medium">Roast</th>
                <th className="px-6 py-3.5 text-right font-medium">Share</th>
                <th className="px-6 py-3.5 text-right font-medium">Votes</th>
                <th className="px-6 py-3.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800/70">
              {items.map((coffee) => (
                <tr
                  key={coffee.id}
                  className={`transition-colors hover:bg-stone-900/50 ${
                    coffee.isLeader ? 'bg-amber-500/[0.04]' : ''
                  }`}
                >
                  <td className="px-6 py-4 font-mono tabular-nums">
                    <span className={coffee.isLeader ? 'font-semibold text-amber-400' : 'text-stone-400'}>
                      #{coffee.rank}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={coffee.imageUrl}
                        alt={coffee.name}
                        referrerPolicy="no-referrer"
                        className="h-10 w-12 shrink-0 rounded-md object-cover border border-stone-800"
                      />
                      <div>
                        <div className="font-medium text-stone-100">{coffee.name}</div>
                        <div className="text-xs text-stone-500">{coffee.notes}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-stone-300">
                    <div>{coffee.origin}</div>
                    <div className="text-xs text-stone-500">{coffee.process}</div>
                  </td>
                  <td className="px-6 py-4 text-stone-300">{coffee.roastLabel}</td>
                  <td className="px-6 py-4 text-right font-mono tabular-nums text-stone-300">
                    {coffee.sharePercent}%
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-base font-semibold tabular-nums text-stone-100">
                    {coffee.votes}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {coffee.userVoted ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 whitespace-nowrap">
                        <Check className="h-3.5 w-3.5" />
                        <span>Voted</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={votingId === coffee.id}
                        onClick={() => onVote(coffee.id)}
                        className="inline-flex min-h-[36px] items-center justify-center rounded-md bg-stone-100 px-3.5 py-1.5 text-xs font-semibold text-stone-950 transition-colors hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap"
                      >
                        {votingId === coffee.id ? 'Saving...' : 'Vote'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};
