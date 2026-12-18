// state.js — match state and the rules that mutate it: fighters, energy,
// drawing, damage through shield, status ticks, seals and the Pact burst.

import { buildStartingDeck } from './cards.js';

export const DIFFICULTIES = {
  apprentice:  { label: 'Apprentice',  enemyLifeBonus: -8, enemyDamageScale: 0.8, playerLife: 44 },
  master:      { label: 'Master',      enemyLifeBonus: 0,  enemyDamageScale: 1.0, playerLife: 40 },
  grandmaster: { label: 'Grandmaster', enemyLifeBonus: 8,  enemyDamageScale: 1.25, playerLife: 40 },
};

// The ladder of three rival kiln-masters, each with a temperament.
export const RIVALS = [
  { name: 'Apprentice Lin 林', hanzi: '林', life: 38, style: 'eager',  taunt: 'My glaze is still wet — come on!' },
  { name: 'Master Shen 沈',    hanzi: '沈', life: 48, style: 'cunning', taunt: 'Read my intent. Then regret it.' },
  { name: 'Grandmaster Yao 姚', hanzi: '姚', life: 58, style: 'ruthless', taunt: 'The dragon kiln bows to no one.' },
];

export function makeFighter(name, maxLife) {
  return { name, life: maxLife, maxLife, shield: 0, burn: 0, poison: 0, frozen: 0 };
}

/** Fresh campaign: player, deck, and duel 1 waiting to start. */
export function createCampaign(difficultyKey, shuffle) {
  const difficulty = DIFFICULTIES[difficultyKey];
  return {
    difficultyKey, difficulty, shuffle,
    player: makeFighter('You', difficulty.playerLife),
    deck: buildStartingDeck(shuffle),
    discard: [], hand: [], enemyHandCount: 5,
    duelIndex: 0, round: 1, energy: 3, maxEnergy: 3,
    seals: 0, suitsPlayedThisRound: {}, enemy: null, intent: null,
    phase: 'title', log: [], stats: { cardsPlayed: 0, sealsStamped: 0, pactsFired: 0, damageDealt: 0 },
  };
}

/** Set up the next rival and deal opening hands. */
export function startDuel(state) {
  const rival = RIVALS[state.duelIndex];
  const life = rival.life + state.difficulty.enemyLifeBonus;
  state.enemy = { ...makeFighter(rival.name, life), style: rival.style, hanzi: rival.hanzi };
  state.round = 1;
  state.seals = 0;
  state.discard.push(...state.hand);
  state.hand = [];
  drawCards(state, 5);
  beginPlayerRound(state);
  pushLog(state, `${rival.name}: “${rival.taunt}”`);
}

/** Energy curve: 3, then 4 from round 4, then 5 from round 7. */
export function energyForRound(round) {
  return Math.min(3 + Math.floor((round - 1) / 3), 5);
}

export function beginPlayerRound(state) {
  state.maxEnergy = energyForRound(state.round);
  state.energy = state.maxEnergy;
  state.suitsPlayedThisRound = {};
  state.player.shield = 0; // shield is a one-round promise
}

export function drawCards(state, count) {
  for (let i = 0; i < count; i++) {
    if (state.hand.length >= 7) return;
    if (state.deck.length === 0) {
      state.deck = state.shuffle(state.discard);
      state.discard = [];
      if (state.deck.length === 0) return;
      pushLog(state, 'Discard reshuffled into the deck.');
    }
    state.hand.push(state.deck.pop());
  }
}

/** Damage eats shield first; returns the life actually lost. */
export function applyDamage(fighter, amount) {
  const absorbed = Math.min(fighter.shield, amount);
  fighter.shield -= absorbed;
  const through = amount - absorbed;
  fighter.life = Math.max(0, fighter.life - through);
  return { absorbed, through };
}

export function healFighter(fighter, amount) {
  const before = fighter.life;
  fighter.life = Math.min(fighter.maxLife, fighter.life + amount);
  return fighter.life - before;
}

/** Burn and poison tick at the start of the afflicted fighter's round. */
export function tickStatuses(state, fighter, label) {
  const events = [];
  if (fighter.burn > 0) {
    const { through } = applyDamage(fighter, fighter.burn);
    events.push(`${label} burns for ${through}.`);
    fighter.burn = Math.max(0, fighter.burn - 1);
  }
  if (fighter.poison > 0) {
    const { through } = applyDamage(fighter, fighter.poison);
    events.push(`${label} suffers ${through} poison.`);
    fighter.poison = Math.max(0, fighter.poison - 1);
  }
  events.forEach((line) => pushLog(state, line));
  return events;
}

/**
 * Register a played suit. The second card of a suit in one round stamps a
 * Seal; the third Seal fires the Pact. Returns what happened, for effects.
 */
export function registerSuitPlay(state, suit) {
  const count = (state.suitsPlayedThisRound[suit] || 0) + 1;
  state.suitsPlayedThisRound[suit] = count;
  if (count !== 2) return { stamped: false, pact: false };
  state.seals += 1;
  state.stats.sealsStamped += 1;
  applyDamage(state.enemy, 3);
  state.player.shield += 2;
  pushLog(state, `Seal stamped 印 (${state.seals}/3): 3 damage, +2 shield.`);
  if (state.seals < 3) return { stamped: true, pact: false };
  state.seals = 0;
  state.stats.pactsFired += 1;
  const { through } = applyDamage(state.enemy, 10);
  const healed = healFighter(state.player, 6);
  pushLog(state, `PACT BURST 契约爆发: ${through} damage, heal ${healed}!`);
  return { stamped: true, pact: true };
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.shift();
}
