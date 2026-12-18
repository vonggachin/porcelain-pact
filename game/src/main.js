// main.js — PORCELAIN PACT orchestration: screens, turn flow, playing cards,
// the rival's telegraphed turn, draft choices, victory/defeat, and the
// seeded screenshot scenes (?shot=battle|title|victory|defeat) that render
// real game states for the entry's screenshots.

import { makeCard, rollDraftChoices } from './cards.js';
import {
  createCampaign, startDuel, beginPlayerRound, drawCards, applyDamage,
  healFighter, tickStatuses, registerSuitPlay, pushLog, RIVALS,
} from './state.js';
import { chooseIntent, executeIntent } from './ai.js';
import { renderBattle, showScreen, cardElement, floatNumber, shakeStage, showPlayedCard, clearPlayedCard } from './render.js';
import { bindInput } from './input.js';
import { sounds, toggleMute } from './audio.js';

const $ = (id) => document.getElementById(id);

// Small seeded RNG so screenshot scenes and playtests are reproducible.
function mulberry32(seed) {
  return function next() {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const params = new URLSearchParams(location.search);
const random = params.has('seed') ? mulberry32(Number(params.get('seed'))) : Math.random;
const shuffle = (items) => {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
};

let difficultyKey = 'master';
let state = createCampaign(difficultyKey, shuffle);
let busy = false; // locks input while animations resolve

function refresh() {
  renderBattle(state, playCardAt);
}

function startCampaign() {
  state = createCampaign(difficultyKey, shuffle);
  state.phase = 'player';
  startDuel(state);
  state.intent = chooseIntent(state, random);
  showScreen('battleScreen');
  clearPlayedCard();
  refresh();
  sounds.drawCard();
}

/** Resolve one card's effects, with floaters and sound. */
function resolveCardEffects(card) {
  const notes = [];
  if (card.damage) {
    const hits = card.hits || 1;
    for (let i = 0; i < hits; i++) {
      let amount = card.damage;
      if (card.crack && state.enemy.shield > 0) amount += card.crack;
      const { through } = applyDamage(state.enemy, amount);
      state.stats.damageDealt += through;
      notes.push({ target: 'enemy', text: `-${through || amount}`, kind: 'hurt', big: amount >= 11 });
    }
  }
  if (card.burn) { state.enemy.burn += card.burn; notes.push({ target: 'enemy', text: `Burn ${card.burn}`, kind: 'burn' }); }
  if (card.poison) { state.enemy.poison += card.poison; notes.push({ target: 'enemy', text: `Poison ${card.poison}`, kind: 'poison' }); }
  if (card.freeze) { state.enemy.frozen += card.freeze; notes.push({ target: 'enemy', text: 'Frozen ❄', kind: 'freeze' }); }
  if (card.shield) { state.player.shield += card.shield; notes.push({ target: 'player', text: `+${card.shield}🛡`, kind: 'shield' }); sounds.shieldUp(); }
  if (card.heal) { const healed = healFighter(state.player, card.heal); notes.push({ target: 'player', text: `+${healed}`, kind: 'heal' }); sounds.heal(); }
  if (card.energy) { state.energy += card.energy; notes.push({ target: 'player', text: '+1 Energy', kind: 'shield' }); }
  if (card.draw) { drawCards(state, card.draw); sounds.drawCard(); }
  return notes;
}

function playCardAt(index) {
  if (busy || state.phase !== 'player') return;
  const card = state.hand[index];
  if (!card) return;
  if (card.cost > state.energy) {
    sounds.denied();
    pushLog(state, `Not enough energy for ${card.name} (cost ${card.cost}).`);
    refresh();
    return;
  }
  state.energy -= card.cost;
  state.hand.splice(index, 1);
  state.discard.push(card);
  state.stats.cardsPlayed += 1;
  sounds.playCard(card.suit);
  showPlayedCard(card);
  pushLog(state, `You play ${card.name}.`);
  const notes = resolveCardEffects(card);
  const seal = registerSuitPlay(state, card.suit);
  if (seal.stamped) { sounds.stampSeal(); notes.push({ target: 'enemy', text: '印 SEAL!', kind: 'seal' }); }
  if (seal.pact) { sounds.pactBurst(); shakeStage(true); notes.push({ target: 'enemy', text: 'PACT -10', kind: 'seal', big: true }); }
  notes.forEach((note, i) => setTimeout(() => {
    floatNumber(note.target, note.text, note.kind);
    if (note.big) { shakeStage(true); sounds.hurt(true); }
  }, i * 130));
  refresh();
  checkDuelEnd();
}

function checkDuelEnd() {
  if (state.enemy && state.enemy.life <= 0) {
    if (state.duelIndex >= RIVALS.length - 1) return endCampaign(true);
    return offerDraft();
  }
  if (state.player.life <= 0) return endCampaign(false);
  return false;
}

/** Between duels: mend, then draft 1 of 3 cards into the deck. */
function offerDraft() {
  state.phase = 'draft';
  healFighter(state.player, 12);
  $('draftTitle').textContent = `${state.enemy.name} bows. Choose a glaze.`;
  const box = $('draftChoices');
  box.innerHTML = '';
  for (const choice of rollDraftChoices(shuffle)) {
    box.appendChild(cardElement(choice, {
      playable: true,
      onClick: () => {
        state.deck.push(makeCard(choice.id));
        shuffle(state.deck);
        state.duelIndex += 1;
        state.phase = 'player';
        startDuel(state);
        state.intent = chooseIntent(state, random);
        showScreen('battleScreen');
        clearPlayedCard();
        refresh();
        sounds.heal();
      },
    }));
  }
  showScreen('draftScreen');
  sounds.victory();
}

function endCampaign(won) {
  state.phase = 'ended';
  $('endSeal').textContent = won ? '胜' : '败';
  $('endSeal').className = won ? 'victorySeal' : 'defeatSeal';
  $('endTitle').textContent = won ? 'VICTORY 胜利' : 'DEFEAT 败北';
  $('endBlurb').textContent = won
    ? 'Three kilns bow to your glaze. The Porcelain Pact is sealed in cobalt and gold.'
    : `${state.enemy.name} cracks your final vase. The kiln cools… fire it again.`;
  const s = state.stats;
  $('endStats').innerHTML =
    `<span>Cards played <b>${s.cardsPlayed}</b></span><span>Seals stamped <b>${s.sealsStamped}</b></span>` +
    `<span>Pacts fired <b>${s.pactsFired}</b></span><span>Damage dealt <b>${s.damageDealt}</b></span>` +
    `<span>Duels won <b>${won ? 3 : state.duelIndex}</b>/3</span>`;
  showScreen('endScreen');
  if (won) { sounds.victory(); shakeStage(false); } else sounds.defeat();
}

/** End turn: rival executes its telegraphed intent, statuses tick, new round. */
function endTurn() {
  if (busy || state.phase !== 'player') return;
  busy = true;
  state.phase = 'enemy';
  clearPlayedCard();
  refresh();
  sounds.enemyTurn();
  setTimeout(() => {
    const notes = executeIntent(state);
    notes.forEach((note, i) => setTimeout(() => {
      floatNumber(note.target, note.text, note.kind);
      if (note.big) { shakeStage(true); sounds.hurt(true); }
      else if (note.kind === 'hurt') sounds.hurt(false);
    }, i * 160));
    refresh();
    if (checkDuelEnd()) { busy = false; return; }
    setTimeout(() => {
      state.round += 1;
      tickStatuses(state, state.enemy, state.enemy.name);
      tickStatuses(state, state.player, 'You');
      if (checkDuelEnd()) { busy = false; return; }
      state.enemy.shield = 0;
      beginPlayerRound(state);
      if (state.chilledNextRound) {
        state.energy = Math.max(0, state.energy - 1);
        state.chilledNextRound = false;
      }
      drawCards(state, 2);
      state.intent = chooseIntent(state, random);
      state.phase = 'player';
      busy = false;
      refresh();
      sounds.drawCard();
    }, 650);
  }, 550);
}

// ---- Screenshot scenes: real states, seeded, for the entry's renders. ----
function stageScreenshotScene(kind) {
  document.body.classList.add('still-frame');
  state = createCampaign('master', shuffle);
  if (kind === 'title') { showScreen('titleScreen'); return; }
  state.phase = 'player';
  state.duelIndex = 1;
  startDuel(state);
  // A mid-duel moment: seals building, burn ticking, intent to counter.
  state.round = 4;
  state.player.life = 31; state.player.shield = 8; state.player.burn = 0;
  state.enemy.life = 27; state.enemy.shield = 5; state.enemy.burn = 3; state.enemy.frozen = 0;
  state.energy = 3; state.maxEnergy = 4; state.seals = 2;
  state.hand = ['celadonPhoenix', 'sealStrike', 'porcelainWall', 'frozenInk', 'gildedMend'].map(makeCard);
  state.enemyHandCount = 5;
  state.intent = { kind: 'strike', amount: 11 };
  state.log = [
    'Master Shen 沈: “Read my intent. Then regret it.”',
    'You play Ember Brand. Shen burns.',
    'Seal stamped 印 (2/3): 3 damage, +2 shield.',
    'Intent: Strike 11 — shield up, or freeze it!',
  ];
  showScreen('battleScreen');
  showPlayedCard(makeCard('emberBrand'));
  refresh();
  if (kind === 'victory' || kind === 'defeat') {
    state.duelIndex = kind === 'victory' ? 2 : 1;
    state.stats = { cardsPlayed: 23, sealsStamped: 6, pactsFired: 2, damageDealt: 118 };
    if (kind === 'defeat') state.player.life = 0;
    endCampaign(kind === 'victory');
  }
}

bindInput({
  onPickDifficulty: (key, btn) => {
    difficultyKey = key;
    document.querySelectorAll('.diffBtn').forEach((b) => b.classList.toggle('selected', b === btn));
    sounds.drawCard();
  },
  onStart: startCampaign,
  onBackToTitle: () => showScreen('titleScreen'),
  onEndTurn: endTurn,
  onPlayCard: playCardAt,
  onToggleHelp: () => $('helpOverlay').classList.toggle('hidden'),
  onCloseHelp: () => $('helpOverlay').classList.add('hidden'),
  onToggleMute: () => { $('muteBtn').textContent = toggleMute() ? 'Sound Off' : 'Sound On'; },
});

const shot = params.get('shot');
if (shot) stageScreenshotScene(shot);
else showScreen('titleScreen');

// Exposed for headless playtests; harmless in normal play.
window.porcelainPact = { getState: () => state, startCampaign, playCardAt, endTurn };
