# Essence20 FX

Animations and sounds for the Essence20 system in Foundry VTT v14: attacks in the look of their damage type, Critical
Successes, damage, Defeat, Conditions, Morphing in a Ranger's own colour, Transforming, Zords arriving and Megazords
forming, Spellcasting, Story Points - and lasting effects, faction emblems and Dice So Nice dice.

## Install

In Foundry: **Add-on Modules → Install Module**, and paste this into **Manifest URL**:

```
https://github.com/JFranklin3000/essence20-fx/releases/latest/download/module.json
```

Then turn it on in your world's **Manage Modules**.

**Beta testers:** install from this URL instead - Foundry then updates you to each new beta:

```
https://github.com/JFranklin3000/essence20-fx/releases/download/beta/module.json
```

**Needs**
- Foundry VTT **v14** and the **Essence20** system **6.0.4** or later. Everything works on **6.0.5**, the first with
  the hooks this module listens to. On **6.0.4** the module rebuilds most effects from the roll cards and character
  changes instead: attacks, damage, Defeat, Conditions, Morph, Transform, Energon, Megazords forming, Story Points, and
  everything lasting (auras, markers, badges, turn markers, scene ambience, dice). Area bursts, Zords arriving and
  leaving, Megazords breaking apart, Requisitions, rerolls and help from a teammate wait for 6.0.5.
- **Sequencer** (required) - plays the effects and sends them to everyone at the table.

**Recommended**
- **JB2A - Free Content** - the animations. Without it, only the sounds play. The JB2A Patreon pack works too.
- **Dice So Nice** - for the Essence20 dice (optional; nothing needs it).
- **Automated Animations** (theripper93's v14 version) - optional: per-item animations and name matching for attacks.

## What it does

- **Attacks:** a shot (ranged) or swing (melee) from the attacker to each target, an impact on a hit, a miss on a miss, a
  bigger impact and a CRITICAL label on a Critical Success, a fumble label on a Fumble - each with a sound, in the look of
  its damage type (fire bolts, frost rays, lightning, acid, sonic waves, psychic strands, void blasts, flashes, dizzy
  stars) and its weapon (bullets for projectile weapons, a thrown bomb and a blast for explosives).
- **Area attacks:** a burst over the placed shape - an explosion (or fireball, frost, shockwave...) for a circle or an
  area around the user, a breath-weapon burst along a cone or line - then an impact on each target hit.
- **Damage:** the token flashes in the damage type's colour and shakes. **Defeated:** a puff of smoke and a skull.
- **Healing:** a green glow when a token's Health comes back (blue for a Cybertronian's repairs, hearts for a pony), gold
  when its Stun is recovered.
