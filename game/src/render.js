// render.js — painting the table: porcelain card faces with hand-drawn SVG
// motifs, fighter panels, intent banner, seal pips, log and floating numbers.

import { SUITS, cardHeadlineValue } from './cards.js';
import { INTENT_KINDS, describeIntent } from './ai.js';

const $ = (id) => document.getElementById(id);

/** Small original SVG motif per card, drawn in the suit colour. */
function motifSvg(card) {
  const c = SUITS[card.suit].color;
  const motifs = {
    shard: `<path d="M50 12 L78 78 L22 78 Z" fill="none" stroke="${c}" stroke-width="5"/><path d="M50 12 L50 78 M35 48 L66 48" stroke="${c}" stroke-width="3"/>`,
    wall: `<rect x="18" y="26" width="64" height="48" fill="none" stroke="${c}" stroke-width="5"/><path d="M18 42 H82 M18 58 H82 M42 26 V42 M62 42 V58 M42 58 V74" stroke="${c}" stroke-width="3"/>`,
    bloom: `<circle cx="50" cy="50" r="10" fill="${c}"/>${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="50" cy="26" rx="9" ry="16" fill="none" stroke="${c}" stroke-width="4" transform="rotate(${a} 50 50)"/>`).join('')}`,
    river: `<path d="M8 34 Q30 18 50 34 T92 34 M8 54 Q30 38 50 54 T92 54 M8 74 Q30 58 50 74 T92 74" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
    phoenix: `<path d="M50 84 Q20 60 26 24 Q40 44 50 40 Q60 44 74 24 Q80 60 50 84Z" fill="none" stroke="${c}" stroke-width="5"/><circle cx="50" cy="30" r="7" fill="${c}"/>`,
    seal: `<rect x="26" y="20" width="48" height="60" rx="6" fill="${c}"/><text x="50" y="64" font-size="36" text-anchor="middle" fill="#fff8ec" font-family="serif">印</text>`,
    ember: `<path d="M50 10 Q74 40 66 64 Q60 84 50 84 Q40 84 34 64 Q26 40 50 10Z" fill="none" stroke="${c}" stroke-width="5"/><path d="M50 44 Q62 58 56 72 Q50 80 44 72 Q38 58 50 44Z" fill="${c}"/>`,
    edict: `<rect x="30" y="14" width="40" height="72" fill="none" stroke="${c}" stroke-width="5"/><path d="M40 30 H60 M40 46 H60 M40 62 H54" stroke="${c}" stroke-width="4"/>`,
    heart: `<circle cx="50" cy="52" r="30" fill="none" stroke="${c}" stroke-width="5"/><path d="M50 34 Q64 52 56 66 Q50 72 44 66 Q36 52 50 34Z" fill="${c}"/>`,
    dart: `<path d="M16 84 L78 22 M78 22 L58 26 M78 22 L74 42" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="26" cy="74" r="7" fill="${c}"/>`,
    frost: `<path d="M50 10 V90 M16 30 L84 70 M84 30 L16 70 M50 10 L40 24 M50 10 L60 24 M50 90 L40 76 M50 90 L60 76" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
    veil: `<path d="M20 84 Q14 40 50 16 Q86 40 80 84 Q65 70 50 84 Q35 70 20 84Z" fill="none" stroke="${c}" stroke-width="5"/>`,
    wash: `<path d="M14 26 Q50 8 86 26 Q78 58 50 86 Q22 58 14 26Z" fill="${c}" opacity="0.85"/><circle cx="38" cy="40" r="6" fill="#f4efe2"/>`,
    mend: `<path d="M34 22 H66 L60 44 Q76 56 68 76 Q50 88 32 76 Q24 56 40 44Z" fill="none" stroke="${c}" stroke-width="5"/><path d="M50 52 V70 M41 61 H59" stroke="${c}" stroke-width="5"/>`,
    leaf: `<path d="M50 88 Q16 60 24 18 Q66 22 80 14 Q84 62 50 88Z" fill="none" stroke="${c}" stroke-width="5"/><path d="M50 88 Q54 50 76 22" stroke="${c}" stroke-width="3" fill="none"/>`,
    vases: `<path d="M30 20 H44 L40 40 Q50 50 42 72 Q37 82 30 72 Q22 50 34 40Z M58 20 H72 L68 40 Q78 50 70 72 Q65 82 58 72 Q50 50 62 40Z" fill="none" stroke="${c}" stroke-width="4"/>`,
    renewal: `<path d="M78 38 A30 30 0 1 0 84 62 M84 30 V48 H66" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`,
    dragon: `<path d="M18 74 Q10 40 40 34 Q66 28 62 52 Q58 70 76 62 L88 44 M76 62 L88 70" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><circle cx="82" cy="40" r="6" fill="${c}"/>`,
  };
  return `<svg viewBox="0 0 100 100" class="cardMotif" aria-hidden="true">${motifs[card.motif] || motifs.shard}</svg>`;
}

/** One porcelain card face. `playable` cards glow; key hint shows 1-7. */
export function cardElement(card, { playable = false, keyHint = null, onClick = null } = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement(onClick ? 'button' : 'div');
  el.className = `card suit-${card.suit}${playable ? ' playable' : ' unplayable'}`;
  el.style.setProperty('--suit', suit.color);
  el.style.setProperty('--suit-soft', suit.soft);
  el.innerHTML = `
    <span class="cardCost" title="Energy cost">${card.cost}</span>
    <span class="cardSuitMark" title="${suit.name} ${suit.hanzi}">${suit.glyph}</span>
    <span class="cardName">${card.name}</span>
    <span class="cardArt">${motifSvg(card)}<span class="cardHanzi">${suit.hanzi}</span></span>
    <span class="cardValue">${cardHeadlineValue(card)}</span>
    <span class="cardText">${card.text}</span>
    <span class="cardSuitLine">${suit.glyph} ${suit.name} ${suit.hanzi}</span>
    ${keyHint ? `<span class="cardKey">${keyHint}</span>` : ''}`;
  if (onClick) el.addEventListener('click', onClick);
  return el;
}

/** Face-down rival card back: blue-and-white lattice with a seal. */
function cardBackElement() {
  const el = document.createElement('div');
  el.className = 'cardBack';
  el.innerHTML = '<span class="cardBackSeal">契</span>';
  return el;
}

function statusChips(fighter) {
  const chips = [];
  if (fighter.shield > 0) chips.push(`<span class="chip shieldChip">🛡 ${fighter.shield}</span>`);
  if (fighter.burn > 0) chips.push(`<span class="chip burnChip">🔥 Burn ${fighter.burn}</span>`);
  if (fighter.poison > 0) chips.push(`<span class="chip poisonChip">☠ Poison ${fighter.poison}</span>`);
  if (fighter.frozen > 0) chips.push(`<span class="chip freezeChip">❄ Frozen</span>`);
  return chips.join('') || '<span class="chip calmChip">no status</span>';
}

function paintFighter(prefix, fighter) {
  $(`${prefix}HpFill`).style.width = `${Math.max(0, (fighter.life / fighter.maxLife) * 100)}%`;
  $(`${prefix}HpText`).textContent = `${fighter.life} / ${fighter.maxLife}`;
  $(`${prefix}Status`).innerHTML = statusChips(fighter);
}

/** Repaint the whole battle screen from state. */
export function renderBattle(state, onPlayCard) {
  $('enemyName').textContent = state.enemy.name;
  $('enemyMedallion').textContent = state.enemy.hanzi;
  $('roundBadge').textContent = `Duel ${state.duelIndex + 1} of 3 · Round ${state.round}`;
  paintFighter('enemy', state.enemy);
  paintFighter('player', state.player);
  $('deckCounts').textContent = `Deck ${state.deck.length} · Disc ${state.discard.length}`;

  const intent = state.intent;
  $('intentIcon').textContent = intent ? INTENT_KINDS[intent.kind].icon : '…';
  $('intentText').textContent = intent ? describeIntent(intent) : 'Intent: thinking…';
  $('intentBanner').classList.toggle('dangerIntent', !!intent && (intent.kind === 'heavy' || intent.kind === 'strike'));

  const enemyHand = $('enemyHand');
  enemyHand.innerHTML = '';
  for (let i = 0; i < state.enemyHandCount; i++) enemyHand.appendChild(cardBackElement());

  const orbs = $('energyOrbs');
  orbs.innerHTML = '';
  for (let i = 0; i < state.maxEnergy; i++) {
    const orb = document.createElement('span');
    orb.className = `energyOrb${i < state.energy ? ' full' : ' spent'}`;
    orb.textContent = '◆';
    orbs.appendChild(orb);
  }
  orbs.title = `Energy ${state.energy}/${state.maxEnergy}`;

  for (let i = 0; i < 3; i++) $(`sealPip${i}`).classList.toggle('stamped', i < state.seals);
  $('sealHint').textContent = state.seals === 2 ? 'one more Seal fires the PACT!' : 'play 2 of a suit to stamp';

  const hand = $('playerHand');
  hand.innerHTML = '';
  state.hand.forEach((card, index) => {
    const playable = state.phase === 'player' && card.cost <= state.energy;
    const el = cardElement(card, {
      playable, keyHint: index + 1,
      onClick: () => onPlayCard(index),
    });
    el.style.setProperty('--fan', `${(index - (state.hand.length - 1) / 2) * 2.2}deg`);
    el.style.animationDelay = `${index * 70}ms`;
    hand.appendChild(el);
  });

  $('battleLog').innerHTML = state.log.slice(-4).map((line) => `<div>${line}</div>`).join('');
  $('endTurnBtn').disabled = state.phase !== 'player';
}

/** Show one screen, hide the rest. */
export function showScreen(name) {
  for (const id of ['titleScreen', 'battleScreen', 'draftScreen', 'endScreen']) {
    $(id).classList.toggle('hidden', id !== name);
  }
}

/** Floating combat number over a fighter panel. */
export function floatNumber(target, text, kind = 'hurt') {
  const anchor = target === 'enemy' ? $('enemyPanel') : $('playerPanel');
  const el = document.createElement('div');
  el.className = `floater floater-${kind}`;
  el.textContent = text;
  el.style.left = `${38 + Math.random() * 24}%`;
  anchor.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

/** Screen shake for heavy hits and the Pact. */
export function shakeStage(big = false) {
  const stage = $('stage');
  stage.classList.remove('shake', 'shakeBig');
  void stage.offsetWidth; // restart the animation
  stage.classList.add(big ? 'shakeBig' : 'shake');
}

/** The just-played card, snapped into the centre slot. */
export function showPlayedCard(card) {
  const slot = $('playedSlot');
  slot.innerHTML = '';
  const el = cardElement(card, { playable: true });
  el.classList.add('playedCard');
  slot.appendChild(el);
}

export function clearPlayedCard() {
  $('playedSlot').innerHTML = '';
}
