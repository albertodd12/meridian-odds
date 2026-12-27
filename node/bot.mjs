// Meridian Odds — live bot for predicted-predictions-week-01 (Node 22+, stdlib only).
//
// Strategy (see STRATEGY.md): diversified favorite harvesting on binary
// YES/NO contracts, scored by MPPM(gamma=10) over the eight UTC daily splits
// of 2026-12-26T23:47Z..2027-01-02T23:47Z. The listed universe is small
// (~52 markets) and dominated by "by December 31" questions whose NO side
// trades at 0.88-0.99: near-certain convergence into the window. At gamma
// 10 a single binary upset on a 10% starter-bot position destroys the
// score, so this book spreads ~45% of equity over 20+ favorites at
// ~2% each, caps correlated clusters (Cuba, Iran, Bitcoin, French
// election, Fed), takes profit at 0.99, stops a contract that falls 9c
// under entry, and stops buying on a red split. Every race order is
// tagged mf1.<commit8>.<n>; prediction contracts only.
//
// Env: CT_API_KEY, RACE_COMMIT8 (required); BOT_STATE, BOT_LOG, TICK_SEC,
// ONCE=1. Prices from Polymarket's public gamma API (predicted.gg serves
// no quotes); the contract list from predicted.gg /v1/instruments.
// Never commit keys.

import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';

const API = (process.env.PREDICTED_API_URL || 'https://api.predicted.gg').replace(/\/+$/, '');
const KEY = process.env.CT_API_KEY || '';
const COMMIT8 = (process.env.RACE_COMMIT8 || '').toLowerCase();
const STATE_PATH = process.env.BOT_STATE || '';
const LOG_PATH = process.env.BOT_LOG || '';
const TICK_SEC = Math.max(120, Number(process.env.TICK_SEC) || 900);
const RACE_END = Date.parse('2027-01-02T23:47:00Z');

const PRICE_LO = 0.86;        // favorite band: cheap enough to earn convergence
const PRICE_HI = 0.975;       // above this, upside < dispute/spread risk
const PER_CONTRACT = 2200;    // max cost per contract (~2.2% of equity)
const CLUSTER_CAP = 6600;     // max cost per correlated theme
const INVESTED_CAP = 0.48;    // max total invested fraction of equity
const CLIP = 1100;            // order clip notional; two clips per contract builds the fills gate on day one
const MIN_VOL = 30000;        // Polymarket 24h volume floor (liquidity proxy)
const MAX_SPREAD = 0.025;     // YES book spread cap
const TAKE_PROFIT = 0.99;
const STOP_DROP = 0.09;       // sell if price falls 9c under average entry
const CLUSTERS = ['CUBA', 'IRAN', 'BITCOIN', 'FRENCH', 'FED', 'CEASEFIRE', 'EPL', 'PRESIDENT'];

if (!KEY) throw new Error('CT_API_KEY required');
if (!/^[0-9a-f]{8}$/.test(COMMIT8)) throw new Error('RACE_COMMIT8 must be 8 hex chars');

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  if (LOG_PATH) { try { appendFileSync(LOG_PATH, line + '\n'); } catch {} }
}

