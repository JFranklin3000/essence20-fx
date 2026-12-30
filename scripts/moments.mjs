/**
 * What happened -> the "moments" to play. Pure: no Foundry globals, so it is tested with `node --test`.
 * A moment is { key, source, target?, damageType?, area? }: key names a preset (presets.mjs); source/target are actors;
 * area is an essence20.areaPlaced payload.
 */

/** At most this many targets get their own projectile and impact; the rest of a bigger crowd get none. */
export const MAX_TARGETS = 8;

/** How long a placed area waits for its roll (ms). */
export const AREA_WINDOW = 120000;

/**
 * Whether an area placed earlier belongs to this roll: the same actor and item, placed within AREA_WINDOW.
 * @param {Object|null} area   { actor, item, at } (at: Date.now() when placed)
 * @param {Object} roll
 * @param {Number} now
 */
export function areaFor(area, roll, now) {
  const same = (a, b) => a === b || (!!a?.uuid && a.uuid === b?.uuid);
  return !!area && same(area.actor, roll.actor) && (!area.item || !roll.item || same(area.item, roll.item)) && now - area.at <= AREA_WINDOW;
}

/**
 * A finished roll (the system's essence20.rollResolved hook) -> its moments: one per target, a Fumble on the attacker,
 * or - when an area was placed for it - the area's burst plus an impact on each target hit.
 * Attacks, and any roll with an area (a spell's or Power's too); another Skill Test against a target plays nothing.
 * @param {Object} roll    The hook's payload.
 * @param {Object} [area]  The essence20.areaPlaced payload placed for this roll, if any.
 * @returns {Array<Object>}
 */
export function rollMoments(roll = {}, area = null) {
  const { actor, isMelee, isCrit, isFumble, damageType = null, style = null, targets = [] } = roll;
  const isAttack = rollIsAttack(roll);
  if (!actor || (!isAttack && !area)) {
    return [];
  }

  if (isFumble) {
    return [{ key: 'attack.fumble', source: actor }];
  }

  const rows = targets.filter(entry => entry?.actor);
  if (area) {
    return [
      { key: `area.${area.shape}`, source: actor, damageType, style, area },
      ...rows.filter(row => row.hit).map(({ actor: target }) => ({ key: isCrit ? 'attack.area.critical' : 'attack.area.hit', source: actor, target, damageType, style })),
    ];
  }

  const reach = isMelee ? 'melee' : 'ranged';
  return rows.slice(0, MAX_TARGETS).map(({ actor: target, hit }) => ({
    key: `attack.${reach}.${!hit ? 'miss' : isCrit ? 'critical' : 'hit'}`,
    source: actor,
    target,
    damageType,
    style,
  }));
}

/** Items whose roll against a target's Defense is an attack, though the system marks only a weapon effect's as one. */
const ATTACK_ITEMS = ['power', 'spell', 'magicBauble'];

/**
 * Whether a finished roll is an attack: the system's own word (a weapon effect), or a Power, spell or Magic Bauble with a
 * Defense to roll against (a Sorcerous blast, an attack spell) rolled at a target. A Skill Test against a target with no
 * such item (an Intimidation test) is still not one.
 * @param {Object} roll   The essence20.rollResolved payload.
 */
export function rollIsAttack({ isAttack, item, targets = [] } = {}) {
  return !!isAttack || (ATTACK_ITEMS.includes(item?.type) && !!item?.system?.defenseType && targets.some(row => row?.actor));
}

/**
 * The roll as an attack, for whoever reads isAttack (Automated Animations' bridge): isAttack set when rollIsAttack says
 * so, and an item's own damage type when the roll carried none. The payload itself is left alone.
 * @param {Object} roll
 */
export function asAttackRoll(roll = {}) {
  if (roll.isAttack || !rollIsAttack(roll)) {
    return roll;
  }

  return { ...roll, isAttack: true, damageType: roll.damageType ?? roll.item?.system?.damageType ?? null };
}

