import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAttackCard, isPowerUsedCard, muteAAAttackCards } from '../scripts/aa-bridge.mjs';

/** Foundry's Hooks.events shape: { hook: [{hook, id, fn, once}] }. */
function hooksWith(...fns) {
  return { events: { createChatMessage: fns.map((fn, id) => ({ hook: 'createChatMessage', id, fn, once: false })) } };
}

test("Automated Animations' chat-card listener skips attack cards while Essence20 FX handles attacks", () => {
  const seen = [];
  const other = [];
  // As Automated Animations registers it (its unsupported-system fallback).
  const aa = async msg => {
    seen.push(msg.id);
    checkChatMessage$1(msg);
  };
  const checkChatMessage$1 = () => {};
  const mine = msg => other.push(msg.id);
  const hooks = hooksWith(aa, mine);
  let handling = true;

  assert.equal(muteAAAttackCards(() => handling, hooks), 1);
  assert.equal(muteAAAttackCards(() => handling, hooks), 0, 'wrapped once');

  const attack = { id: 'atk', flags: { essence20: { isAttack: true, itemUuid: 'Actor.a.Item.e' } } };
  const shown = { id: 'info', flags: { essence20: {} } };
  for (const entry of hooks.events.createChatMessage) {
    entry.fn(attack);
    entry.fn(shown);
  }

  assert.deepEqual(seen, ['info']);
  assert.deepEqual(other, ['atk', 'info'], 'other listeners untouched');

  // Combat animations off: Automated Animations animates the attack card itself, as it would without Essence20 FX.
  handling = false;
  hooks.events.createChatMessage[0].fn(attack);
  assert.deepEqual(seen, ['info', 'atk']);
});

test('isAttackCard; no Hooks at all is fine', () => {
  assert.equal(isAttackCard({ flags: { essence20: { isAttack: true } } }), true);
  assert.equal(isAttackCard({ flags: {} }), false);
  assert.equal(isAttackCard(null), false);
});

test("a Power used card: skipped while Essence20 FX hands Power uses to Automated Animations itself, played by it otherwise", () => {
  const seen = [];
  const aa = async msg => {
    seen.push(msg.id);
    checkChatMessage$1(msg);
  };
  const checkChatMessage$1 = () => {};
  const hooks = hooksWith(aa);
  let powers = true;
  muteAAAttackCards(() => true, hooks, () => powers);

  const used = { id: 'used', flags: { essence20: { powerUsed: true, itemUuid: 'Actor.a.Item.shield' } } };
  hooks.events.createChatMessage[0].fn(used);
  assert.deepEqual(seen, []);
  assert.equal(isPowerUsedCard(used), true);
  assert.equal(isPowerUsedCard({ flags: { essence20: { itemUuid: 'x' } } }), false);

  // Essence20 FX's Extras off (or no Essence20 FX at all): Automated Animations reads the card - the system's own way in.
  powers = false;
  hooks.events.createChatMessage[0].fn(used);
  assert.deepEqual(seen, ['used']);

  // Older callers name no Power handling: Power used cards are left to Automated Animations.
  const legacy = hooksWith(aa);
  muteAAAttackCards(() => true, legacy);
  legacy.events.createChatMessage[0].fn(used);
  assert.deepEqual(seen, ['used', 'used']);
});

test("isAttackCard: a Power or spell's roll against a Defense is an attack card; an item without a Defense is not", () => {
  const items = {
    'Item.blast': { type: 'power', system: { defenseType: 'evasion' } },
    'Item.grid': { type: 'power', system: { defenseType: null } },
    'Item.gun': { type: 'weapon', system: { defenseType: 'toughness' } },
  };
  const lookup = uuid => items[uuid] ?? null;
  const card = itemUuid => ({ flags: { essence20: { defenseType: 'evasion', itemUuid } } });
  assert.equal(isAttackCard(card('Item.blast'), lookup), true);
  assert.equal(isAttackCard(card('Item.grid'), lookup), false);
  assert.equal(isAttackCard(card('Item.gun'), lookup), false);
  assert.equal(isAttackCard({ flags: { essence20: { itemUuid: 'Item.blast' } } }, lookup), false);
  assert.equal(muteAAAttackCards(() => true, {}), 0);
});