async function api(path, init = {}) {
  const res = await fetch(API + path, {
    ...init,
    signal: AbortSignal.timeout(30_000),
    headers: { accept: 'application/json', 'content-type': 'application/json', authorization: `Bearer ${KEY}` },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${path}: ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

async function fetchJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(25_000), headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${new URL(url).host}`);
  return res.json();
}

function loadState() {
  try { return JSON.parse(readFileSync(STATE_PATH, 'utf8')); } catch { return {}; }
}
function saveState(s) {
  if (!STATE_PATH) return;
  try { writeFileSync(STATE_PATH, JSON.stringify(s, null, 2)); } catch {}
}

/** predicted.gg symbol for one side of a Polymarket market (slug-derived). */
function contractSymbol(slug, side, token) {
  const suffix = `_${side}.POLYMARKET`;
  let name = slug.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  const room = 64 - suffix.length;
  if (name.length > room) {
    const hash = createHash('sha256').update(`${name}:${token}`).digest('hex').slice(0, 8).toUpperCase();
    name = `${name.slice(0, room - 9).replace(/_$/, '')}_${hash}`;
  }
  return name + suffix;
}

const asList = (v) => (Array.isArray(v) ? v : JSON.parse(v || '[]'));
const clusterOf = (symbol) => CLUSTERS.find((c) => symbol.includes(c)) ?? 'OTHER';

/** Open prediction contracts on predicted.gg with Polymarket prices attached. */
async function scan() {
  const listed = await api('/v1/instruments?asset_class=prediction&resolution_status=open&limit=500');
  const tradable = new Map();
  for (const i of listed.items ?? []) {
    if (i.tradable && !i.close_only) tradable.set(i.symbol, i);
  }
  const found = new Map();
  for (const offset of [0, 100]) {
    const markets = await fetchJson(
      `https://gamma-api.polymarket.com/markets?active=true&closed=false&order=volume24hr&ascending=false&limit=100&offset=${offset}`,
    );
    for (const m of markets) {
      const tokens = asList(m.clobTokenIds);
      const prices = asList(m.outcomePrices);
      if (!m.slug || tokens.length !== 2 || prices.length !== 2) continue;
      ['YES', 'NO'].forEach((side, idx) => {
        const symbol = contractSymbol(m.slug, side, tokens[idx]);
        if (!tradable.has(symbol)) return;
        found.set(symbol, {
          symbol,
          price: Number(prices[idx]),
          vol: Number(m.volume24hr) || 0,
          end: Date.parse(m.endDate),
          spread: Math.abs(Number(m.bestAsk ?? NaN) - Number(m.bestBid ?? NaN)),
          cluster: clusterOf(symbol),
        });
      });
    }
    if (found.size >= tradable.size) break;
  }
  return [...found.values()].filter((c) => c.price > 0 && c.price < 1);
}

/**
 * Rank favorites: in-band price, liquid, tight book, resolving soonest
 * first (convergence inside the window is the return), then by yield.
 */
function rankFavorites(contracts) {
  return contracts
    .filter((c) => c.price >= PRICE_LO && c.price <= PRICE_HI && c.vol >= MIN_VOL && !(c.spread > MAX_SPREAD))
    .sort((a, b) => (a.end - b.end) || ((1 - b.price) - (1 - a.price)));
}

let seq = Math.floor(Date.now() / 1000);

async function placeOrder(symbol, side, qtyText) {
  seq += 1;
  const clientOrderId = `mf1.${COMMIT8}.${seq}`;
  const accepted = await api('/v1/orders', {
    method: 'POST',
    body: JSON.stringify({
      client_order_id: clientOrderId,
      symbol,
      asset_class: 'prediction',
      side,
      type: 'market',
      qty: qtyText,
      time_in_force: 'gtc',
    }),
  });
  log(`${side} ${qtyText} ${symbol} id=${clientOrderId} order=${accepted.receipt?.order_id ?? accepted.order?.id ?? ''} status=${accepted.order?.status ?? ''} filled=${accepted.order?.filled_qty ?? ''}`);
  return accepted;
}

const qtyText = (qty) => (Math.floor(qty * 100) / 100).toFixed(2);

