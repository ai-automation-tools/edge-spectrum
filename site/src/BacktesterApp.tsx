import React, { Suspense, lazy, useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from './components/Header';
import StrategyBuilder from './components/StrategyBuilder';
import ResultsDashboard from './components/ResultsDashboard';

import GamesTable from './components/GamesTable';
import AiAdvisor from './components/AiAdvisor';
import EspnFeed from './components/EspnFeed';
import { Strategy, BacktestResponse, StrategyTemplate } from './types';
import { strategyFromQuery, strategyJson, strategyToQuery } from './strategyUrl';
import { rangeIssues } from './strategyBounds';
import { runBacktest as runEngine } from './dataGenerator';
import { ledgerCsv } from './ledgerCsv';
import { AlertCircle, LineChart, Table, BookOpen } from 'lucide-react';
import SiteFooter from './components/SiteFooter';

// The chart pieces (recharts) are chunks of their own, so the backtester stays under the 500 kB chunk budget.
const ProfitChart = lazy(() => import('./components/ProfitChart'));
const PathVariance = lazy(() => import('./components/PathVariance'));

// Keystroke-to-request grace period for the auto-rerun effect.
const RERUN_DEBOUNCE_MS = 300;

/** One sentence per finished run, for the live region. */
function runSummary({ summary: s }: BacktestResponse): string {
  const net = `${s.netProfit < 0 ? 'a loss of' : 'a profit of'} $${Math.abs(s.netProfit).toLocaleString()}`;
  return `Backtest done: ${s.totalBets.toLocaleString()} bets, ${s.winRate.toFixed(1)}% won, ${net}, ROI ${s.roi.toFixed(2)}%.`;
}

/** Save `text` as a file named after the run. */
function saveRunFile(text: string, type: string, s: Strategy, suffix: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = `edge-spectrum-backtest-${s.sport}-${s.betType}-${s.sideSelection}-${s.startYear}-${s.endYear}${suffix}`.toLowerCase();
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 0);
}

