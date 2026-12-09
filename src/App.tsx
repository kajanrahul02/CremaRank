import {useCallback, useEffect, useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {AuthModal} from './components/AuthModal.tsx';
import {CapabilitiesAndApi} from './components/CapabilitiesAndApi.tsx';
import {HeroVideoShowcase} from './components/HeroVideoShowcase.tsx';
import {LeaderboardAnalyticsView} from './components/LeaderboardAnalyticsView.tsx';
import {Navbar, type AppRoute} from './components/Navbar.tsx';
import {VotingHistoryView} from './components/VotingHistoryView.tsx';
import {VotingSection} from './components/VotingSection.tsx';
import type {
  AnalyticsSummary,
  AuthUser,
  CoffeeItem,
  RoastCategory,
  SortOption,
  VoteRecord,
} from './types/coffee.ts';

function resolveRoute(pathname: string): AppRoute {
  if (pathname === '/leaderboard' || pathname === '/analytics') {
    return '/leaderboard';
  }
  if (pathname === '/history') {
    return '/history';
  }
  return '/';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? resolveRoute(window.location.pathname) : '/',
  );
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [items, setItems] = useState<CoffeeItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [history, setHistory] = useState<VoteRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [sortBy, setSortBy] = useState<SortOption>('votes_desc');
  const [roastFilter, setRoastFilter] = useState<RoastCategory | 'All'>('All');
  const [votingId, setVotingId] = useState<number | null>(null);
  const [focusedCoffeeId, setFocusedCoffeeId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{type: 'success' | 'error'; message: string} | null>(
    null,
  );
  const [pendingVoteAfterAuth, setPendingVoteAfterAuth] = useState<number | null>(null);

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, hash?: string) => {
    setRoute(nextRoute);
    const targetUrl = hash ? `${nextRoute}#${hash}` : nextRoute;
    if (window.location.pathname + window.location.hash !== targetUrl) {
      window.history.pushState({}, '', targetUrl);
    }
    if (hash) {
      requestAnimationFrame(() => {
        const el = document.getElementById(hash);
        el?.scrollIntoView({behavior: 'smooth'});
      });
    } else {
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }, []);

  const fetchItems = useCallback(
    async (authToken: string | null, sort: SortOption, roast: RoastCategory | 'All') => {
      try {
        const params = new URLSearchParams({sort, roast});
        const headers: Record<string, string> = {};
        if (authToken) {
          headers.Authorization = `Bearer ${authToken}`;
        }
        const res = await fetch(`/api/items?${params.toString()}`, {headers});
        if (!res.ok) {
          return;
        }
        const data = (await res.json()) as {items: CoffeeItem[]};
        setItems(data.items);
      } finally {
        setItemsLoading(false);
      }
    },
    [],
  );

  const fetchAnalytics = useCallback(async (authToken: string | null) => {
    setAnalyticsLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch('/api/analytics', {headers});
      if (!res.ok) {
        return;
      }
      const data = (await res.json()) as AnalyticsSummary;
      setAnalytics(data);
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  const fetchHistory = useCallback(async (authToken: string | null) => {
    if (!authToken) {
      setHistory([]);
      return;
    }
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/votes/history', {
        headers: {Authorization: `Bearer ${authToken}`},
      });
      if (!res.ok) {
        return;
      }
      const data = (await res.json()) as {history: VoteRecord[]};
      setHistory(data.history);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // Load items and analytics on mount and when filters/auth change
  useEffect(() => {
    void fetchItems(token, sortBy, roastFilter);
  }, [fetchItems, token, sortBy, roastFilter]);

  useEffect(() => {
    void fetchAnalytics(token);
  }, [fetchAnalytics, token]);

  useEffect(() => {
    if (route === '/history' && token) {
      void fetchHistory(token);
    }
  }, [route, token, fetchHistory]);

  const submitVote = useCallback(
    async (coffeeId: number, activeToken: string) => {
      setVotingId(coffeeId);
      setFeedback(null);
      try {
        const res = await fetch(`/api/items/${coffeeId}/vote`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${activeToken}`,
          },
        });
        const data = (await res.json()) as {
          item?: CoffeeItem;
          items?: CoffeeItem[];
          error?: string;
        };

        if (!res.ok) {
          setFeedback({
            type: 'error',
            message: data.error || 'Could not submit your vote.',
          });
          return;
        }

        await Promise.all([
          fetchItems(activeToken, sortBy, roastFilter),
          fetchAnalytics(activeToken),
          fetchHistory(activeToken),
        ]);

        if (data.item) {
          setFeedback({
            type: 'success',
            message: `Vote recorded for ${data.item.name} (${data.item.votes} total votes).`,
          });
        }
      } catch {
        setFeedback({
          type: 'error',
          message: 'Network error while recording your vote.',
        });
      } finally {
        setVotingId(null);
      }
    },
    [fetchItems, fetchAnalytics, fetchHistory, sortBy, roastFilter],
  );

  const handleVoteClick = (coffeeId: number) => {
    if (!token || !user) {
      setPendingVoteAfterAuth(coffeeId);
      setAuthModalOpen(true);
      return;
    }
    void submitVote(coffeeId, token);
  };

  const handleAuthSuccess = (newToken: string, newUser: AuthUser) => {
    setToken(newToken);
    setUser(newUser);
    setFeedback(null);

    if (pendingVoteAfterAuth !== null) {
      const targetId = pendingVoteAfterAuth;
      setPendingVoteAfterAuth(null);
      void submitVote(targetId, newToken);
    } else {
      void fetchItems(newToken, sortBy, roastFilter);
      void fetchHistory(newToken);
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {Authorization: `Bearer ${token}`},
        });
      } catch {
        // Proceed with local session clear
      }
    }
    setToken(null);
    setUser(null);
    setHistory([]);
    setFeedback(null);
    void fetchItems(null, sortBy, roastFilter);
  };

  const handleSelectCoffeeFromHero = (coffeeId: number) => {
    setFocusedCoffeeId(coffeeId);
    const el = document.getElementById('live-voting');
    el?.scrollIntoView({behavior: 'smooth'});
  };

  const totalVotes = analytics?.totalVotes ?? items.reduce((s, i) => s + i.votes, 0);
  const currentLeader = analytics?.leader ?? items[0] ?? null;

  return (
    <div className="min-h-screen bg-[#0A0908] text-stone-100">
      <Navbar
        currentRoute={route}
        user={user}
        onNavigate={navigate}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {route === '/' && (
        <main>
          {/* Hero Section with Images + Interactive Video Demonstration */}
          <section className="mx-auto max-w-6xl px-6 pb-16 pt-12 lg:pt-16">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-stretch">
              {/* Left Column: Value Proposition */}
              <div className="flex flex-col justify-center lg:col-span-5">
                <p className="text-xs font-medium tracking-wide text-amber-400">
                  Specialty Coffee Rating · Verified Account Voting
                </p>

                <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-semibold leading-[1.08] tracking-tight text-stone-100 text-balance">
                  Every pour counted. One vote per roast.
                </h1>

                <p className="mt-5 max-w-lg text-base leading-relaxed text-stone-400">
                  Explore curated single-origin coffees, sign in to cast verified votes, and watch real-time rankings and analytics update from persistent server storage.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#live-voting"
                    onClick={(e) => {
                      e.preventDefault();
                      document
                        .getElementById('live-voting')
                        ?.scrollIntoView({behavior: 'smooth'});
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-stone-950 transition-colors duration-150 hover:bg-amber-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    Start Voting
                  </a>

                  <button
                    type="button"
                    onClick={() => navigate('/leaderboard')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-stone-800 bg-[#141210] px-5 py-2.5 text-sm font-medium text-stone-200 transition-colors hover:border-stone-700 hover:text-stone-100 whitespace-nowrap shrink-0"
                  >
                    <span>Leaderboard &amp; Analytics</span>
                    <ArrowRight className="h-4 w-4 text-amber-400" />
                  </button>
                </div>

                {/* Live Compact Summary Strip below Hero CTA */}
                <div className="mt-10 grid grid-cols-3 gap-6 border-t border-stone-800/80 pt-6">
                  <div>
                    <div className="font-mono text-2xl font-semibold tabular-nums text-stone-100">
                      {totalVotes}
                    </div>
                    <div className="mt-0.5 text-xs text-stone-500">Total votes</div>
                  </div>
                  <div>
                    <div className="font-mono text-2xl font-semibold tabular-nums text-stone-100">
                      {items.length || 5}
                    </div>
                    <div className="mt-0.5 text-xs text-stone-500">Curated coffees</div>
                  </div>
                  <div>
                    <div className="truncate font-display text-lg font-semibold text-amber-400">
                      {currentLeader ? currentLeader.name.split(' ')[0] : '—'}
                    </div>
                    <div className="mt-0.5 text-xs text-stone-500">Current leader</div>
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive Video Walkthrough & Coffee Photography */}
              <div className="lg:col-span-7">
                <HeroVideoShowcase
                  items={items}
                  onSelectCoffeeForVote={handleSelectCoffeeFromHero}
                />
              </div>
            </div>
          </section>

          {/* Live Interactive Voting Section */}
          <VotingSection
            items={items}
            loading={itemsLoading}
            user={user}
            votingId={votingId}
            focusedCoffeeId={focusedCoffeeId}
            feedback={feedback}
            onVote={handleVoteClick}
            onOpenAuth={() => setAuthModalOpen(true)}
            onNavigateLeaderboard={() => navigate('/leaderboard')}
          />

          {/* System Capabilities & REST API Reference */}
          <CapabilitiesAndApi />
        </main>
      )}

      {route === '/leaderboard' && (
        <LeaderboardAnalyticsView
          analytics={analytics}
          items={items}
          loading={analyticsLoading || itemsLoading}
          user={user}
          votingId={votingId}
          sortBy={sortBy}
          roastFilter={roastFilter}
          onChangeSort={setSortBy}
          onChangeRoastFilter={setRoastFilter}
          onVote={handleVoteClick}
          onBackHome={() => navigate('/')}
        />
      )}

      {route === '/history' && (
        <VotingHistoryView
          user={user}
          history={history}
          items={items}
          loading={historyLoading}
          onOpenAuth={() => setAuthModalOpen(true)}
          onLogout={() => void handleLogout()}
          onBackHome={() => navigate('/')}
        />
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-stone-800/80 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 text-xs text-stone-500 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-semibold text-stone-200">
              CremaRank
            </span>
            <span aria-hidden="true">·</span>
            <span>Coffee Rating &amp; Persistent Voting Application</span>
          </div>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hover:text-stone-300 transition-colors"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => navigate('/leaderboard')}
              className="hover:text-stone-300 transition-colors"
            >
              Leaderboard
            </button>
            <button
              type="button"
              onClick={() => navigate('/history')}
              className="hover:text-stone-300 transition-colors"
            >
              My Votes
            </button>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingVoteAfterAuth(null);
        }}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