/** The Power types with a look of their own (CONFIG.E20.powerTypes); any other plays power.threat's. */
export const POWER_TYPES = ['grid', 'sorcerous', 'nanomite', 'threat'];

/**
 * A Power being used (the system's powerUsed rules event, after its cost is paid) -> its flourish on the user, by the
 * Power's type: a Ranger's Grid Power in their own colour, a sorcerer's circle in theirs, a Joe's nanomites, a monster's
 * power. An attack Power's roll plays its own moments after (rollMoments).
 * @param {Object} payload   The essence20.event payload ({actor, roll: {item}}).
 */
export function powerMoments({ actor, roll } = {}) {
  const power = roll?.item;
  if (!actor || power?.type != 'power') {
    return [];
  }

  const type = POWER_TYPES.includes(power.system?.type) ? power.system.type : 'threat';
  return [{ key: `power.${type}`, source: actor, color: colorOf(actor), line: lineOf(actor) }];
}

/** The world's game line (the system's gameLine setting; "" for all lines), or null - outside Foundry, always null. */
function worldLine() {
  try {
    return globalThis.game?.settings?.get?.('essence20', 'gameLine') || null;
  } catch {
    return null;
  }
}

/**
 * The game line an actor plays in: its Role's (system.version: giJoe, myLittlePony...), else the world's (so a pony
 * table's NPCs get the pony look too), else null.
 */
export function lineOf(actor) {
  return actor?.items?.find?.(item => item?.type == 'role')?.system?.version ?? worldLine();
}

/**
 * An actor's effect colour as hex text: its own FX colour (set in its Configure FX window), else its sheet colour
 * (system.color is a Foundry Color, a Number).
 */
export const colorOf = actor => actor?.flags?.['essence20-fx']?.color || (actor?.system?.color ? String(actor.system.color) : null);

/**
 * A roll with one of the "any" Skills -> its flourish on the roller: Spellcasting's sparkles (in their colour), the
 * Weird's static. Played alongside the attack's own moments when the roll was an attack.
 * @param {Object} roll   The essence20.rollResolved payload.
 */
export function skillMoments({ actor, skill, isFumble } = {}) {
  if (!actor || isFumble) {
    return [];
  }

  const key = { spellcasting: 'spell.cast', weird: 'weird.used' }[skill];
  return key ? [{ key, source: actor, color: colorOf(actor), line: lineOf(actor) }] : [];
}

/**
 * A rules event (the system's essence20.event hook) -> its moments: damage taken, Defeated, a Condition arriving.
 * @param {Object} payload   { actor, event, damage, vars }
 * @returns {Array<Object>}
 */
export function eventMoments({ actor, event, damage, vars } = {}) {
  if (!actor) {
    return [];
  }

  switch (event) {
  case 'takesDamage':
    return Number(damage?.amount) > 0 ? [{ key: 'damage.taken', source: actor, damageType: damage.damageType ?? null }] : [];
  case 'defeated':
    return [{ key: 'damage.defeated', source: actor }];
  case 'conditionGained':
    // Defeated has its own moment; the rest are looked up in CONDITIONS (an unknown one plays nothing).
    return (vars?.statuses ?? []).filter(status => status != 'defeated').map(status => ({ key: `condition.${status}`, source: actor }));
  default:
    return [];
  }
}

/** Where a token was, for a moment played as it leaves the map: its centre and width (canvas pixels). */
const spot = token => (token ? { x: token.x + token.width / 2, y: token.y + token.height / 2, w: token.width } : null);

/** A TokenDocument's size in pixels, from its grid units. */
const tokenSpot = (doc, grid = 100) => (doc ? spot({ x: doc.x, y: doc.y, width: (doc.width ?? 1) * grid, height: (doc.height ?? 1) * grid }) : null);

/**
 * Signature rules events -> moments: Morph / Unmorph (in the Ranger's own colour), Transform / back to Bot Mode,
 * Energon spent, and a Megaform forming. `counts` remembers each Megaform's size (by uuid), so a roster that grew
 * reads as forming and one that shrank (breaking apart, a member leaving) doesn't.
 * @param {Object} payload   The essence20.event payload.
 * @param {Map} [counts]
 * @returns {Array<Object>}
 */
