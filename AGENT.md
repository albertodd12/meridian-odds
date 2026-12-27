# AGENT.md — meridian-odds

Entry for make.fun predicted-predictions-week-01: a live prediction
market paper-trading bot on predicted.gg, 2026-12-26T23:47Z to
2027-01-02T23:47Z, scored by annualized MPPM(gamma = 10) over the
eight UTC daily splits.

- Sandbox entrypoint `main.py` (Python 3.13, stdlib only) copies
  `PREDICTED.json` to `/output/PREDICTED.json`. The sandbox has no
  network and no environment secrets; never commit keys.
- `node/bind.mjs` places the far-below-touch BTC-USD resting limit
  order carrying the deterministic `mf1:<base32>` nonce and writes
  `PREDICTED.json` with the signed receipt.
- `node/bot.mjs` is the live bot: diversified favorite harvesting
  (band 0.86–0.975, ~2.2% per contract, cluster caps, ~48% invested
  cap), take profit 0.99, stop 9c under entry, red-split and
  final-12h buy halts, every race order tagged `mf1.<commit8>.<n>`,
  asset_class "prediction".
- Env for the live bot: `CT_API_KEY`, `RACE_COMMIT8` (required);
  `BOT_STATE`, `BOT_LOG`, `TICK_SEC` optional. See STRATEGY.md.
