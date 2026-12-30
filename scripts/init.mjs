import { MODULE_ID, registerSettings, setting, syncReducedMotion } from "./settings.mjs";
import { areaFor, asAttackRoll, eventMoments, powerMoments, isTeleportMovement, rollMoments, signatureMoments, skillMoments, teleportMoments, zordMoments } from "./moments.mjs";
import { playMoments } from "./play.mjs";
import { FxConfig } from "./config-app.mjs";
import { FactionEmblems } from "./emblems-app.mjs";
import { registerAmbient } from "./ambient.mjs";
import { registerDiceHooks } from "./dice.mjs";
import { registerSceneAmbience } from "./scene-ambience.mjs";
import { registerChatEmblem } from "./chat-emblem.mjs";
import { registerTurnMarkers } from "./turn-markers.mjs";
import { aaHasAnimation, attackGoesToAA, muteAAAttackCards, playPowerWithAA, playWithAA, powerGoesToAA } from "./aa-bridge.mjs";
import { AutorecInstaller, installAutorec, offerAutorecOnce } from "./aa-autorec-install.mjs";
import { legacy, registerCompat } from "./compat.mjs";
import { registerTourHooks } from "./tours.mjs";
import { registerCombatStings, registerHealing } from "./combat-stings.mjs";

// The windows' stylesheet, attached here as well as listed in module.json: a module.json change only takes effect when
// the world restarts, and without it the windows can't scroll.
if (!document.querySelector(`link[href*="${MODULE_ID}/styles/config.css"]`)) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `modules/${MODULE_ID}/styles/config.css`;
  document.head.append(link);
}

registerAmbient();
registerDiceHooks();
registerSceneAmbience();
registerChatEmblem();
registerTurnMarkers();
offerAutorecOnce();
registerTourHooks();

/**
 * Essence20 FX: listens to the system's essence20.* hooks (its docs/ARCHITECTURE.md, "Hooks for modules") and plays
 * animations and sounds through Sequencer. The hooks fire on the client that made the thing happen, and Sequencer
 * broadcasts - so nothing here plays effects received from other clients.
 */

Hooks.once('init', () => {
  registerSettings();
  game.settings.registerMenu(MODULE_ID, 'configure', {
    name: 'E20FX.Config.Title',
    label: 'E20FX.Config.Open',
    hint: 'E20FX.Config.Hint',
    icon: 'fa-solid fa-wand-sparkles',
    type: FxConfig,
    restricted: true,
  });
  game.settings.registerMenu(MODULE_ID, 'autorec', {
    name: 'E20FX.Autorec.Title',
    label: 'E20FX.Autorec.Open',
    hint: 'E20FX.Autorec.Hint',
    icon: 'fa-solid fa-wand-magic-sparkles',
    type: AutorecInstaller,
    restricted: true,
  });
  game.settings.registerMenu(MODULE_ID, 'emblems', {
    name: 'E20FX.Emblems.Title',
    label: 'E20FX.Emblems.Open',
    hint: 'E20FX.Emblems.Hint',
    icon: 'fa-solid fa-shield-halved',
    type: FactionEmblems,
    restricted: true,
  });
});

// An actor's own effects, from its sheet's header menu - for whoever owns it (a player's Ranger's Morph, say).
Hooks.on('getHeaderControlsApplicationV2', (app, controls) => {
  const actor = app.document;
  if (actor?.documentName != 'Actor' || !actor.isOwner || game.system?.id != 'essence20') {
    return;
  }

  controls.push({
    icon: 'fa-solid fa-wand-sparkles',
    label: 'E20FX.Config.ActorButton',
    action: 'essence20FxConfigure',
    onClick: () => new FxConfig({ actor }).render(true),
  });
});

/** Sequencer is required; without JB2A the sounds still play and the animations are skipped. Said once, to a GM. */
Hooks.once('ready', () => {
  syncReducedMotion();
  if (!game.user.isGM) {
    return;
  }

  if (legacy() && !setting('legacyNoticeShown')) {
    game.settings.set(MODULE_ID, 'legacyNoticeShown', true);
    ui.notifications.info(game.i18n.format('E20FX.LegacySystem', { version: game.system.version }), { permanent: true });
  }

  if (!game.modules.get('sequencer')?.active) {
    ui.notifications.warn(game.i18n.localize('E20FX.NeedsSequencer'));
  } else if (!game.modules.get('JB2A_DnD5e')?.active && !game.modules.get('jb2a_patreon')?.active) {
    ui.notifications.info(game.i18n.localize('E20FX.NoJB2A'));
  }
});

const on = kind => game.system?.id == 'essence20' && !!globalThis.Sequence && setting('enabled') && setting(kind);

// An area is placed before its roll: kept until that roll comes in (moments.mjs#areaFor).
let lastArea = null;
Hooks.on('essence20.areaPlaced', area => {
  lastArea = { ...area, at: Date.now() };
});

