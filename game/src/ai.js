// ai.js — the rival kiln-master. Its next move is always telegraphed as an
// intent the player can read and counter: shield the Strike, race the Heal,
// save the big card for when it charges instead of guarding.

import { applyDamage, healFighter, pushLog } from './state.js';

export const INTENT_KINDS = {
  strike: { icon: '⚔', label: 'Strike', hint: 'shield up!' },
  heavy:  { icon: '🔥', label: 'Dragon Breath', hint: 'a huge hit — freeze or shield!' },
  guard:  { icon: '🛡', label: 'Glaze Guard', hint: 'it will shield — crack it or build up' },
  mend:   { icon: '✚', label: 'Mend', hint: 'it will heal — burst it down' },
  brand:  { icon: '◆', label: 'Ember Brand', hint: 'you will Burn — finish fast' },
  chill:  { icon: '▲', label: 'Ink Chill', hint: 'you lose 1 energy next round' },
};

/** Pick the rival's next intent from its temperament and the board. */
export function chooseIntent(state, random) {
  const { enemy, player, round } = state;
  const scale = state.difficulty.enemyDamageScale;
  const hurt = enemy.life <= enemy.maxLife * 0.35;
  const roll = random();
  const strike = (base) => ({ kind: 'strike', amount: Math.round(base * scale) });

  if (enemy.style === 'ruthless' && round % 3 === 0) {
    return { kind: 'heavy', amount: Math.round(17 * scale) };
  }
  if (hurt && roll < 0.45) return { kind: 'mend', amount: 8 + state.duelIndex * 2 };
  if (player.shield >= 8 && roll < 0.5) return { kind: 'brand', amount: 3 };
  if (enemy.style === 'cunning' && roll < 0.22) return { kind: 'chill', amount: 1 };
  if (enemy.style !== 'eager' && enemy.shield === 0 && roll < 0.38) {
    return { kind: 'guard', amount: 9 + state.duelIndex * 2 };
  }
  if (roll < 0.16) return { kind: 'brand', amount: 3 };
  return strike(9 + state.duelIndex * 3 + Math.floor(round / 3));
}

/** Human-readable intent line for the banner. */
export function describeIntent(intent) {
  const kind = INTENT_KINDS[intent.kind];
  const amount = intent.kind === 'chill' ? '' : ` ${intent.amount}`;
  return `Intent: ${kind.label}${amount} — ${kind.hint}`;
}

/**
 * Execute the telegraphed intent. Freeze halves an attack and is spent.
 * Returns effect notes so the renderer can float numbers and shake.
 */
export function executeIntent(state) {
  const { enemy, player, intent } = state;
  const notes = [];
  if (!intent) return notes;
  if (intent.kind === 'strike' || intent.kind === 'heavy') {
    let amount = intent.amount;
    if (enemy.frozen > 0) {
      amount = Math.ceil(amount / 2);
      enemy.frozen -= 1;
      notes.push({ target: 'enemy', text: 'Frozen! halved', kind: 'freeze' });
      pushLog(state, `Frozen ink halves the ${INTENT_KINDS[intent.kind].label} to ${amount}.`);
    }
    const { absorbed, through } = applyDamage(player, amount);
    notes.push({ target: 'player', text: through > 0 ? `-${through}` : 'Blocked!', kind: 'hurt', big: intent.kind === 'heavy' });
    pushLog(state, `${enemy.name} hits for ${amount}${absorbed ? ` (${absorbed} shielded)` : ''}.`);
  } else if (intent.kind === 'guard') {
    enemy.shield += intent.amount;
    notes.push({ target: 'enemy', text: `+${intent.amount}🛡`, kind: 'shield' });
    pushLog(state, `${enemy.name} glazes a guard: +${intent.amount} shield.`);
  } else if (intent.kind === 'mend') {
    const healed = healFighter(enemy, intent.amount);
    notes.push({ target: 'enemy', text: `+${healed}`, kind: 'heal' });
    pushLog(state, `${enemy.name} mends ${healed} life.`);
  } else if (intent.kind === 'brand') {
    player.burn += intent.amount;
    notes.push({ target: 'player', text: `Burn ${intent.amount}`, kind: 'burn' });
    pushLog(state, `${enemy.name} brands you: Burn ${intent.amount}.`);
  } else if (intent.kind === 'chill') {
    state.chilledNextRound = true;
    notes.push({ target: 'player', text: '-1 Energy', kind: 'freeze' });
    pushLog(state, `${enemy.name} chills your kiln: -1 energy next round.`);
  }
  state.enemyHandCount = 4 + Math.floor(Math.random() * 3);
  return notes;
}
