import React from 'react';
import type {AuthUser} from '../types/coffee.ts';

export type AppRoute = '/' | '/leaderboard' | '/history';

interface NavbarProps {
  currentRoute: AppRoute;
  user: AuthUser | null;
  onNavigate: (route: AppRoute, hash?: string) => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  user,
  onNavigate,
  onOpenAuth,
}) => {
  const linkClass = (active: boolean) =>
    `text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 pb-0.5 border-b ${
      active
        ? 'text-stone-100 border-amber-500'
        : 'text-stone-400 border-transparent hover:text-stone-100 hover:border-stone-700'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-800/80 bg-[#0A0908]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="font-display text-lg font-semibold tracking-tight text-stone-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-sm"
        >
          CremaRank
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className={linkClass(currentRoute === '/')}
          >
            Overview
          </a>
          <a
            href="/leaderboard"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/leaderboard');
            }}
            className={linkClass(currentRoute === '/leaderboard')}
          >
            Leaderboard
          </a>
          <a
            href="/history"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/history');
            }}
            className={linkClass(currentRoute === '/history')}
          >
            My Votes
          </a>
          <a
            href="/#api"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/', 'api');
            }}
            className={linkClass(false)}
          >
            API
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate('/history')}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-stone-700 bg-stone-900 px-4 py-2 text-xs font-medium text-stone-100 transition-colors duration-150 hover:border-amber-500/60 hover:bg-stone-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              Account · {user.username}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 transition-colors duration-150 hover:bg-amber-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0908]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Compact single-row mobile navigation */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-between gap-4 border-t border-stone-900 px-6 py-2 text-xs"
      >
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className={linkClass(currentRoute === '/')}
        >
          Overview
        </a>
        <a
          href="/leaderboard"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/leaderboard');
          }}
          className={linkClass(currentRoute === '/leaderboard')}
        >
          Leaderboard
        </a>
        <a
          href="/history"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/history');
          }}
          className={linkClass(currentRoute === '/history')}
        >
          My Votes
        </a>
        <a
          href="/#api"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/', 'api');
          }}
          className={linkClass(false)}
        >
          API
        </a>
      </nav>
    </header>
  );
};
