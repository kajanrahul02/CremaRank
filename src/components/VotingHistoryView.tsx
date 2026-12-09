import React from 'react';
import {ArrowLeft, LogOut} from 'lucide-react';
import type {AuthUser, CoffeeItem, VoteRecord} from '../types/coffee.ts';

interface VotingHistoryViewProps {
  user: AuthUser | null;
  history: VoteRecord[];
  items: CoffeeItem[];
  loading: boolean;
  onOpenAuth: () => void;
  onLogout: () => void;
  onBackHome: () => void;
}

export const VotingHistoryView: React.FC<VotingHistoryViewProps> = ({
  user,
  history,
  items,
  loading,
  onOpenAuth,
  onLogout,
  onBackHome,
}) => {
  const formatTimestamp = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 transition-colors hover:text-stone-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Overview</span>
      </button>

      {!user ? (
        <div className="mt-8 rounded-2xl border border-stone-800 bg-[#141210] p-10 text-center">
          <h1 className="font-display text-2xl font-semibold text-stone-100">
            Sign in to view your voting history
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-400">
            Your account keeps track of every coffee you have rated and ensures one verified vote per roast.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-stone-950 transition-colors hover:bg-amber-400"
          >
            Sign In or Create Account
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {/* Account Header */}
          <div className="flex flex-col gap-6 rounded-2xl border border-stone-800/90 bg-[#141210] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-amber-400">Verified Voter Account</p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-stone-100">
                {user.username}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-400">
                <span>{user.email}</span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="font-mono tabular-nums">
                  {history.length} of {items.length} coffees voted
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-stone-700 bg-stone-900 px-4 py-2 text-xs font-medium text-stone-200 transition-colors hover:border-stone-500 hover:text-stone-100 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Individual Voting History List */}
          <section className="rounded-2xl border border-stone-800/90 bg-[#141210]">
            <div className="border-b border-stone-800/80 px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-stone-100">
                Your Voting History
              </h2>
            </div>

            {loading ? (
              <div className="p-6 text-sm text-stone-400">Loading your votes...</div>
            ) : history.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm text-stone-300">
                  You have not voted for any coffees yet.
                </p>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-amber-500 px-5 py-2 text-xs font-semibold text-stone-950 transition-colors hover:bg-amber-400"
                >
                  Browse Coffees to Vote
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-stone-800/70">
                {history.map((vote) => (
                  <li
                    key={vote.id}
                    className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={vote.itemImageUrl}
                        alt={vote.itemName}
                        referrerPolicy="no-referrer"
                        className="h-12 w-14 shrink-0 rounded-lg object-cover border border-stone-800"
                      />
                      <div>
                        <h3 className="font-display text-base font-semibold text-stone-100">
                          {vote.itemName}
                        </h3>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-stone-400">
                          <span>{vote.itemOrigin}</span>
                          <span aria-hidden="true" className="text-stone-600">·</span>
                          <span>{vote.roast} Roast</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <div className="text-xs font-medium text-amber-400">Vote Recorded</div>
                      <div className="mt-0.5 font-mono text-xs tabular-nums text-stone-500">
                        {formatTimestamp(vote.createdAt)}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
};
