import React, {useState} from 'react';

export const CapabilitiesAndApi: React.FC = () => {
  const [testResult, setTestResult] = useState<{status: number; body: string} | null>(null);
  const [testing, setTesting] = useState(false);

  const handleTest404 = async () => {
    setTesting(true);
    try {
      const res = await fetch('/api/items/999/vote', {method: 'POST'});
      const data = await res.json();
      setTestResult({
        status: res.status,
        body: JSON.stringify(data, null, 2),
      });
    } catch {
      setTestResult({status: 0, body: '{"error": "Network error"}'});
    } finally {
      setTesting(false);
    }
  };

  return (
    <>
      {/* Asymmetric Bento Grid: How It Works */}
      <section id="how-it-works" className="border-t border-stone-800/80 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-amber-400">
              System Design
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-stone-100 text-balance">
              Built for accurate, tamper-resistant coffee ratings
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-stone-800/90 bg-[#141210] p-7 md:col-span-2">
              <div className="font-mono text-xs text-amber-400">01. Account Verification</div>
              <h3 className="mt-3 font-display text-xl font-semibold text-stone-100">
                One verified vote per coffee per account
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-400">
                Every registered voter receives a signed session token. The backend verifies account ownership before accepting a vote and blocks repeat votes on the same coffee with an explicit HTTP 409 conflict response.
              </p>
            </div>

            <div className="rounded-2xl border border-stone-800/90 bg-[#141210] p-7">
              <div className="font-mono text-xs text-amber-400">02. Automatic Leader Sort</div>
              <h3 className="mt-3 font-display text-xl font-semibold text-stone-100">
                Instant rank promotion
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-400">
                Rankings sort server-side by vote totals descending and glide smoothly in the UI whenever a roast overtakes #1.
              </p>
            </div>

            <div className="rounded-2xl border border-stone-800/90 bg-[#141210] p-7">
              <div className="font-mono text-xs text-amber-400">03. Persistent Ledger</div>
              <h3 className="mt-3 font-display text-xl font-semibold text-stone-100">
                Survives server restarts
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-400">
                Votes, user accounts, and individual vote timestamps write atomically to disk so tallies never reset between sessions.
              </p>
            </div>

            <div className="rounded-2xl border border-stone-800/90 bg-[#141210] p-7 md:col-span-2">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="font-mono text-xs text-amber-400">04. Strict 404 Validation</div>
                  <h3 className="mt-3 font-display text-xl font-semibold text-stone-100">
                    Predictable error responses for unknown items
                  </h3>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-stone-400">
                    Voting on a nonexistent item ID immediately returns HTTP 404 instead of silently failing or corrupting totals.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleTest404}
                  disabled={testing}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg border border-stone-700 bg-stone-900 px-4 py-2 font-mono text-xs font-medium text-stone-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 whitespace-nowrap"
                >
                  {testing ? 'Testing...' : 'Test POST /items/999/vote'}
                </button>
              </div>

              {testResult && (
                <pre className="mt-4 overflow-x-auto rounded-lg border border-stone-800 bg-[#0A0908] p-3 font-mono text-xs text-stone-300">
                  {`HTTP ${testResult.status}\n${testResult.body}`}
                </pre>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* API Reference Section */}
      <section id="api" className="border-t border-stone-800/80 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-wide text-amber-400">
                REST Endpoints
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-stone-100 text-balance">
                Clean JSON API powering the live interface
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-stone-400">
                Every UI interaction communicates directly with verified server endpoints for authentication, vote tallying, personal history, and analytics aggregations.
              </p>
            </div>

            <div className="divide-y divide-stone-800/80 overflow-hidden rounded-2xl border border-stone-800/90 bg-[#141210] lg:col-span-7">
              {[
                {
                  method: 'GET',
                  path: '/api/items',
                  desc: 'Returns sorted coffees with rank, share percentage, and account vote flags.',
                },
                {
                  method: 'POST',
                  path: '/api/items/:id/vote',
                  desc: 'Records one vote per authenticated account; returns 404 for unknown items.',
                },
                {
                  method: 'POST',
                  path: '/api/auth/register & /login',
                  desc: 'Creates salted scrypt password accounts and issues signed Bearer tokens.',
                },
                {
                  method: 'GET',
                  path: '/api/votes/history',
                  desc: 'Returns the authenticated user’s personal voting ledger, newest first.',
                },
                {
                  method: 'GET',
                  path: '/api/analytics',
                  desc: 'Aggregates vote totals, roast breakdowns, and daily momentum series.',
                },
              ].map((route) => (
                <div
                  key={route.path}
                  className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold text-amber-400">
                      {route.method}
                    </span>
                    <code className="font-mono text-xs text-stone-100">{route.path}</code>
                  </div>
                  <p className="text-xs text-stone-400 sm:text-right">{route.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
