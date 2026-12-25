/* A tiny poker game and a bot that learns it by playing itself.

   THE GAME (Leduc hold'em, a small poker used in research)
   Six cards: two Jacks, two Queens, two Kings. Both players put in 1 chip and get one card each.
   Round 1 of betting, with bets of 2. Then one card is turned face up for both. Round 2, with bets of 4.
   Each round allows one bet and one raise. A pair with the table card wins; otherwise the higher card; same card splits.
   Seat 0 speaks first in both rounds.

   THE LEARNING (Monte Carlo counterfactual regret minimisation, external sampling)
   For every situation it can be in, the bot keeps one "regret" number per move: how much better that move
   would have done than what it actually did, added up over every deal. It then plays each move in proportion
   to its positive regret. Nothing about good poker is written anywhere in this file. In a two-player game where
   one side's win is the other's loss, the average of all the strategies it has used heads towards perfect play. */
(function (root) {
'use strict';
const FOLD = 0, CALL = 1, RAISE = 2;           // CALL is also "check"; RAISE is also "bet"
const RANKS = ['Jack', 'Queen', 'King'], BET = [2, 4], MAX_RAISES = 2;

/* ---------- The betting tree. Cards are not in it: they pick which row of a node's table is used. ---------- */
const nodes = [];
let infosets = 0;
function act(round, story, hist, put, raises) {
  const seat = hist.length % 2, owed = put[1 - seat] - put[seat];
  const node = { kind: 'act', round, story, hist, seat, put, owed, moves: [], next: [null, null, null], base: infosets };
  infosets += round ? 9 : 3;
  nodes.push(node);
  if (owed) {
    node.moves.push(FOLD);
    node.next[FOLD] = { kind: 'fold', winner: 1 - seat, amount: put[seat], put };
  }
  node.moves.push(CALL);
  const level = put.slice(); level[seat] = put[1 - seat];
  const over = owed || hist.length;            // a call, or a second check, ends the round
  if (!over) node.next[CALL] = act(round, story, hist + 'c', level, raises);
  else if (round) node.next[CALL] = { kind: 'show', amount: level[0], put: level };
  else node.next[CALL] = { kind: 'card', put: level, next: act(1, hist + 'c', '', level, 0) };
  if (raises < MAX_RAISES) {
    node.moves.push(RAISE);
    const up = level.slice(); up[seat] += BET[round];
    node.next[RAISE] = act(round, story, hist + 'r', up, raises + 1);
  }
  return node;
}
const tree = act(0, '', '', [1, 1], 0);
const row = (node, own, pub) => (node.base + (node.round ? pub * 3 + own : own)) * 3;
const SIZE = infosets * 3;

/* Who wins a showdown: +1 a, -1 b, 0 split. */
function compare(a, b, pub) { return a === b ? 0 : a === pub ? 1 : b === pub ? -1 : a > b ? 1 : -1; }

/* ---------- Random numbers that can be repeated from a seed (mulberry32) ---------- */
function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* Three different cards out of six; card number / 2 is its rank. */
function deal(rnd) {
  const a = rnd() * 6 | 0; let b = rnd() * 5 | 0; if (b >= a) b++;
  const lo = Math.min(a, b), hi = Math.max(a, b);
  let c = rnd() * 4 | 0; if (c >= lo) c++; if (c >= hi) c++;
  return [a, b, c];
}

/* ---------- The learner ---------- */
class Learner {
  constructor(seed = 1, allow = () => true) {
    this.rnd = random(seed); this.regret = new Float64Array(SIZE); this.sum = new Float64Array(SIZE); this.deals = 0;
    this.allow = allow;                         // used only for the "never allowed to bluff" experiment
  }
  /* Play in proportion to positive regret; with none, every legal move equally often. */
  mix(node, at, own, pub, out) {
    let total = 0, n = 0;
    for (const m of node.moves) if (this.allow(node, own, pub, m)) { n++; total += Math.max(0, this.regret[at + m]); }
    for (const m of node.moves) out[m] = !this.allow(node, own, pub, m) ? 0 : total > 0 ? Math.max(0, this.regret[at + m]) / total : 1 / n;
  }
  /* Returns what the hand is worth to `me`. At my turns, try every move. At the other seat's turns, draw one move. */
  walk(node, me, cards) {
    if (node.kind === 'fold') return node.winner === me ? node.amount : -node.amount;
    if (node.kind === 'show') return node.amount * compare(cards[me], cards[1 - me], cards[2]);
    if (node.kind === 'card') return this.walk(node.next, me, cards);
    const own = cards[node.seat], pub = node.round ? cards[2] : null, at = row(node, own, pub), p = [0, 0, 0];
    this.mix(node, at, own, pub, p);
    if (node.seat !== me) {
      for (const m of node.moves) this.sum[at + m] += p[m];
      let x = this.rnd(), pick = -1;
      for (const m of node.moves) if (p[m] > 0) { pick = m; if ((x -= p[m]) < 0) break; }
      return this.walk(node.next[pick], me, cards);
    }
    const v = [0, 0, 0]; let mean = 0;
    for (const m of node.moves) if (this.allow(node, own, pub, m)) { v[m] = this.walk(node.next[m], me, cards); mean += p[m] * v[m]; }
    for (const m of node.moves) if (this.allow(node, own, pub, m)) this.regret[at + m] += v[m] - mean;
    return mean;
  }
  /* One deal: play it from each seat. */
  play(n = 1) {
    while (n--) {
      this.deals++;
      const cards = deal(this.rnd).map(c => c >> 1);
      this.walk(tree, 0, cards); this.walk(tree, 1, cards);
    }
  }
  /* The strategy to use: the average over all deals so far. */
  strategy() {
    const s = new Float64Array(SIZE);
    each((node, own, pub, at) => {
      const open = node.moves.filter(m => this.allow(node, own, pub, m));
      let total = 0; for (const m of open) total += this.sum[at + m];
      for (const m of open) s[at + m] = total > 0 ? this.sum[at + m] / total : 1 / open.length;   // never been here: no preference
    });
    return s;
  }
}

/* Visit every situation: fn(node, own card, table card or null, position of its three numbers). */
function each(fn) {
  for (const node of nodes) for (let pub = 0; pub < (node.round ? 3 : 1); pub++) for (let own = 0; own < 3; own++)
    fn(node, own, node.round ? pub : null, row(node, own, pub));
}
function fill(fn) {                              // build a strategy from a rule: fn(node, own, pub) gives [fold, call, raise]
  const s = new Float64Array(SIZE);
  each((node, own, pub, at) => {
    const p = fn(node, own, pub); let total = 0;
    for (const m of node.moves) total += p[m];
    for (const m of node.moves) s[at + m] = p[m] / total;
  });
  return s;
}
const uniform = () => fill(() => [1, 1, 1]);

/* ---------- Exact sums over every possible deal ---------- */
/* Before the table card: chance the other player holds each rank, given mine. */
const prior = own => [0, 1, 2].map(b => (2 - (b === own)) / 5);
/* Chance of each table card given both hands. */
const flop = (pub, a, b) => Math.max(0, 2 - (a === pub) - (b === pub)) / 4;

/* Value to `me` from this node on, weighted by how likely each hidden card is (`reach`).
   mine = my strategy, or null to always take the best move. best[at] collects the value of each move when asked for. */
function value(node, me, own, pub, reach, other, mine) {
  if (reach[0] + reach[1] + reach[2] === 0) return 0;
  if (node.kind === 'fold') return (reach[0] + reach[1] + reach[2]) * (node.winner === me ? node.amount : -node.amount);
  if (node.kind === 'show') return node.amount * (reach[0] * compare(own, 0, pub) + reach[1] * compare(own, 1, pub) + reach[2] * compare(own, 2, pub));
  if (node.kind === 'card') {
    let v = 0;
    for (let c = 0; c < 3; c++) v += value(node.next, me, own, c, reach.map((r, b) => r * flop(c, own, b)), other, mine);
    return v;
  }
  if (node.seat === me) {
    const at = row(node, own, pub); let best = -Infinity, mean = 0;
    for (const m of node.moves) {
      const p = mine ? mine[at + m] : 1;
      if (mine && !p) continue;
      const v = value(node.next[m], me, own, pub, reach, other, mine);
      mean += p * v; best = Math.max(best, v);
    }
    return mine ? mean : best;
  }
  let v = 0;
  for (const m of node.moves) v += value(node.next[m], me, own, pub, reach.map((r, b) => r * other[row(node, b, pub) + m]), other, mine);
  return v;
}
/* Average chips per hand in seat `me` against `other`; with no `mine`, for someone who always picks the best move. */
function worth(me, other, mine = null) {
  return [0, 1, 2].reduce((v, own) => v + value(tree, me, own, null, prior(own), other, mine) / 3, 0);
}
/* How beatable a strategy is: what the best possible opponent wins per hand, averaged over the two seats. Perfect play = 0. */
const beatable = s => (worth(0, s) + worth(1, s)) / 2;
/* Chips per hand A wins from B, averaged over the two seats. */
const versus = (a, b) => (worth(0, b, a) + worth(1, b, a)) / 2;

/* For one decision: what the other player may hold given everything they did, and what each move is worth
   on average (if I choose well from then on). path = the moves so far; pub = table card, if out. */
function judge(path, me, own, pub, other) {
  let node = tree, reach = prior(own);
  for (const m of path) {
    if (node.seat !== me) reach = reach.map((r, b) => r * other[row(node, b, node.round ? pub : null) + m]);
    node = node.next[m];
    if (node.kind === 'card') { reach = reach.map((r, b) => r * flop(pub, own, b)); node = node.next; }
  }
  const total = reach[0] + reach[1] + reach[2], worthOf = [null, null, null];
  for (const m of node.moves) worthOf[m] = value(node.next[m], me, own, node.round ? pub : null, reach, other, null) / total;
  const best = Math.max(...node.moves.map(m => worthOf[m]));
  return { node, holds: reach.map(r => r / total), worthOf, best };
}

/* A bluff here means betting or raising with a hand that cannot win if both cards are shown (it can only tie at best):
   a Jack, or a Queen when the table card is a Jack. */
function hopeless(own, pub) { return pub === null || pub !== 0 ? own === 0 : own === 1; }
/* When the strategy plays itself: how often things happen. Returns the share of chances to bet or raise with a
   hopeless hand that it takes, and the share of bets faced with a hopeless hand that it folds. */
function habits(s) {
  let chance = 0, bluff = 0, faced = 0, fold = 0;
  const go = (node, a, b, pub, w) => {
    if (w === 0 || node.kind === 'fold' || node.kind === 'show') return;
    if (node.kind === 'card') { for (let c = 0; c < 3; c++) go(node.next, a, b, c, w * flop(c, a, b)); return; }
    const own = node.seat ? b : a, at = row(node, own, pub);
    if (hopeless(own, pub)) {
      if (node.next[RAISE]) { chance += w; bluff += w * s[at + RAISE]; }
      if (node.owed) { faced += w; fold += w * s[at + FOLD]; }
    }
    for (const m of node.moves) go(node.next[m], a, b, pub, w * s[at + m]);
  };
  for (let a = 0; a < 3; a++) prior(a).forEach((p, b) => go(tree, a, b, null, p / 3));
  return { bluff: bluff / chance, fold: fold / faced };
}

const api = { FOLD, CALL, RAISE, RANKS, BET, tree, nodes, row, SIZE, infosets, compare, random, deal, Learner, each, fill, uniform, worth, beatable, versus, judge, hopeless, habits, prior, flop };
if (typeof module !== 'undefined') module.exports = api; else root.Poker = api;
})(typeof self !== 'undefined' ? self : this);
