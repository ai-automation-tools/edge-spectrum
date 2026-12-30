export type SportType = 'NFL' | 'NBA' | 'MLB' | 'NHL';

export interface Game {
  id: string;
  sport: SportType;
  season: number;
  date: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  homeSpread: number; // e.g., -3.5 means home is favored by 3.5 points
  overUnder: number;  // Over/under threshold, e.g., 47.5
  homeMoneyline: number; // American odds format, e.g., -150 or +130
  awayMoneyline: number;
  homeSpreadOdds: number;  // Price on each side of the spread. Books move the
  awaySpreadOdds: number;  // juice when a line sits off the true 50/50 point.
  overOdds: number;        // Same for the total.
  underOdds: number;
  homeWinStreak: number;    // Number of consecutive prior wins of the home team
  awayWinStreak: number;    // Number of consecutive prior wins of the away team
  homeRestDays: number;     // Days since last game
  awayRestDays: number;     // Days since last game
}

export type BetType = 'moneyline' | 'spread' | 'totals';

export type SideSelectionType =
  | 'favorites'
  | 'underdogs'
  | 'home'
  | 'away'
  | 'home_favorites'
  | 'away_favorites'
  | 'home_underdogs'
  | 'away_underdogs'
  | 'after_win'
  | 'after_loss'
  | 'hot_streak'
  | 'cold_streak'
  | 'rest_advantage'
  | 'rest_disadvantage'
  | 'over'
  | 'under';

export interface Strategy {
  id?: string;
  sport: SportType;
  startYear: number;
  endYear: number;
  betType: BetType;
  sideSelection: SideSelectionType;
  oddsMin?: number;       // e.g., -150 or decimal odds parameters normalized
  oddsMax?: number;
  spreadMin?: number;
  spreadMax?: number;
  totalMin?: number;
  totalMax?: number;
  streakFilter: 'any' | 'after_win' | 'after_loss' | 'hot_streak_3plus' | 'cold_streak_3plus';
  unitSize: number;       // Amount per bet, in $
  startingBankroll: number; // Starting balance, in $
}

export interface SimulatedBetGame {
  id: string;
  date: string;
  matchup: string;
  sport: SportType;
  season: number;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  homeSpread: number;
  overUnder: number;
  homeMoneyline: number;
  awayMoneyline: number;
  betPlaced: string;    // Text descriptive, e.g. "Chiefs Moneyline (-140)"
  oddsDecimal: number;  // Decimals make math simple
  stake: number;
  returnVal: number;
  netResult: number;    // stakeholder net, e.g. -100 or +150
  bankroll: number;     // the bankroll after this wager settles
  status: 'win' | 'loss' | 'push';
}

export interface BacktestSummary {
  sport: SportType;
  startYear: number;
  endYear: number;
  totalBets: number;
  wonBets: number;
  lostBets: number;
  pushedBets: number;
  winRate: number;
  totalWagered: number;
  totalReturn: number;
  netProfit: number;
  roi: number;
  avgOdds: number;
  maxDrawdown: number;
  maxDrawdownPercent: number;
  kellyPercentage: number; // Kelly criterion suggestion
  finalBankroll: number;
  // Hit-rate inference over decided (non-push) wagers — see src/stats.ts.
  breakevenWinRate: number; // %, the win rate these realised prices need to break even
  winRateLow: number;       // %, 95% Wilson interval on winRate
  winRateHigh: number;
  pValue: number;           // one-tailed, H0: true win rate ≤ breakeven
  /** Set when the bankroll could no longer cover a stake: wagers placed before the run stopped, and the date it stopped. */
  bustedAtBet?: number;
  bustedOn?: string;
}

export interface ProfitHistoryPoint {
  index: number; // the wager's number in the run; a long run ships a thinned curve, so these can skip
  date: string;
  netProfit: number;
  cumulativeProfit: number;
  currentBankroll: number;
}

import type { Fan, WalkForward } from './monteCarlo';

export interface BacktestResponse {
  summary: BacktestSummary;
  profitHistory: ProfitHistoryPoint[];
  /** 1,000 bootstrap resamples of the run's wagers: percentile paths and the share that bust (roadmap 4.2). */
  fan: Fan;
  /** The run split by season, earlier ~60% in sample, the rest out of sample (roadmap 4.3); null under two seasons. */
  walkForward: WalkForward | null;
  /**
   * The tail of the wager ledger, at most `previewLimit` entries. Named for
   * what it is: the engine truncates this for payload size while `summary` is
   * computed over all `totalGames` wagers and `profitHistory` spans them all,
   * thinned to `PROFIT_HISTORY_LIMIT` points on a long run. The full,
   * unsliced ledger is the game log's CSV download, replayed in the browser.
   */
  gamesPreview: SimulatedBetGame[];
  /** Cap applied to `gamesPreview` — `LEDGER_PREVIEW_LIMIT` in `dataGenerator.ts`. */
  previewLimit: number;
  /** Every wager the strategy placed, before truncation. */
  totalGames: number;
}

export interface StrategyTemplate {
  name: string;
  description: string;
  sport: SportType;
  betType: BetType;
  sideSelection: SideSelectionType;
  streakFilter: Strategy['streakFilter'];
  oddsMin?: number;
  oddsMax?: number;
  spreadMin?: number;
  spreadMax?: number;
  totalMin?: number;
  totalMax?: number;
}

export interface AdvisorResponse {
  analysis: string;
  suggestedTemplates?: StrategyTemplate[];
}