export function signatureMoments({ actor, event, vars } = {}, counts = new Map()) {
  if (!actor) {
    return [];
  }

  switch (event) {
  case 'morph':
  case 'unmorph':
    // system.color is a Foundry Color (a Number) - Sequencer's tint wants the hex string.
    return [{ key: event, source: actor, color: colorOf(actor) }];
  case 'transform':
  case 'untransform':
    return [{ key: event, source: actor }];
  case 'resourceSpent':
    return ['energon', 'darkEnergon'].includes(vars?.resource) ? [{ key: 'energon.spent', source: actor }] : [];
  case 'storyPointSpent':
    return [{ key: 'storyPoint.spent', source: actor, line: lineOf(actor) }];
  // The one helped (the event fires on them, with the helper as its target).
  case 'assisted':
    return [{ key: 'assist.given', source: actor, line: lineOf(actor) }];
  case 'rerolled':
    return [{ key: 'rerolled', source: actor, line: lineOf(actor) }];
  case 'megaformCombined': {
    const now = Number(vars?.participants) || 0;
    const before = counts.get(actor.uuid);
    counts.set(actor.uuid, now);
    return now >= 2 && (before === undefined || now > before) ? [{ key: 'megaform.formed', source: actor }] : [];
  }
  default:
    return [];
  }
}

/**
 * The Zord and Megaform hooks (essence20.zordSummoned, zordArrived...) -> moments. A Zord leaving the map, or a Ranger
 * climbing in, plays where their token was (`at`) - the token is gone by the time Sequencer draws.
 * @param {String} hook      The hook's name after "essence20."
 * @param {Object} payload
 * @param {Number} [grid]    The scene's grid size (px), for a TokenDocument's footprint.
 * @returns {Array<Object>}
 */
export function zordMoments(hook, payload = {}, grid = 100) {
  const { zord, ranger, form } = payload;
  switch (hook) {
  case 'zordSummoned':
    return ranger ? [{ key: 'zord.summoned', source: ranger }] : [];
  case 'zordArrived':
    return [{ key: 'zord.arrived', soundOnly: true }];
  case 'zordPlaced':
    return zord ? [{ key: 'zord.placed', source: zord, at: tokenSpot(payload.token, grid) }] : [];
  case 'zordBoarded':
    return payload.rangerToken ? [{ key: 'zord.boarded', at: tokenSpot(payload.rangerToken, grid) }] : [];
  case 'zordDisembarked':
    return ranger ? [{ key: 'zord.disembarked', source: ranger }] : [];
  case 'zordRecalled':
    return payload.zordToken ? [{ key: 'zord.recalled', at: tokenSpot(payload.zordToken, grid) }] : [];
  // Joining on the map (essence20.megaformFormed): beams from where each member stood to the Megaform's new token.
  case 'megaformFormed':
    return form && payload.token
      ? [{ key: 'megaform.formed', at: tokenSpot(payload.token, grid), fromPoints: payload.from ?? [], actor: form, color: colorOf(form) }]
      : [];
  // Separating on the map: beams from where it stood out to each member; breaking apart (Defeated): the explosion.
  case 'megaformSplit':
    if (form && payload.voluntary && payload.at) {
      return [{ key: 'megaform.separated', at: payload.at, toPoints: payload.to ?? [], actor: form, color: colorOf(form) }];
    }

    return form ? [{ key: 'megaform.split', source: form }] : [];
  case 'requisitionGranted':
    return payload.member ? [{ key: 'requisition.granted', source: payload.member }] : [];
  default:
    return [];
  }
}

/**
 * How to turn JB2A's blue art into a colour (a Ranger's): a hue rotation from blue, or - for white, black, silver and
 * other greys, which have no hue to turn to - drained of colour and lightened or darkened.
 * @param {String} hex        '#rrggbb'
 * @param {Number} [baseHue]  The art's own hue (JB2A's blues sit near 210)
 * @returns {Object|null}     ColorMatrix filter values, or null for no change
 */