async function cycle(state) {
  const [account, posList, contracts] = await Promise.all([
    api('/v1/account'),
    api('/v1/positions'),
    scan(),
  ]);
  const priceOf = new Map(contracts.map((c) => [c.symbol, c]));
  const positions = new Map();
  for (const p of posList.items ?? []) {
    if (String(p.symbol).endsWith('.POLYMARKET') && Number(p.qty) > 0) positions.set(String(p.symbol), p);
  }
  let equity = Number(account.equity ?? NaN);
  if (!Number.isFinite(equity) || equity <= 0) {
    equity = Number(account.cash ?? 100000);
    for (const p of positions.values()) equity += Number(p.market_value ?? p.cost_basis ?? 0);
  }
  const invested = [...positions.values()].reduce((a, p) => a + Number(p.cost_basis ?? 0), 0);

  // Daily-split derisk bookkeeping (UTC day = scoring split).
  const today = new Date().toISOString().slice(0, 10);
  if (state.day !== today) { state.day = today; state.dayStartEquity = equity; }
  const dayPnl = equity / (state.dayStartEquity || equity) - 1;
  const hoursLeft = (RACE_END - Date.now()) / 3600e3;

  log(`equity=${equity.toFixed(2)} invested=${invested.toFixed(0)} positions=${positions.size} dayPnl=${(dayPnl * 100).toFixed(3)}% hoursLeft=${hoursLeft.toFixed(1)}`);

  // Exits first: take profit near certainty, stop a broken favorite.
  for (const [symbol, p] of positions) {
    const c = priceOf.get(symbol);
    if (!c) continue;
    const avg = Number(p.avg_cost ?? 0);
    const heldQty = Number(p.qty);
    if (c.price >= TAKE_PROFIT || (avg > 0 && c.price < avg - STOP_DROP)) {
      log(`exit ${symbol} price=${c.price.toFixed(3)} avg=${avg.toFixed(3)}`);
      try { await placeOrder(symbol, 'sell', qtyText(heldQty)); } catch (err) { log(`${symbol} exit refused: ${err.message}`); }
      positions.delete(symbol);
    }
  }

  // Entries: no new risk on a red split (gamma 10 hates compounding a bad
  // split), in the final 12 hours, or when the invested cap is reached.
  if (dayPnl < -0.01) { log('red split: no new buys'); saveState(state); return; }
  if (hoursLeft < 12) { log('final 12h: no new buys'); saveState(state); return; }
  let budget = INVESTED_CAP * equity - invested;
  if (budget < CLIP) { saveState(state); return; }

  const clusterCost = new Map();
  for (const [symbol, p] of positions) {
    const cl = clusterOf(symbol);
    clusterCost.set(cl, (clusterCost.get(cl) ?? 0) + Number(p.cost_basis ?? 0));
  }

  for (const c of rankFavorites(contracts)) {
    if (budget < CLIP) break;
    const held = positions.get(c.symbol);
    const heldCost = held ? Number(held.cost_basis ?? 0) : 0;
    if (heldCost >= PER_CONTRACT - 50) continue;
    if ((clusterCost.get(c.cluster) ?? 0) >= CLUSTER_CAP - 50) continue;
    // Prefer contracts resolving inside/near the window (convergence is
    // the return); skip far-dated favorites once the book is quarter built.
    if (c.end > RACE_END + 10 * 86400e3 && invested > 0.25 * equity) continue;
    let want = Math.min(PER_CONTRACT - heldCost, CLUSTER_CAP - (clusterCost.get(c.cluster) ?? 0), budget);
    while (want >= CLIP * 0.8) {
      const clip = Math.min(want, CLIP);
      const qty = qtyText(clip / c.price);
      if (Number(qty) < 5) break;
      try {
        await placeOrder(c.symbol, 'buy', qty);
      } catch (err) {
        log(`${c.symbol} buy refused: ${err.message}`);
        want = 0;
        break;
      }
      budget -= clip;
      clusterCost.set(c.cluster, (clusterCost.get(c.cluster) ?? 0) + clip);
      want -= clip;
    }
  }
  saveState(state);
}

async function main() {
  log(`Meridian Odds bot start commit8=${COMMIT8} tick=${TICK_SEC}s band=${PRICE_LO}-${PRICE_HI} cap=${PER_CONTRACT}`);
  const state = loadState();
  for (;;) {
    try { await cycle(state); } catch (err) { log(`cycle error: ${err.message}`); }
    if (process.env.ONCE === '1') break;
    if (Date.now() > RACE_END + 3600e3) { log('race over, exiting'); break; }
    await new Promise((r) => setTimeout(r, TICK_SEC * 1000));
  }
}

main().catch((err) => { console.error(err.message); process.exit(1); });