- **Combat:** "Combat!" across the screen and a bell when combat starts, the round number each new round, "Your turn"
  (in the character's own colour) for the players whose character is up, and a bell when it ends. With a Foundry
  **Combat Theme** picked (Core settings), its sounds play instead and these only show their words.
- **Conditions:** a short icon and sound as one arrives - Stunned stars, Frightened, Poisoned, Prone, chains for
  Grappled / Restrained / Immobilized, a cracked shield for Armor Stripped, and more.
- **Power Rangers:** Morphing in the Ranger's own colour, a Zord being called, arriving, landing in a cloud of dust,
  boarding and getting out, Recall for Repairs, a Megazord forming when it joins on the map (a beam from each Zord into
  it), separating (beams back out) and breaking apart.
- **Transformers:** Transforming and back to Bot Mode, Energon spent, Combiners joining, separating and breaking apart.
- **Teleports:** a Ranger teleports as a streak of their own colour; a Cybertronian steps through a bridge portal; a pony
  vanishes in sparkles; anyone else flashes out and in. Any token teleport counts - Blink, Displace, a Wrist Communicator.
- **Every line:** Story Points (a rising star), Spellcasting (sparkles in the caster's colour), the Weird (an eye and
  radio static), help from a teammate, rerolls, a Requisition arriving (G.I. Joe).
- **My Little Pony:** hearts and butterflies for help from a friend, fireworks for a reroll. **Night Vale:** an eye for
  a Story Point, static for a reroll. A character's line is its Role's, else the world's game line.
- **Lasting effects** while a state lasts: a Morphed Ranger's aura, a Zord's dust, a Megazord's glow, Defeated smoke,
  markers for Stunned, Poisoned, Frightened, Deafened and held, and (off by default) a ring on the active combatant.
- **Scene ambience:** a loop over a whole scene, picked in its Scene Configuration (Environment tab) - Night Vale's
  violet haze and static, Energon motes, sparkles and butterflies, fog, battlefield smoke, wind, fireflies.

Hidden tokens' effects play for GMs only. At most 8 targets per attack get their own effect, and bursts are capped, so
a big fight stays readable.

## Settings

**Configure Settings → Essence20 FX**

| Setting | Who | What |
|---|---|---|
| Play effects | GM | Everything on or off for the table |
| Attack / Damage, Defeat and healing / Condition / Morph, Transform and Zord / Story Point, Spellcasting and teamwork / Combat start, round and turn effects | GM | Each kind on or off |
| Lasting effects, Ring on the active combatant | GM | The effects that stay while a state lasts |
| Scene ambience | GM | Play the loop each scene picks |
| Faction badges / turn markers / flash / on roll cards / on dice | GM | Where the emblems show |
| Effect volume | GM | How loud (each player's Interface volume applies on top) |
| Reduced motion | Each player | Hear the sounds, don't see the animations |
| Dice in my character's colours | Each player | With Dice So Nice: a Ranger in their colour, else their faction's or line's |

Each player can also turn effects or sounds off entirely in **Sequencer**'s own settings.

**Guided tours** (Manage Tours, in the Settings sidebar): *Start here*, *Configure FX*, *Faction Emblems* and *Scene
ambience* for the GM, and *Effects for players* for everyone. They open the windows they talk about and save nothing. A
GM is offered *Start here* once, the first time the module is on in a world.

**Configure FX** (GM): every effect in one list - turn it off, give it another animation (a Sequencer database path
like `jb2a.impact.004.blue`, or any video file) or sound (a file, or `none`), mute its sound with the button beside it
(click again for the default), set its volume, Preview it on the selected token, Reset it. **Export** saves your changes as JSON; **Import** reads one in (Save to keep it), so tables can share
their setups.

**A character's own effects:** the **Effects** item in an actor sheet's header menu (for its owner) opens the same list
for that character, played over the GM's - plus an **Effect colour** for Morphing and Spellcasting and a **Faction
emblem** choice.

**Faction Emblems** (GM): the module ships no faction symbols - they belong to Hasbro - but you can use your own. Each
faction can have two images (or **Import folder**: `cobra.png` for the emblem, `cobra-marker.png` for the marker):

- **Emblem** - a badge on the token's top-left corner (a third of its width), the flash on a Morph, a Transform or a
  Megazord forming, beside the character's name on their roll cards, and optionally on a Dice So Nice d20. *Square,
  128-256 px, transparent PNG or WebP; bold and simple - it shows small.*
- **Turn marker** - Foundry's own marker under the token whose turn it is. Foundry draws it square at 1.5x the token,
  under the token, so only the outer ring shows, and spins it. *Square, 512 x 512 px (Foundry's own size), transparent,
  with the design in the outer band - a ring, or the symbol repeated around it.* A marker someone picked for a token by
  hand is never replaced.

The window previews each image the way it will appear and checks its size as you pick it (not square, too small, too
big, or a JPEG that can't be transparent). A character wears the emblem picked in its Effects window, else its Faction
item's, else its folder's.

**Automated Animations** (optional): it has no Essence20 support of its own, so Essence20 FX hands it each attack -
the attacker, the item, every target and which were hit (misses animate as misses). **Attack animations by** (GM)
picks who animates attacks: *Essence20 FX only*, *Automated Animations for every attack* (an item it has nothing for
plays nothing), or - the default - *Automated Animations when it has one*: an item set up in its item menu (the
"Automated Animations" button in an item sheet's header), or whose name - or its weapon's - its Automatic Recognition
knows; Essence20 FX's otherwise. Area attacks and everything that isn't an attack stay with Essence20 FX. Its default
Automatic Recognition list is D&D-flavoured (Crossbow, Sword, Fire Bolt...), so this module adds **56 Essence20 entries**
to it - Blaster, Laser, Rifle, Pistol, Gun, Cannon, Grenade, Launcher, Missile, Blade, Saber, Bludgeon, Claw, Bite,
Staff, Lance and more, each with a fitting JB2A animation and one of this module's sounds - recognising about 72% of the
system's compendium weapons. A GM is offered them once; they can be added any time from **Configure Settings →
Essence20 FX → Add Essence20 weapons**. Only names its menus don't have yet are added - your own entries are never
replaced - and you can edit or delete them in its Automatic Recognition menu.

**Dice So Nice:** 21 Essence20 colour sets in every player's Dice So Nice choices - every Ranger colour, Autobot,
Decepticon, Energon, Joe, Cobra, Dreadnok, a pony rainbow, Harmony and Night Vale.

## For developers

The system announces what happens through `essence20.*` hooks (listed in the system's `docs/ARCHITECTURE.md`, "Hooks
for modules"); each fires once, on the client that made it happen, and Sequencer sends the effect to everyone.

- `scripts/moments.mjs` turns a hook's payload into moments; `scripts/presets.mjs` says what each moment plays (by
  damage type, weapon style, game line); `scripts/overrides.mjs` applies the GM's and an actor's changes;
  `scripts/play.mjs` plays it with Sequencer.
- `scripts/aa-bridge.mjs` hands attacks to Automated Animations; `scripts/aa-match.mjs` mirrors its item lookup.
- `scripts/ambient.mjs` keeps the lasting effects (each client its own); `scripts/emblems.mjs` the faction emblems;
  `scripts/dice.mjs` Dice So Nice.
- Tests: `npm test` (Node's own test runner - nothing to install). With JB2A installed beside this module, they also check
  every animation path exists; they always check every sound file, label, and that the release zip holds everything.
- Releases: publish a GitHub release (tag `1.2.3` or `v1.2.3`); `.github/workflows/release.yml` tests, stamps the version
  and download link into `module.json`, zips the module and attaches both. A new top-level folder must be added to its
  zip line - the tests fail until it is.

## License

The code is MIT-licensed (`LICENSE`). The bundled sounds are CC0 (`sounds/CREDITS.md`).

## Credits

- **Sounds:** Kenney (www.kenney.nl), CC0 - see `sounds/CREDITS.md`.
- **Animations:** JB2A - Jules and Ben's Animated Assets (not included; a recommended module).
- **Built on** Sequencer by Wasp (Fantasy Computerworks).

Essence20, Power Rangers, Transformers, G.I. Joe, My Little Pony and Welcome to Night Vale belong to their owners. This
is an unofficial fan module; it ships none of their art, logos or sounds.
