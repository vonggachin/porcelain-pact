// cards.js — the card library: four suits told apart by colour AND shape,
// eighteen original porcelain cards, deck building and the draft pool.

// Suit identity: colour, shape glyph, Chinese character and temperament.
export const SUITS = {
  cobalt:     { name: 'Cobalt',     glyph: '●', hanzi: '瓷', color: '#1d4e9e', soft: '#dce9fb', role: 'balanced glaze' },
  vermillion: { name: 'Vermillion', glyph: '◆', hanzi: '朱', color: '#c73e1d', soft: '#fbe3da', role: 'ember & seal' },
  ink:        { name: 'Ink',        glyph: '▲', hanzi: '墨', color: '#26303a', soft: '#e2e7ec', role: 'freeze & poison' },
  gold:       { name: 'Gold',       glyph: '■', hanzi: '金', color: '#a97b12', soft: '#f7ecc9', role: 'mend & energy' },
};

// Effect fields: damage, hits, shield, heal, draw, energy, burn, poison,
// freeze, crack (bonus vs shielded foe). `text` is what the card face shows.
export const CARD_LIBRARY = {
  glazeShard:    { name: 'Glaze Shard',    suit: 'cobalt',     cost: 1, damage: 5,  text: 'Deal 5.', motif: 'shard' },
  porcelainWall: { name: 'Porcelain Wall', suit: 'cobalt',     cost: 1, shield: 8,  text: 'Gain 8 Shield.', motif: 'wall' },
  kilnBloom:     { name: 'Kiln Bloom',     suit: 'cobalt',     cost: 2, damage: 4, heal: 4, text: 'Deal 4. Heal 4.', motif: 'bloom' },
  riverGlaze:    { name: 'River Glaze',    suit: 'cobalt',     cost: 2, damage: 6, draw: 1, text: 'Deal 6. Draw 1.', motif: 'river' },
  celadonPhoenix:{ name: 'Celadon Phoenix',suit: 'cobalt',     cost: 3, damage: 11, text: 'Deal 11.', motif: 'phoenix' },
  sealStrike:    { name: 'Seal Strike',    suit: 'vermillion', cost: 1, damage: 6,  text: 'Deal 6.', motif: 'seal' },
  emberBrand:    { name: 'Ember Brand',    suit: 'vermillion', cost: 1, damage: 3, burn: 3, text: 'Deal 3. Burn 3.', motif: 'ember' },
  vermillionEdict:{ name: 'Vermillion Edict', suit: 'vermillion', cost: 2, damage: 8, crack: 5, text: 'Deal 8. +5 vs Shield.', motif: 'edict' },
  kilnHeart:     { name: 'Kiln Heart',     suit: 'vermillion', cost: 3, damage: 9, burn: 4, text: 'Deal 9. Burn 4.', motif: 'heart' },
  inkDart:       { name: 'Ink Dart',       suit: 'ink',        cost: 0, damage: 3,  text: 'Deal 3.', motif: 'dart' },
  frozenInk:     { name: 'Frozen Ink',     suit: 'ink',        cost: 2, damage: 4, freeze: 1, text: 'Deal 4. Freeze: halve next attack.', motif: 'frost' },
  inkVeil:       { name: 'Ink Veil',       suit: 'ink',        cost: 1, shield: 5, draw: 1, text: 'Gain 5 Shield. Draw 1.', motif: 'veil' },
  nightWash:     { name: 'Night Wash',     suit: 'ink',        cost: 2, damage: 2, poison: 4, text: 'Deal 2. Poison 4.', motif: 'wash' },
  gildedMend:    { name: 'Gilded Mend',    suit: 'gold',       cost: 2, heal: 9,    text: 'Heal 9.', motif: 'mend' },
  goldLeafGuard: { name: 'Gold-Leaf Guard',suit: 'gold',       cost: 1, shield: 6, energy: 1, text: 'Gain 6 Shield, +1 Energy.', motif: 'leaf' },
  twinVases:     { name: 'Twin Vases',     suit: 'gold',       cost: 2, damage: 4, hits: 2, text: 'Deal 4 twice.', motif: 'vases' },
  pactRenewal:   { name: 'Pact Renewal',   suit: 'gold',       cost: 1, draw: 2, heal: 2, text: 'Draw 2. Heal 2.', motif: 'renewal' },
  dragonKiln:    { name: 'Dragon Kiln',    suit: 'gold',       cost: 4, damage: 16, text: 'Deal 16.', motif: 'dragon' },
};

// The 36-card starting deck: pairs and triples that teach every suit.
const STARTING_DECK_RECIPE = [
  ['glazeShard', 3], ['porcelainWall', 3], ['kilnBloom', 2], ['riverGlaze', 2], ['celadonPhoenix', 1],
  ['sealStrike', 3], ['emberBrand', 2], ['vermillionEdict', 2], ['kilnHeart', 1],
  ['inkDart', 3], ['frozenInk', 2], ['inkVeil', 2], ['nightWash', 2],
  ['gildedMend', 2], ['goldLeafGuard', 2], ['twinVases', 2], ['pactRenewal', 1], ['dragonKiln', 1],
];

let nextCardUid = 1;

/** Make one physical card instance from a library id. */
export function makeCard(cardId) {
  return { uid: nextCardUid++, id: cardId, ...CARD_LIBRARY[cardId] };
}

/** Build and shuffle the 36-card starting deck. */
export function buildStartingDeck(shuffle) {
  const deck = [];
  for (const [cardId, copies] of STARTING_DECK_RECIPE) {
    for (let i = 0; i < copies; i++) deck.push(makeCard(cardId));
  }
  return shuffle(deck);
}

/** Three distinct draft choices, weighted toward the flashy finishers. */
export function rollDraftChoices(shuffle) {
  const pool = ['celadonPhoenix', 'kilnHeart', 'dragonKiln', 'frozenInk', 'nightWash',
    'vermillionEdict', 'riverGlaze', 'gildedMend', 'twinVases', 'pactRenewal', 'kilnBloom'];
  return shuffle([...pool]).slice(0, 3).map(makeCard);
}

/** Headline value printed big on the card face. */
export function cardHeadlineValue(card) {
  if (card.damage) return card.hits ? `${card.damage}×${card.hits}` : `${card.damage}`;
  if (card.shield) return `${card.shield}🛡`;
  if (card.heal) return `+${card.heal}`;
  return '✦';
}