export default function App() {
  // The strategy is mirrored into the query string so a run can be
  // bookmarked or shared; a bare /backtester opens on the defaults.
  const [searchParams, setSearchParams] = useSearchParams();
  const [strategy, setStrategy] = useState<Strategy>(() => strategyFromQuery(searchParams));

  const [result, setResult] = useState<BacktestResponse | null>(null);
  // The strategy that produced `result`, which the form may since have moved on from.
  const [resultStrategy, setResultStrategy] = useState<Strategy | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'analytics' | 'espn'>('analytics');

  // The one in-flight backtest. A newer run aborts the older one so a slow
  // response can never land after — and overwrite — a fresher one.
  const inFlight = useRef<AbortController | null>(null);

  // Trigger backtest. Stable identity (no captured state) so the debounce
  // effect below can hold on to it without re-arming its timer every render.
  const runBacktest = useCallback(async (targetStrategy: Strategy) => {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;

    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/backtest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(targetStrategy),
        signal: controller.signal,
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        const details: string[] = Array.isArray(body?.details) ? body.details : [];
        throw new Error(
          details.length
            ? `Invalid strategy: ${details.join('; ')}`
            : body?.error || 'Simulation server returned an error response.',
        );
      }

      const data: BacktestResponse = await response.json();
      // Superseded while we were parsing — the newer run owns the UI now.
      if (controller.signal.aborted) return;
      setResult(data);
      setResultStrategy(targetStrategy);
    } catch (err: any) {
      if (controller.signal.aborted) return;
      console.error(err);
      // The numbers on screen belong to an earlier strategy, not the one that just failed.
      setResult(null);
      setError(err?.message || 'Error executing backtest. Please retry.');
    } finally {
      // Leave the spinner up for whichever run superseded us.
      if (!controller.signal.aborted) setIsLoading(false);
    }
  }, []);

  // The API returns only the last wagers. The engine is seeded, so the browser replays the
  // same run for the full ledger, and refuses if it doesn't match the summary (audit PROD-06).
  const downloadCsv = useCallback(() => {
    if (!result || !resultStrategy) return;
    const games = runEngine(resultStrategy, Infinity).gamesPreview;
    if (games.length !== result.summary.totalBets) {
      setError(`The CSV would have ${games.length} wagers but the run had ${result.summary.totalBets}; nothing was downloaded.`);
      return;
    }
    saveRunFile(ledgerCsv(games), 'text/csv;charset=utf-8', resultStrategy, '.csv');
  }, [result, resultStrategy]);

  // The strategy behind the run on screen, not whatever the form holds now (roadmap 3.2).
  const downloadStrategy = useCallback(() => {
    if (resultStrategy) saveRunFile(strategyJson(resultStrategy), 'application/json', resultStrategy, '-strategy.json');
  }, [resultStrategy]);

  // Abort whatever is still running when the backtester unmounts.
  useEffect(() => () => inFlight.current?.abort(), []);

  // Run backtests automatically whenever any core parameter or filter changes.
  // Debounced, because `unitSize` / `startingBankroll` are free-text number
  // inputs that fire this on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      // Replace, not push: every keystroke is not a history entry.
      setSearchParams(strategyToQuery(strategy), { replace: true });
      // The form shows what is wrong; the endpoint would only answer 400.
      if (rangeIssues(strategy).length) return;
      runBacktest(strategy);
    }, RERUN_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [
    strategy.sport,
    strategy.startYear,
    strategy.endYear,
    strategy.betType,
    strategy.sideSelection,
    strategy.streakFilter,
    strategy.unitSize,
    strategy.startingBankroll,
    strategy.oddsMin,
    strategy.oddsMax,
    strategy.spreadMin,
    strategy.spreadMax,
    strategy.totalMin,
    strategy.totalMax,
  ]);

  const onTabKey = (e: React.KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const next = e.key === 'Home' ? 'analytics' : e.key === 'End' ? 'espn' : activeTab === 'analytics' ? 'espn' : 'analytics';
    setActiveTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  // Accept recommended templates directly from the AI Advisor
  const handleApplyTemplate = (tmpl: StrategyTemplate) => {
    const updatedStrategy: Strategy = {
      ...strategy,
      sport: tmpl.sport,
      betType: tmpl.betType,
      sideSelection: tmpl.sideSelection,
      streakFilter: tmpl.streakFilter,
      oddsMin: tmpl.oddsMin,
      oddsMax: tmpl.oddsMax,
      spreadMin: tmpl.spreadMin,
      spreadMax: tmpl.spreadMax,
      totalMin: tmpl.totalMin,
      totalMax: tmpl.totalMax,
    };
    
    setStrategy(updatedStrategy);
  };

  return (
    <div className="min-h-screen text-zinc-100 font-sans flex flex-col">
      {/* Navbar Console */}
      <Header />

      {/* Main Dashboard Space */}
      <main className="flex-1 px-4 py-6 md:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6 animate-fadeIn">
        
        {/* Error notification bar if API is down */}
        {error && (
          <div className="bg-rose-500/10 border border-rose-500/25 p-4 rounded-xl text-xs text-rose-300 font-medium flex items-center gap-2.5" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Top Segment: Strategy Builder Grid */}
        <div>
          <StrategyBuilder
            currentStrategy={strategy}
            onChange={setStrategy}
            onRunBacktest={(latestStrat) => runBacktest(latestStrat)}
            isLoading={isLoading}
          />
        </div>

        {/* What a screen reader hears when a run starts and finishes (audit UX-12). The
            dashboard counts its numbers up, so the live region carries the final values. */}
        <p role="status" className="sr-only">
          {isLoading ? 'Running the backtest…' : result ? runSummary(result) : ''}
        </p>

        {/* Middle Segment: KPI Metrics Panel */}
        {result?.summary && (
          <div className="transition-all duration-300">
            <ResultsDashboard summary={result.summary} />
          </div>
        )}

        {/* Lower Grid: Charts / Logs & AI Space */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start mt-1">
          
          {/* Main Visual Workspace Area (Spans 3 Columns on desktop) */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            {/* Workspace tabs navigator: the full tab pattern, arrows move between the two */}
            <div className="flex border-b border-zinc-800/70" role="tablist" aria-label="Workspace" onKeyDown={onTabKey}>
              <button role="tab" id="tab-analytics" aria-controls="ws-panel" aria-selected={activeTab === 'analytics'} tabIndex={activeTab === 'analytics' ? 0 : -1} onClick={() => setActiveTab('analytics')} className="ttab">
                <LineChart className="h-3.5 w-3.5" /> Backtest analytics
              </button>
              <button role="tab" id="tab-espn" aria-controls="ws-panel" aria-selected={activeTab === 'espn'} tabIndex={activeTab === 'espn' ? 0 : -1} onClick={() => setActiveTab('espn')} className="ttab">
                <Table className="h-3.5 w-3.5" /> Live ESPN scoreboard
                <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-px font-mono text-[9px] font-medium uppercase tracking-wider text-emerald-400">Live</span>
              </button>
            </div>

            <div role="tabpanel" id="ws-panel" aria-labelledby={`tab-${activeTab}`}>
            {activeTab === 'analytics' ? (
              <div className="flex flex-col gap-6 animate-fadeIn">
                <Suspense fallback={<div className="panel h-[350px]" aria-hidden="true" />}>
                  <ProfitChart data={result?.profitHistory || []} />
                </Suspense>
                {result?.fan && (
                  <Suspense fallback={null}>
                    <PathVariance fan={result.fan} walkForward={result.walkForward} />
                  </Suspense>
                )}
                
                {/* Detailed Table */}
                {result?.gamesPreview && (
                  <GamesTable
                    games={result.gamesPreview}
                    totalGames={result.totalGames}
                    previewLimit={result.previewLimit}
                    onDownloadCsv={downloadCsv}
                    onDownloadStrategy={downloadStrategy}
                  />
                )}
              </div>
            ) : (
              <div className="animate-fadeIn">
                <EspnFeed currentStrategy={strategy} />
              </div>
            )}
            </div>
          </div>

          {/* AI Advisor Space (Spans 2 Columns on desktop). On a phone it comes before the
              chart and the game log, which otherwise pushed it thousands of pixels down (audit UX-06). */}
          <div className="max-lg:order-first lg:col-span-2">
            <AiAdvisor
              currentStrategy={strategy}
              lastRun={result && JSON.stringify(resultStrategy) === JSON.stringify(strategy) ? result.summary : undefined}
              onApplyTemplate={handleApplyTemplate}
            />
          </div>

        </div>

        {/* Knowledge documentation footnotes */}
        <footer className="border-t border-zinc-800/60 mt-12 pt-6 pb-2 text-center text-zinc-500 text-[11px] leading-relaxed">
          <div className="flex justify-center items-center gap-1.5 text-sky-400 hover:text-sky-300 mb-1">
            <BookOpen className="w-3.5 h-3.5" />
            <span className="font-semibold">About this simulation</span>
          </div>
          <p>
            Games are <strong>simulated</strong>, not historical. Team strength follows era ratings that
            approximate real 2000&ndash;2025 standings, and every line is priced off the same distribution the
            scores are drawn from &mdash; so the book&rsquo;s hold is the only edge in the data. Strategies that
            look profitable here are noise, which is rather the point.
          </p>
          <p className="mt-1">
            Sports Betting Backtest Simulator © {new Date().getFullYear()} • Custom Analytical Sandbox Engine. Always gamble responsibly.
          </p>
        </footer>
      </main>
      <SiteFooter />
    </div>
  );
}
