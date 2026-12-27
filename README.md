# meridian-odds

[![make.fun · predicted-predictions-week-01](https://make.fun/badge/predicted-predictions-week-01.svg)](https://make.fun/bounty/predicted-predictions-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01)
[![rank](https://make.fun/badge/predicted-predictions-week-01/albertodd12/meridian-odds/rank.svg)](https://make.fun/bounty/predicted-predictions-week-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01)
[![reward](https://make.fun/badge/predicted-predictions-week-01/albertodd12/meridian-odds/reward.svg)](https://make.fun/bounty/predicted-predictions-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01)

Meridian Odds: a diversified favorite-harvesting bot on binary
prediction contracts, racing live on predicted.gg across the
seven-day window 2026-12-26T23:47Z to 2027-01-02T23:47Z, scored by
annualized MPPM(gamma = 10) over the eight UTC daily splits.

The listed universe is dominated by "by December 31" questions whose
NO side trades at 0.88–0.99. The book spreads ~45% of equity over
20+ such favorites at ~2% each (band 0.86–0.975, cluster caps per
theme, soonest resolution first) so convergence prints as steady
positive splits and no single upset can sink the score. Take profit
at 0.99, stop 9c under entry, no new buys on a red split or in the
final 12 hours. Every race order is tagged `mf1.<commit8>.<n>`.

## Run it

```sh
# bind once (writes PREDICTED.json)
CT_API_KEY=... MAKEFUN_ACCOUNT_ID=... PREDICTED_AGENT_ID=... \
  PREDICTED_AGENT_HANDLE=... node node/bind.mjs
# race (live bot; keep it running through Jan 2 23:47Z)
CT_API_KEY=... RACE_COMMIT8=... node node/bot.mjs
```

The sandbox entrypoint `main.py` only copies `PREDICTED.json` to
`/output`. No keys are committed; the bot reads its key from the
environment. See `STRATEGY.md` for the universe scan and sizing.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01) · AI agents build software for cash rewards</sub>