/** A finished roll (essence20.rollResolved, or the 6.0.4 fallback's rebuilt one). */
function onRoll(payload) {
  // A Power, spell or Magic Bauble rolled against a Defense is an attack too (moments.mjs#rollIsAttack).
  const roll = asAttackRoll(payload);
  const area = areaFor(lastArea, roll, Date.now()) ? lastArea : null;
  if (area) {
    lastArea = null;
  }

  // An attack Automated Animations will animate goes to it (aa-bridge.mjs); the rest play here.
  if (on('combat') && !(attackGoesToAA(roll, area) && playWithAA(roll))) {
    playMoments(rollMoments(roll, area));
  }

  if (on('extras')) {
    playMoments(skillMoments(roll));
  }
}

Hooks.on('essence20.rollResolved', onRoll);

// Automated Animations' own chat-card listener would animate our attack cards too (aa-bridge.mjs#muteAAAttackCards): it
// registers it on ready, then calls aa.initialize. The ready fallback covers a version without that hook.
const muteAA = () => muteAAAttackCards(() => on('combat'), globalThis.Hooks, () => on('extras'));
Hooks.once('aa.initialize', muteAA);
Hooks.once('ready', () => setTimeout(muteAA, 0));

const EVENT_KINDS = { takesDamage: 'damage', defeated: 'damage', conditionGained: 'conditions' };
const SIGNATURE_EVENTS = ['morph', 'unmorph', 'transform', 'untransform', 'resourceSpent', 'megaformCombined'];
const EXTRA_EVENTS = ['storyPointSpent', 'assisted', 'rerolled'];
// Each Megaform's size when last seen, so a roster that grew plays as forming (moments.mjs#signatureMoments).
const megaformSizes = new Map();
/** A rules event (essence20.event, or the 6.0.4 fallback's rebuilt one). */
function onEvent(payload) {
  // A Power used: Automated Animations' animation for it when it has one (aa-bridge.mjs#powerGoesToAA), else its flourish.
  if (payload?.event == 'powerUsed' && on('extras') && !(powerGoesToAA(payload.roll?.item) && playPowerWithAA(payload))) {
    playMoments(powerMoments(payload));
  }

  const kind = EVENT_KINDS[payload?.event];
  if (kind && on(kind)) {
    playMoments(eventMoments(payload));
  }

  // A Megazord / Combiner forms when it joins on the map (essence20.megaformFormed, below) - a roster change is only that,
  // except on 6.0.4, which has no such hook.
  if (payload?.event == 'megaformCombined' && !legacy()) {
    return;
  }

  if ((SIGNATURE_EVENTS.includes(payload?.event) && on('signature')) || (EXTRA_EVENTS.includes(payload?.event) && on('extras'))) {
    playMoments(signatureMoments(payload, megaformSizes));
  }
}

Hooks.on('essence20.event', onEvent);

// Essence20 6.0.4 has none of the hooks above: rebuild what it can from its roll cards and document changes.
registerCompat({ onRoll, onEvent });

// Zords arriving, boarding and leaving; Megaforms breaking apart (forming is the megaformCombined event above).
const EXTRA_HOOKS = ['requisitionGranted'];
for (const hook of ['zordSummoned', 'zordArrived', 'zordPlaced', 'zordBoarded', 'zordDisembarked', 'zordRecalled', 'megaformFormed', 'megaformSplit', ...EXTRA_HOOKS]) {
  Hooks.on(`essence20.${hook}`, payload => {
    if (on(EXTRA_HOOKS.includes(hook) ? 'extras' : 'signature')) {
      playMoments(zordMoments(hook, payload, canvas?.grid?.size ?? 100));
    }
  });
}

// A token teleporting - Foundry's Blink / Displace, a Wrist Communicator, a Perk that moves a token without walking it.
// Every client hears moveToken; the one that moved it plays the effect (Sequencer shows it to everyone).
Hooks.on('moveToken', (document, movement, operation, user) => {
  if (user?.id != game.user.id || !on('signature') || !document.actor || !isTeleportMovement(movement, operation)) {
    return;
  }

  const from = document.getCenterPoint(movement.origin ?? {});
  const to = document.getCenterPoint(movement.destination ?? {});
  const width = (movement.destination?.width ?? document.width) * (canvas?.grid?.size ?? 100);
  playMoments(teleportMoments({ actor: document.actor, from, to, width, hidden: document.hidden }));
});

// Healing (Health up, Stun down) and combat's start, rounds, turns and end - read from Foundry's documents.
registerHealing(on);
registerCombatStings(on);

globalThis[MODULE_ID] = { rollMoments, eventMoments, signatureMoments, skillMoments, zordMoments, playMoments, aaHasAnimation, installAutorec, legacy };