export function colorShift(hex, baseHue = 210) {
  const match = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? '').trim());
  if (!match) {
    return null;
  }

  const [r, g, b] = [0, 2, 4].map(i => parseInt(match[1].slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const chroma = max - min;
  if (chroma < 0.15) {
    return { saturate: -1, brightness: lightness > 0.5 ? 1.5 : 0.45 };
  }

  let hue = max == r ? ((g - b) / chroma) % 6 : max == g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
  hue = (hue * 60 + 360) % 360;
  const turn = Math.round(((hue - baseHue + 540) % 360) - 180);
  return { hue: turn };
}

/**
 * The burst limit: at most `max` moments in any `windowMs`, oldest first; the rest are dropped.
 * @param {Number[]} history   When earlier moments played (ms) - updated in place.
 * @param {Number} count       How many want to play now.
 * @param {Number} now
 * @returns {Number}           How many may.
 */
export function allowed(history, count, now, { max = 12, windowMs = 1000 } = {}) {
  while (history.length && now - history[0] > windowMs) {
    history.shift();
  }

  const room = Math.max(0, Math.min(count, max - history.length));
  for (let i = 0; i < room; i++) {
    history.push(now);
  }

  return room;
}

/**
 * The system's own shifts that use a Displace waypoint without being a teleport: a long token's footprint turning with
 * it (essence20Facing - canvas/token-facing.mjs), and riders and crew carried along with their mount or Transformer.
 */
export const NOT_TELEPORT_OPTIONS = Object.freeze(['essence20Facing', 'essence20Mount', 'essence20AltModeCrew']);

/**
 * Whether a token's movement (Foundry v14's moveToken) was a teleport: any waypoint of it that teleports - Foundry's own
 * Blink and Displace movement actions, and the system's rules moves that jump rather than walk (a Wrist Communicator,
 * a Perk's moveTo with animate: false). The system's own shifts (NOT_TELEPORT_OPTIONS) aren't.
 * @param {Object} movement     The moveToken hook's movement data.
 * @param {Object} [operation]  The moveToken hook's update operation (it carries the update's options).
 * @returns {Boolean}
 */
export function isTeleportMovement(movement, operation = null) {
  if (NOT_TELEPORT_OPTIONS.some(key => operation?.[key])) {
    return false;
  }

  const waypoints = [...(movement?.passed?.waypoints ?? []), ...(movement?.pending?.waypoints ?? [])];
  return waypoints.some(waypoint => waypoint?.teleport || ['blink', 'displace'].includes(waypoint?.action));
}

/**
 * The teleport moment: from where the token left to where it landed, in the actor's colour and game line's look.
 * Not drawn on the token (which has already moved), but at the two points; hidden tokens play for the GM only.
 * @param {Object} options
 * @param {Actor} options.actor
 * @param {{x, y}} options.from   Where the token's centre was.
 * @param {{x, y}} options.to     Where it is now.
 * @param {Number} options.width  The token's width in pixels.
 * @param {Boolean} [options.hidden]
 * @returns {Object[]}
 */
export function teleportMoments({ actor, from, to, width, hidden = false }) {
  if (!from || !to || (from.x == to.x && from.y == to.y)) {
    return [];
  }

  // A transforming actor with no Role (a Cybertronian Threat) still steps through a bridge.
  const line = actor?.items?.find?.(item => item?.type == 'role') ? lineOf(actor) : (actor?.system?.canTransform ? 'transformers' : lineOf(actor));
  return [{ key: 'teleport', from, at: { x: to.x, y: to.y, w: width }, color: colorOf(actor), line, hidden, actor }];
}

/** The values healing is read from, before and after an actor update. */
export const HEAL_PATHS = { health: 'system.health.value', healthMax: 'system.health.max', stun: 'system.stun.value' };

/** State changes that move Health or Stun on their own (a new maximum, a Morph) - not healing. */
const NOT_HEALING = ['system.health.max', 'system.isMorphed', 'system.isTransformed'];

/**
 * An actor update -> its healing moments: Health back up, Stun recovered. The system announces damage but not healing,
 * so it's read from the update itself, on the client that made it.
 * @param {Object} change
 * @param {Actor} change.actor
 * @param {Function} change.has     path -> whether the update touched it
 * @param {Function} change.now     path -> its value after
 * @param {Object} change.before    { [path]: value before } for HEAL_PATHS
 * @returns {Array<Object>}
 */
export function healMoments({ actor, has, now, before = {} }) {
  if (!actor || NOT_HEALING.some(path => has(path))) {
    return [];
  }

  const rose = path => has(path) && Number.isFinite(Number(before[path])) && Number(now(path)) > Number(before[path]);
  const fell = path => has(path) && Number.isFinite(Number(before[path])) && Number(now(path)) < Number(before[path]);
  const moments = [];
  if (rose(HEAL_PATHS.health)) {
    moments.push({ key: 'heal.health', source: actor, line: lineOf(actor) });
  }

  if (fell(HEAL_PATHS.stun)) {
    moments.push({ key: 'heal.stun', source: actor, line: lineOf(actor) });
  }

  return moments;
}

/**
 * A combat's turn changing (Foundry's combatTurnChange) -> its stings: Combat! when it starts, the round when a new one
 * begins, and "Your turn" for the players who own whoever is up. Only going forward: stepping back plays the turn again
 * but no round or start banner.
 * @param {Object} change
 * @param {{round, turn, combatantId}} change.previous
 * @param {{round, turn, combatantId}} change.current
 * @param {Object} [change.combatant]   Whoever is up: { name, actor, defeated, color }
 * @param {String[]} [change.owners]    Ids of the active players who own them
 * @returns {Array<Object>}   Moments with `screen: true`, `text: {key, data}` and, for a turn, `users`.
 */
export function combatMoments({ previous = {}, current = {}, combatant = null, owners = [] } = {}) {
  // Foundry v14 hands a starting combat the same state as both previous and current: that's the start.
  const same = ['round', 'turn', 'combatantId'].every(part => previous?.[part] === current?.[part]);
  const before = same ? 0 : Number(previous?.round) || 0;
  const round = Number(current?.round) || 0;
  if (round < 1) {
    return [];
  }

  const moments = [];
  if (before < 1) {
    moments.push({ key: 'combat.start', screen: true, text: { key: 'E20FX.Combat.Start' } });
  } else if (round > before) {
    moments.push({ key: 'combat.round', screen: true, text: { key: 'E20FX.Combat.Round', data: { round } } });
  }

  const moved = round != before || current?.combatantId != previous?.combatantId || current?.turn != previous?.turn;
  if (moved && combatant && !combatant.defeated && owners.length) {
    moments.push({
      key: 'combat.turn', screen: true, users: [...owners], source: combatant.actor ?? undefined, color: combatant.color ?? null,
      text: { key: 'E20FX.Combat.Turn', data: { name: combatant.name } }, delay: moments.length ? 900 : 0,
    });
  }

  return moments;
}

/**
 * The combat stings this client plays. The active GM plays the table's (Combat!, the round) for everyone; each player
 * whose character is up plays their own "Your turn", on their client alone - sent by the GM instead, Sequencer would show
 * the GM a faded copy (a GM sees every effect, whoever it is for).
 * @param {Array<Object>} moments
 * @param {{userId: String, isActiveGM: Boolean}} client
 * @returns {Array<Object>}
 */
export function momentsForClient(moments, { userId, isActiveGM = false }) {
  return moments.filter(moment => (moment.users ? moment.users.includes(userId) : isActiveGM))
    .map(moment => (moment.users ? { ...moment, users: [userId] } : moment));
}

/** A combat that had started being ended -> its sting. */
export const combatEndMoments = ({ started = false } = {}) => (started ? [{ key: 'combat.end', screen: true, text: { key: 'E20FX.Combat.End' } }] : []);
