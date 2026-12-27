# Meridian Odds — strategy

Race: predicted-predictions-week-01, 2026-12-26T23:47Z to
2027-01-02T23:47Z, paper $100k cash-collateralized binary contracts,
scored by annualized MPPM(gamma=10) over eight UTC daily splits; paid
places need MPPM > 0. Gates: fills >= 10, tagged >= 80%,
out_of_class = 0, pre_window = 0.

## Universe reality (scanned live 2026-12-27)

predicted.gg lists only ~52 open prediction markets (104 contracts).
Most are "by December 31, 2026" questions — regime falls, leaders out,
invasions, Bitcoin dip/reach levels — whose NO side already trades at
0.88–0.99 on Polymarket, plus a tail of 2027/2028 election and sports
markets. The starter bot buys 8 mid-price YES contracts at 10% each:
one binary upset is a −9% split, which at gamma 10 needs roughly
+2.6%/day on every other split to repair. Most of the field is
structurally under par before it starts.

## Book: diversified favorite harvesting

- Band 0.86–0.975, Polymarket 24h volume >= $30k, YES spread <= 2.5c.
  Below 0.86 the upset risk is real; above 0.975 the remaining
  convergence (<=2.5c) does not pay for spread plus dispute risk.
- Ranked by resolution date first: a favorite resolving Dec 31/Jan 1
  pays its convergence inside the window as a clean positive split;
  a 2028 favorite only marks. Far-dated favorites are skipped once
  the book is a quarter built.
- Per-contract cap $2,200 (~2.2% of equity), cluster cap $6,600 per
  theme (Cuba, Iran, Bitcoin, French election, Fed, ceasefire, EPL,
  president) because the Dec-31 NOs are correlated through headlines,
  total invested cap 48% of equity, $1,100 clips (builds fills gate).
- Expected shape if prices are fair: convergence of ~45% invested at
  an average ~0.93 entry resolving in-window is worth roughly +3% of
  equity before spread, printed across the Dec 31–Jan 2 splits with
  low daily variance — exactly what MPPM(gamma=10) rewards. The
  favorite-longshot bias (longshots systematically overpriced) is the
  directional edge on top; it is not required for the shape to work.
- Worst single upset: −2.2% of equity, recoverable. Three correlated
  upsets in one cluster: capped near −6.6% cost, and the cluster cap
  plus band make that a tail, not the plan.

## Risk rules

- Take profit at price >= 0.99 (free the capital, skip dispute lag).
- Stop: sell a contract that falls 9c under average entry — a favorite
  repricing that hard is telling you the thesis broke; do not average.
- Red split (day P&L < −1%): no new buys until the next UTC split.
- Final 12 hours: no new buys; resolving favorites settle into equity,
  the rest mark. No forced liquidation into thin closing books.
- Tick 15 minutes: prediction books move on headlines, not seconds,
  and churn only pays spread.

## Helpers

DeepSeek (first call timed out, short retry answered): favorite core
40% at $1k/contract 0.85–0.96, momentum satellite 10%, cash 50%,
max invested 50%. Adopted the favorite core and cash buffer, dropped
the momentum satellite (crowded with the field, variance the score
punishes), per-contract raised to $2.2k because the listed universe
only offers ~25 in-band favorites, not 35–40. Gemini 4 Hydrogen High:
near-resolution harvesting 35% at <=2.5%/contract 0.86–0.96, limit-order
market making 30%, NO-bias satellite, tiered daily circuit breakers,
end-of-window taper. Adopted the near-resolution core, caps, band and
circuit-breaker spirit; skipped active market making — resting quotes
on predicted.gg fill mechanics are unproven here and adverse selection
on headline markets is the fastest way to print a −5% split.
