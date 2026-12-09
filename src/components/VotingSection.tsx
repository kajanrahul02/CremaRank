import React from 'react';
import {Check, ArrowUpRight} from 'lucide-react';
import {motion} from 'motion/react';
import type {AuthUser, CoffeeItem} from '../types/coffee.ts';

interface VotingSectionProps {
  items: CoffeeItem[];
  loading: boolean;
  user: AuthUser | null;
  votingId: number | null;
  focusedCoffeeId: number | null;
  feedback: {type: 'success' | 'error'; message: string} | null;
  onVote: (coffeeId: number) => void;
  onOpenAuth: () => void;
  onNavigateLeaderboard: () => void;
}

export const VotingSection: React.FC<VotingSectionProps> = ({
  items,
  loading,
  user,
  votingId,
  focusedCoffeeId,
  feedback,
  onVote,
  onOpenAuth,
  onNavigateLeaderboard,
}) => {
  const votedCount = items.filter((item) => item.userVoted).length;

  return (
    <section id="live-voting" className="border-t border-stone-800/80 py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-amber-400">
              Live Lineup · Sorted by Total Votes
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-stone-100 text-balance">
              Cast your vote on the current roast collection
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-400">
              {user
                ? `Signed in as ${user.username}. You have voted on ${votedCount} of ${items.length} coffees—one verified vote per roast.`
                : 'Sign in or create an account to cast one verified vote per coffee. Rankings update immediately from the server.'}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!user && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-stone-700 bg-stone-900 px-4 py-2 text-xs font-medium text-stone-100 transition-colors hover:border-amber-500/60 whitespace-nowrap shrink-0"
              >
                Sign In to Vote
              </button>
            )}
            <button
              type="button"
              onClick={onNavigateLeaderboard}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-stone-800 bg-[#141210] px-4 py-2 text-xs font-medium text-stone-300 transition-colors hover:border-stone-700 hover:text-stone-100 whitespace-nowrap shrink-0"
            >
              <span>Full Analytics</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-red-500/40 bg-red-950/35 text-red-200'
                : 'border-amber-500/40 bg-amber-950/30 text-amber-100'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="h-[370px] animate-pulse rounded-2xl border border-stone-800/80 bg-[#141210]"
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((coffee) => {
              const isFocused = focusedCoffeeId === coffee.id;
              const isBusy = votingId === coffee.id;
              const alreadyVoted = Boolean(coffee.userVoted);

              return (
                <motion.article
                  key={coffee.id}
                  layout
                  transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
                  className={`flex flex-col overflow-hidden rounded-2xl border bg-[#141210] transition-colors ${
                    coffee.isLeader
                      ? 'border-amber-500/55'
                      : isFocused
                        ? 'border-stone-500'
                        : 'border-stone-800/90 hover:border-stone-700'
                  }`}
                >
                  {/* 4:3 Coffee Photography with CSS Fallback */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-stone-900 to-[#0A0908]">
                    <img
                      src={coffee.imageUrl}
                      alt={`${coffee.name} from ${coffee.origin}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141210] via-transparent to-black/25" />
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={
                            coffee.isLeader
                              ? 'font-semibold text-amber-400'
                              : 'font-medium text-stone-400'
                          }
                        >
                          {coffee.isLeader
                            ? `Rank #${coffee.rank} · Current Leader`
                            : `Rank #${coffee.rank} · ${coffee.roastLabel}`}
                        </span>
                        <span className="font-mono tabular-nums text-stone-500">
                          {coffee.sharePercent}% share
                        </span>
                      </div>

                      <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-stone-100">
                        {coffee.name}
                      </h3>

                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-stone-400">
                        <span>{coffee.origin}</span>
                        <span aria-hidden="true" className="text-stone-600">·</span>
                        <span>{coffee.process}</span>
                        <span aria-hidden="true" className="text-stone-600">·</span>
                        <span>{coffee.elevation}</span>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-stone-300">
                        {coffee.notes}
                      </p>
                    </div>

                    <div className="mt-6 border-t border-stone-800/80 pt-4">
                      {/* Subtle Share Progress Line */}
                      <div className="mb-4 h-1 w-full overflow-hidden rounded-full bg-stone-900">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            coffee.isLeader ? 'bg-amber-500' : 'bg-stone-500'
                          }`}
                          style={{width: `${Math.min(100, Math.max(4, coffee.sharePercent * 2.4))}%`}}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div className="font-mono text-2xl font-semibold tabular-nums text-stone-100">
                            {coffee.votes}
                          </div>
                          <div className="text-xs text-stone-500">total votes</div>
                        </div>

                        {alreadyVoted ? (
                          <button
                            type="button"
                            disabled
                            aria-label={`Already voted for ${coffee.name}`}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-5 py-2 text-sm font-medium text-amber-300 cursor-default whitespace-nowrap shrink-0"
                          >
                            <Check className="h-4 w-4" />
                            <span>Voted</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onVote(coffee.id)}
                            className={`inline-flex min-h-[44px] items-center justify-center rounded-lg px-5 py-2 text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                              coffee.isLeader
                                ? 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                                : 'bg-stone-100 text-stone-950 hover:bg-amber-400'
                            } disabled:opacity-60`}
                          >
                            {isBusy ? 'Saving...' : 'Vote'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
