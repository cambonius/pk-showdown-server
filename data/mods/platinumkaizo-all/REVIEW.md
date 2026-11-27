# Platinum Kaizo mod: things to check by hand

Written by `generate.js`. It is rewritten every time the generator runs, so keep your own notes elsewhere.

Generated from `C:/Users/camer/Desktop/Gaming + Emulation/PK-Showdown-Server/src/js/data/dex` against Showdown's `gen4pt` data.

## What was generated

- Pokémon changed (pokedex): 416
- Learnsets written: 505
- Moves with Kaizo data: 450
- Moves removed: 26
- Items with Kaizo data: 204
- Ability descriptions: 119

Numbers (power, accuracy, PP, priority, type, category, target, contact and other flags), stats, types, abilities, learnsets and simple move effects (status chances, stat changes, recoil, drain, crit rate, trapping, multi-hit) are applied automatically. The lists below are what it could not do safely.

## 1. Move effects that need code (81)

The Kaizo effect text uses wording the generator does not recognise. Numbers for these moves were still applied, but their behaviour is still Showdown's Gen 4 behaviour. Compare the two descriptions and write any differences as handlers in `moves.ts`. The unrecognised sentences are shown in bold.

Many of these just describe vanilla behaviour in different words (charge turns, Fly double damage). Moves listed first also had their numbers changed by Kaizo, so they are the likeliest to be reworked.

| Move | Numbers Kaizo changed | Kaizo effect | Showdown Gen 4 |
|---|---|---|---|
| Aeroblast | basePower, accuracy | **Has a 30% chance to paralyze, freeze, or burn the target.** | High critical hit ratio. |
| Assurance | basePower | **Doubles in power if the target has already taken damage this turn.** | Power doubles if the target has already taken damage this turn. |
| Beat Up | basePower | **Typeless damage, hits as many times as there are living Pokémon in the party that are not affected by a non-volatile status condition.** | Deals typeless damage. Hits one time for the user and one time for each unfainted Pokemon without a non-volatile status condition in the user's party. For each hit, the damage formula uses the participating Pokemon's base Attack as the Attack stat, the target's base Defense as the Defense stat, and ignores stat stages and other effects that modify Attack or Defense; each hit is considered to come from the user. |
| Bide | type, priority, target | **Deals 1.5x the damage taken back to the last Pokémon that attacked the user.** | The user spends two turns locked into this move and then, on the second turn after using this move, the user attacks the last Pokemon that hit it, inflicting double the damage in HP it lost to attacks during the two turns. If the last Pokemon that hit it is no longer active, the user attacks a random opposing Pokemon instead. If the user is prevented from moving during this move's use, the effect ends. This move does not check accuracy and ignores type immunity. |
| Chatter | basePower, pp | **If used by Chatot, has a chance to confuse the target that depends on the audio recorded by using the move from the party menu.** **If no audio is recorded, the move has a 1% chance to confuse the target.** | For Chatot, 31% chance to confuse the target. |
| Doom Desire | basePower, accuracy | **Calculates the damage dealt using the stats of the current user and target, and deals this damage 2 turns later to the target's slot.** | Deals typeless damage that cannot be a critical hit two turns after this move is used. Damage is calculated against the target on use, and at the end of the final turn that damage is dealt to the Pokemon at the position the original target had at the time. Fails if this move or Future Sight is already in effect for the target's position. |
| Endeavor | type | **Sets the target's HP to the user's current HP.** | Lowers the target's HP to the user's HP. |
| Facade | basePower | **Deals double damage if the user is afflicted with a non-volatile status condition.** | Power doubles if the user is burned, paralyzed, or poisoned. |
| Fake Out | pp, priority | **Causes the target to flinch.** **Fails if used after the user's first turn on the field.** | Hits first. First turn out only. 100% flinch chance. |
| Feint | basePower | **Breaks Protect or Detect, but fails if they are not used.** | Breaks protection. Fails if target is not protecting. |
| Future Sight | basePower, accuracy | **Calculates the damage dealt using the stats of the current user and target, and deals this damage 2 turns later to the target's slot.** | Deals typeless damage that cannot be a critical hit two turns after this move is used. Damage is calculated against the target on use, and at the end of the final turn that damage is dealt to the Pokemon at the position the original target had at the time. Fails if this move or Doom Desire is already in effect for the target's position. |
| Guillotine | pp | **Deals 100% of the target's current HP.** **Fails if the user's level is lower than the target's.** | OHKOs the target. Fails if user is a lower level. |
| Gyro Ball | pp | **Deals more damage the slower the user is than the target.** | Power is equal to (25 * target's current Speed / user's current Speed) + 1, rounded down, but not more than 150. If the user's current Speed is 0, it is treated as 1 instead. |
| Hammer Arm | accuracy | **Decreases the user's Speed stat by 1 stage.** | Lowers the user's Speed by 1. |
| Hi Jump Kick | basePower | **If the move misses, the user takes 50% of the damage it would have dealt, rounded down.** | If miss, user takes 1/2 damage it would've dealt. |
| Hurricane | pp | Has a 30% chance to confuse the target. **Ignores the accuracy check in rain.** | Has a 30% chance to confuse the target. This move can hit a target using Bounce, Fly, or Sky Drop, or is under the effect of Sky Drop. If the weather is Rain, this move does not check accuracy. If the weather is Sun, this move's accuracy is 50%. |
| Ice Ball | basePower, accuracy, pp | Has a 0% chance to freeze the target. **Ignores the accuracy check in hail.** | If this move is successful, the user is locked into this move and cannot make another move until it misses, 5 turns have passed, or the attack cannot be used. Power doubles with each successful hit of this move and doubles again if Defense Curl was used previously by the user. If this move is called by Sleep Talk, the move is used for one turn. |
| Judgment | basePower | **This move's type depends on the user's held plate.** | Type varies based on the held Plate. |
| Jump Kick | basePower, accuracy | **If the move misses, the user takes 50% of the damage it would have dealt, rounded down.** | If miss, user takes 1/2 damage it would've dealt. |
| Knock Off | basePower | **Renders the target's held item unusable for the duration of the battle.** | Target's item is lost and it cannot obtain another. |
| Memento | category, basePower | **Causes the user to faint, and halves the target's Defense stat when doing damage.** | Lowers the target's Attack and Special Attack by 2 stages. The user faints, even if this move misses. This move can hit targets in the middle of a two-turn move. Fails entirely if there is no target, but does not fail if the target's stats cannot be changed. |
| Metal Burst | priority | **Deals 1.5x the damage taken back to the last Pokémon that attacked the user.** | Deals damage to the last opposing Pokemon to hit the user with a physical or special attack this turn equal to 1.5 times the HP lost by the user from that attack, rounded down. If that opposing Pokemon's position is no longer in use and there is another opposing Pokemon on the field, the damage is done to it instead. Only the last hit of a multi-hit attack is counted. Fails if the user was not hit by an opposing Pokemon's physical or special attack this turn, or if the user did not lose HP from the attack. |
| Natural Gift | pp | **This move's base power and type depend on the user's held berry.Detailed effect information can be found at each item's Dex entry.** | The type and power of this move depend on the user's held Berry, and the Berry is lost. Fails if the user is not holding a Berry, if the user has the Klutz Ability, or if Embargo is in effect for the user. |
| Payback | basePower | **Doubles in power if the target switches out or moves before the user.** | Power doubles if the user moves after the target this turn. Switching in counts as an action. |
| Pluck | basePower, pp | **Consumes the target's held berry.Detailed effect information can be found at each item's Dex entry.** | The user steals the target's held Berry if it is holding one and eats it immediately, gaining its effects unless the user's item is being ignored. Items lost to this move can be regained with Recycle. |
| Present | accuracy | **This move can deal damage, or heal the target.EffectChance40 base power40%80 base power30%120 base power10%Heals the target by 25% of its max HP20%** | 40, 80, 120 power, or heals target 1/4 max HP. |
| Pursuit | basePower, pp | **If the target attempts to switch out, this move hits before the switch, and deals double the damage.** | If an opposing Pokemon switches out this turn, this move hits that Pokemon before it leaves the field, even if it was not the original target. If the user moves after an opponent using U-turn, but not Baton Pass, it will hit that opponent before it leaves the field. Power doubles and no accuracy check is done if the user hits an opponent switching out, and the user's turn is over; if an opponent faints from this, the replacement Pokemon becomes active immediately. |
| Rage | type, basePower | **If the target attempts to switch out, this move hits before the switch, and deals double the damage.** | Raises the user's Attack by 1 if hit during use. |
| Revenge | priority | **Doubles in power if the target switches out or moves before the user.** | Power doubles if the user was hit by a Pokemon in the target's current position this turn. |
| Secret Power | basePower | **Has a 30% chance of causing a secondary effect that depends on the environment of the battle.EnvironmentEffectPlain terrain/Sand-1 AccuracyCaves/Rocky areasFlinchGrassSleepWater-1 AttackSnow/IceFreezeMarsh-1 SpeedBuildings/Urban areas/OtherParalysis** | Effect varies with terrain. (30% paralysis chance) |
| Sheer Cold | basePower, accuracy | Has a 100% chance to freeze the target. **Ignores the accuracy check in hail.** | OHKOs the target. Fails if user is a lower level. |
| Sky Uppercut | basePower, accuracy | **Deals double damage to Pokémon in the sky due to Fly.** | Can hit Pokemon using Bounce or Fly. |
| SmellingSalt | basePower | **Deals double damage if the target is paralyzed, and cures it.** | Power doubles if the target is paralyzed. If this move is successful, the target is cured of paralysis. |
| Snore | basePower | **Has a 30 chance to cause the target to flinch, fails if the user is not asleep.** | User must be asleep. 30% chance to flinch target. |
| SonicBoom | accuracy | **Deals 20 HP.** | Always does 20 HP of damage. |
| Stomp | type, basePower | Has a 30% chance to cause the target to flinch. **If the target used Minimize before, it deals double damage.** | Has a 30% chance to make the target flinch. Power doubles if the target has used Minimize while active. |
| Struggle | target | **The user takes 25% of its total HP, rounded down, as recoil.** | Deals typeless damage to a random opposing Pokemon. If this move was successful, the user loses 1/4 of its maximum HP, rounded down, and the Rock Head Ability does not prevent this. This move is automatically used if none of the user's known moves can be selected. |
| Super Fang | type, accuracy | **Deals 50% of the target's current HP, rounded down.** | Does damage equal to 1/2 target's current HP. |
| Tri Attack | basePower | **Has a 30% chance to paralyze, freeze, or burn the target.** | 20% chance to paralyze or burn or freeze target. |
| Trump Card | pp | **Deals more damage the lower PP this move has.** | More power the fewer PP this move has left. |
| U-turn | basePower | **Switches the user out into a selected Pokémon.** | If this move is successful and the user has not fainted, the user switches out even if it is trapped and is replaced immediately by a selected party member. The user does not switch out if there are no unfainted party members. |
| Wring Out | basePower | **Deals double damage if the target has 50% HP or less.** | Power is equal to 120 × (target's current HP / target's maximum HP) + 1, rounded down. |
| Blizzard | — | Has a 20% chance to freeze the target. **Ignores the accuracy check in hail.** | 10% chance to freeze foe(s). Can't miss in Hail. |
| Brick Break | — | **Breaks any Reflect or Light Screen on the target's side.** | Destroys screens, even if the target is immune. |
| Brine | — | **Deals double damage if the target has 50% HP or less.** | Power doubles if the target's HP is 50% or less. |
| Bug Bite | — | **Consumes the target's held berry.Detailed effect information can be found at each item's Dex entry.** | The user steals the target's held Berry if it is holding one and eats it immediately, gaining its effects unless the user's item is being ignored. Items lost to this move can be regained with Recycle. |
| Counter | — | **Deals double the damage taken back to the last Pokémon that attacked the user with a Physical move.** | Deals damage to the last opposing Pokemon to hit the user with a physical attack this turn equal to twice the HP lost by the user from that attack. If that opposing Pokemon's position is no longer in use and there is another opposing Pokemon on the field, the damage is done to it instead. Only the last hit of a multi-hit attack is counted. Fails if the user was not hit by an opposing Pokemon's physical attack this turn, or if the user did not lose HP from the attack. |
| Dragon Rage | — | **Deals 40 HP.** | Deals 40 HP of damage to the target. |
| Dream Eater | — | Heals the user by 50% of the damage dealt, rounded down. **Fails if the target is not asleep.** | The target is unaffected by this move unless it is asleep and does not have a substitute. The user recovers 1/2 the HP lost by the target, rounded down, but not less than 1 HP. If Big Root is held by the user, the HP recovered is 1.3× normal, rounded down. |
| Earthquake | — | **Deals double damage to Pokémon underground.** | Hits adjacent Pokemon. Power doubles on Dig. |
| Explosion | — | **Causes the user to faint, and halves the target's Defense stat when doing damage.** | Target's Def halved during damage. User faints. |
| False Swipe | — | **This move cannot cause the target to faint; it will always leave it with at least 1 HP.** | Always leaves the target with at least 1 HP. |
| Fissure | — | **Deals 100% of the target's current HP.** **Fails if the user's level is lower than the target's.** | OHKOs the target. Fails if user is a lower level. |
| Flail | — | **Does more damage the lower the user's current HP is.** | The power of this move is 20 if X is 43 to 48, 40 if X is 22 to 42, 80 if X is 13 to 21, 100 if X is 6 to 12, 150 if X is 2 to 5, and 200 if X is 0 or 1, where X is equal to (user's current HP × 64 / user's maximum HP), rounded down. |
| Fling | — | **Causes the user to lose its held item and throw it at the target.** **This move's base power and secondary effect depend on that item.** **Fails if the user is not holding an item.Detailed effect information can be found at each item's Dex entry.** | The power of this move is based on the user's held item. The held item is lost and it activates for the target if applicable. If the target avoids this move by protecting itself, the user's held item is still lost. The user can regain a thrown item with Recycle. Fails if the user has no held item, if the held item cannot be thrown, or if the user is under the effect of Embargo. |
| Fly | — | **The user flies up on the first turn, becoming semi-invulnerable to the effects of other moves, and attacks on the second turn.** | This attack charges on the first turn and executes on the second. On the first turn, the user avoids all attacks other than Gust, Sky Uppercut, Thunder, and Twister, and Gust and Twister have doubled power when used against it. If the user is holding a Power Herb, the move completes in one turn. |
| Focus Punch | — | **Charges up at the start of the turn, and attacks at the end of the turn.** **Fails if the user is attacked before the move activates.** | The user loses its focus and does nothing if it is hit by a damaging attack this turn before it can execute the move, but it still loses PP. |
| Grass Knot | — | **Deals more damage the heavier the target is.** | More power the heavier the target. |
| Gust | — | **Deals double damage to Pokémon in the sky due to Fly.** | Power doubles during Bounce and Fly. |
| Hidden Power | — | **This move's base power and type depend on the user's IVs.** | Varies in power and type based on the user's IVs. |
| Horn Drill | — | **Deals 100% of the target's current HP.** **Fails if the user's level is lower than the target's.** | OHKOs the target. Fails if user is a lower level. |
| Last Resort | — | **Can only be used after all other moves have been used.** | Fails unless each known move has been used. |
| Low Kick | — | **Deals more damage the heavier the target is.** | More power the heavier the target. |
| Mirror Coat | — | **Deals double the damage taken back to the last Pokémon that attacked the user with a Special move.** | Deals damage to the last opposing Pokemon to hit the user with a special attack this turn equal to twice the HP lost by the user from that attack. If that opposing Pokemon's position is no longer in use and there is another opposing Pokemon on the field, the damage is done to it instead. Only the last hit of a multi-hit attack is counted. Fails if the user was not hit by an opposing Pokemon's special attack this turn, or if the user did not lose HP from the attack. |
| Night Shade | — | **Deals damage equal to the user's level.** | Does damage equal to the user's level. |
| Pay Day | — | **Increases the money earned after the battle by 5 times the user's level.** | Scatters coins. |
| Punishment | — | **Deals more damage the more positive stat changes the target has.** | 60 power +20 for each of the target's stat boosts. |
| Razor Wind | — | **Charges up on the first turn, and attacks on the second.** Has an increased critical hit ratio. | Has a higher chance for a critical hit. This attack charges on the first turn and executes on the second. |
| Reversal | — | **Does more damage the lower the user's current HP is.** | The power of this move is 20 if X is 43 to 48, 40 if X is 22 to 42, 80 if X is 13 to 21, 100 if X is 6 to 12, 150 if X is 2 to 5, and 200 if X is 0 or 1, where X is equal to (user's current HP × 64 / user's maximum HP), rounded down. |
| Scald | — | Thaws the user, and has a 30% chance to burn the target. **(Does not thaw the target)** | 30% chance to burn the target. |
| Seismic Toss | — | **Deals damage equal to the user's level.** | Does damage equal to the user's level. |
| Selfdestruct | — | **Causes the user to faint, and halves the target's Defense stat when doing damage.** | Target's Def halved during damage. User faints. |
| Shadow Force | — | **The user vanishes on the first turn, becoming semi-invulnerable to the effects of other moves, and attacks on the second turn.** **This attacks bypasses protecting moves and breaks them.** | If this move is successful, it breaks through the target's Detect or Protect for this turn, allowing other Pokemon to attack the target normally. If the target is an opponent and its side is protected by Quick Guard or Wide Guard, that protection is also broken for this turn and other Pokemon may attack the opponent's side normally. This attack charges on the first turn and executes on the second. On the first turn, the user avoids all attacks. If the user is holding a Power Herb, the move completes in one turn. |
| SolarBeam | — | **Charges up on the first turn, and attacks on the second.** **Skips the charging turn in sun.** | This attack charges on the first turn and executes on the second. Damage is halved if the weather is Hail, Rain, or Sandstorm. If the user is holding a Power Herb or the weather is Sun, the move completes in one turn. |
| Surf | — | **Deals double damage to Pokémon underwater.** | Hits adjacent Pokemon. Power doubles on Dive. |
| Thief | — | **This move does nothing.** | If this attack was successful and the user is not holding an item, it steals the target's held item. The target's item is not stolen if it is a Mail or Griseous Orb, or if the target has the Multitype or Sticky Hold Abilities. Items lost to this move cannot be regained with Recycle. |
| Thunder | — | Has a 30% chance to paralyze the target. **Ignores the accuracy check in rain.** | Has a 30% chance to paralyze the target. This move can hit a target using Bounce or Fly. If the weather is Rain, this move does not check accuracy. If the weather is Sun, this move's accuracy is 50%. |
| Uproar | — | **Forces the user to use this move for 2-5 turns, during which any Pokémon that hears it cannot fall asleep, or wakes up if it was already asleep.** | Lasts 3-6 turns. Active Pokemon cannot sleep. |
| Wake-Up Slap | — | **Deals double damage if the target is asleep, and wakes it up.** | Power doubles if the target is asleep. If this move is successful, the target wakes up. |
| Water Spout | — | **Deals more damage the more HP the user has.** | Less power as user's HP decreases. Hits foe(s). |
| Weather Ball | — | **If a weather condition is active, the base power of this move doubles, and its type changes.** | Power doubles if a weather condition is active, and this move's type changes to match. Ice type during Hail, Water type during Rain, Rock type during Sandstorm, and Fire type during Sun. |

## 2. Reworked moves whose Showdown logic was removed (6)

The generator changed this move's secondary effects, recoil, drain, crit rate, trapping or self effects, but Showdown also it (the listed fields). Check nothing that Kaizo kept was lost.

| Move | Removed Showdown fields | Kaizo effect | Showdown Gen 4 |
|---|---|---|---|
| Sky Attack | onTryMove | The user takes 1/3 of the damage dealt, rounded down, as recoil. Has a 20% chance to paralyze the target. | Charges, then hits turn 2. 30% flinch. High crit. |
| Swallow | onTry, onHit | Traps the target and causes it to lose 1/16 of its maximum HP, rounded down, at the end of every turn, for 2-5 turns. Always lasts for 5 turns if the user is holding a Grip Claw. | The user restores its HP based on its Stockpile count. Restores 1/4 of its maximum HP if it's 1, 1/2 of its maximum HP if it's 2, both rounded down, and all of its HP if it's 3. Fails if the user's Stockpile count is 0. The user's Defense and Special Defense decrease by as many stages as Stockpile had increased them, and the user's Stockpile count resets to 0. |
| Eruption | basePowerCallback | The user takes 1/3 of the damage dealt, rounded down, as recoil. Has a 20% chance to burn the target. | Less power as user's HP decreases. Hits foe(s). |
| Heart Swap | onHit | Heals the user by 50% of the damage dealt, rounded down. | Swaps all stat changes with target. |
| Avalanche | basePowerCallback | Has a 20% chance to freeze the target. Has a 20% chance to cause the target to flinch. | Power doubles if the user was hit by a Pokemon in the target's position this turn. |
| Crush Grip | basePowerCallback | Traps the target and causes it to lose 1/16 of its maximum HP, rounded down, at the end of every turn, for 2-5 turns. Always lasts for 5 turns if the user is holding a Grip Claw. | Power is equal to 120 × (target's current HP / target's maximum HP) + 1, rounded down. |

## 3. Later-generation moves enabled for Gen 4 (9)

Kaizo puts these into old move slots. They use Showdown's modern implementation with Kaizo's numbers. Check the behaviour matches (e.g. Scald thawing the target, Hurricane in sun).

| Move | Kaizo effect | Showdown (modern) |
|---|---|---|
| Mystical Fire | Has a 100% chance to decrease the target's Special Attack stat by 1 stage. | 100% chance to lower the target's Sp. Atk by 1. |
| Hurricane | Has a 30% chance to confuse the target. Ignores the accuracy check in rain. | Has a 30% chance to confuse the target. This move can hit a target using Bounce, Fly, or Sky Drop, or is under the effect of Sky Drop. If the weather is Rain, this move does not check accuracy. If the weather is Sun, this move's accuracy is 50%. |
| Triple Axel | Hits up to 3 times, increasing in base power by 20 for each hit. | Hits 3 times. Each hit can miss, but power rises. |
| Accelerock | No additional effect. | Usually goes first. |
| Wild Charge | The user takes 1/3 of the damage dealt, rounded down, as recoil. Has a 20% chance to paralyze the target. | Has 1/4 recoil. |
| Bulldoze | Has a 100% chance to decrease the target's Speed stat by 1 stage. | 100% chance lower adjacent Pkmn Speed by 1. |
| Drill Run | Has an increased critical hit ratio. | High critical hit ratio. |
| Scald | Thaws the user, and has a 30% chance to burn the target. (Does not thaw the target) | 30% chance to burn the target. |
| Aqua Cutter | Has an increased critical hit ratio. | High critical hit ratio. |

## 4. Special cases handled in code (4)

- **Triple Axel**: 20 → 40 → 60 BP per hit, each hit checks accuracy
- **Triple Kick**: 30 → 60 → 90 BP per hit, each hit checks accuracy
- **Fury Cutter**: 20 → 40 → 60 BP per hit, each hit checks accuracy
- **Rock Wrecker**: 30 → 60 → 90 BP per hit, each hit checks accuracy

## 5. Removed moves (26)

Not in the Kaizo move list, so they are marked `isNonstandard: "Past"`: they can't be used in teams or called by Metronome.

Arm Thrust, Barrage, Bind, Comet Punch, Conversion, Covet, Defense Curl, Heal Block, Healing Wish, Horn Attack, Magnitude, Mud Sport, Nightmare, Psywave, Rapid Spin, Rollout, Skull Bash, Snatch, Spark, Spike Cannon, Spit Up, Splash, Switcheroo, Taunt, Trick, Water Sport

## 6. Evolutions not changed (14)

Showdown checks evolution levels when validating teams (e.g. a level 30 Tyranitar is illegal). These differ between Kaizo and Showdown but were not applied automatically.

- Cleffa → Clefairy: Kaizo "Magnetic Field" (15); Showdown levelFriendship: not applied (the Kaizo dex method label looks unreliable here)
- Munchlax → Snorlax: Kaizo "Moss Rock" (70); Showdown levelFriendship: not applied (the Kaizo dex method label looks unreliable here)
- Wynaut → Wobbuffet: Kaizo "Magnetic Field" (90); Showdown level 15: not applied (the Kaizo dex method label looks unreliable here)
- Pupitar → Tyranitar: Kaizo "Magnetic Field" (100); Showdown level 55: not applied (the Kaizo dex method label looks unreliable here)
- Baltoy → Claydol: Kaizo "Magnetic Field" (42); Showdown level 36: not applied (the Kaizo dex method label looks unreliable here)
- Feebas → Milotic: Kaizo "Beauty" (170); Showdown levelExtra Prism Scale with high Beauty: not applied (the Kaizo dex method label looks unreliable here)
- Beldum → Metang: Kaizo "Magnetic Field" (45); Showdown level 20: not applied (the Kaizo dex method label looks unreliable here)
- Metang → Metagross: Kaizo "Magnetic Field" (100); Showdown level 45: not applied (the Kaizo dex method label looks unreliable here)
- Cranidos → Rampardos: Kaizo "Magnetic Field" (40); Showdown level 30: not applied (the Kaizo dex method label looks unreliable here)
- Shieldon → Bastiodon: Kaizo "Magnetic Field" (40); Showdown level 30: not applied (the Kaizo dex method label looks unreliable here)
- Burmy → Wormadam: Kaizo "Level (Female)" (16); Showdown level 20: not applied (the Kaizo dex method label looks unreliable here)
- Burmy → Mothim: Kaizo "Level (Male)" (16); Showdown level 20: not applied (the Kaizo dex method label looks unreliable here)
- Piloswine → Mamoswine: Kaizo "Ice Rock" (80); Showdown levelMove Ancient Power: not applied (the Kaizo dex method label looks unreliable here)
- Nosepass → Probopass: Kaizo "Magnetic Field" (70); Showdown levelExtra  near a special magnetic field: not applied (the Kaizo dex method label looks unreliable here)

## 7. Abilities

The generator cannot tell from the text which abilities Kaizo changed, so it changed none. Compare the two columns and write any changed ones in `abilities.ts`.

| Ability | Kaizo (battle) | Showdown Gen 4 |
|---|---|---|
| Adaptability | Increases the user's STAB from 1.5x to 2x. | This Pokemon's same-type attack bonus (STAB) is 2 instead of 1.5. |
| Aftermath | If the user faints to a move that made contact, the attacker loses 25% of its total HP, if there is not a Pokémon on the field with the ability Damp. | If this Pokemon is KOed with a contact move, that move's user loses 1/4 its max HP. |
| Air Lock | Negates all weather effects while the user is on the field. | While this Pokemon is active, the effects of weather conditions are disabled. |
| Anger Point | Raises the Attack stat of the user to +6 when hit by a critical hit. | If this Pokemon or its substitute takes a critical hit, its Attack is raised 12 stages. |
| Anticipation | Causes the user to "shudder" when it enters the battle, if an opposing Pokémon has a Super-Effective move, an OHKO move, or an exploding move. | On switch-in, this Pokemon is alerted if any opposing Pokemon has an attacking move with a type that is super effective against this Pokemon, or any OHKO move if this Pokemon is not immune to the type and the Pokemon with the move is not a lower level than this Pokemon. This effect considers moves to be their original type. This effect is not activated by Counter, Dragon Rage, Metal Burst, Mirror Coat, Night Shade, Psywave, or Seismic Toss. This effect checks if this Pokemon is holding an Iron Ball, if it is under the effects of Foresight (Odor Sleuth), Gravity, Ingrain, Miracle Eye, or Roost, and whether each opposing Pokemon has the Normalize or Scrappy Abilities before determining if their attacks fit the conditions. |
| Arena Trap | Prevents all opposing grounded Pokémon from switching out or fleeing. | Prevents opposing Pokemon from choosing to switch out unless they are airborne or holding a Shed Shell. |
| Bad Dreams | Damages opposing sleeping Pokémon by 1/8 of their total HP at the end of every turn. | Causes sleeping foes to lose 1/8 of their max HP at the end of each turn. |
| Battle Armor | Protects the user from critical hits. | This Pokemon cannot be struck by a critical hit. |
| Blaze | Increases the power of Fire type moves when the user's HP is equal to or lower than 33% of its maximum HP. | At 1/3 or less of its max HP, this Pokemon's Fire-type attacks have 1.5× power. |
| Chlorophyll | Doubles the Speed stat of the user in sun. | If Sun is active, this Pokemon's Speed is doubled. |
| Clear Body | Protects the user from stat drops caused by other Pokémon. | Prevents other Pokemon from lowering this Pokemon's stat stages. |
| Cloud Nine | Negates all weather effects while the user is on the field. | While this Pokemon is active, the effects of weather conditions are disabled. |
| Color Change | Changes the user's type to the type of the move it was hit by. | This Pokemon's type changes to match the type of the last move that hit it, unless that type is already one of its types. This effect applies after each hit from a multi-hit move. This effect does not happen if this Pokemon did not lose HP from the attack. |
| Compoundeyes | Increases the accuracy of the user's moves by 30%. | This Pokemon's moves have their accuracy multiplied by 1.3. |
| Cute Charm | Has a 30% chance to infatuate Pokémon of the opposite gender that make contact with the user. | There is a 30% chance a Pokemon making contact with this Pokemon will become infatuated if it is of the opposite gender. This effect does not happen if this Pokemon did not lose HP from the attack. |
| Damp | Prevents all Pokémon on the field from using Selfdestruct, Explosion, or Memento, and prevents Aftermath. | Prevents Explosion/Self-Destruct/Aftermath while this Pokemon is active. |
| Download | When the user enters the field, raises its Attack stat if the opposing Pokémon's Defense stat is lower than its Special Defense stat, otherwise raises the user's Special Attack. In a double battle, it calculates the averages of the opposing team's Defense stats and Special Defense stats. | On switch-in, Attack or Sp. Atk is raised 1 stage based on the foes' weaker Defense. |
| Drizzle | Summons rain when the user switches in, which lasts indefinitely until replaced by another weather condition. | On switch-in, this Pokemon summons Rain. |
| Drought | Summons sun when the user switches in, which lasts indefinitely until replaced by another weather condition. | On switch-in, this Pokemon summons Sun. |
| Dry Skin | In rain, heals the user by 1/8 of its total HP at the end of every turn, and heals it by 25% of its total HP when hit by a Water type move. In sun, damages the user by 1/8 of its total HP at the end of every turn, and causes the it to take 25% more damage from a Fire type move. | This Pokemon is immune to Water-type moves and restores 1/4 of its maximum HP, rounded down, when hit by a Water-type move. The power of Fire-type moves is multiplied by 1.25 when used on this Pokemon. At the end of each turn, this Pokemon restores 1/8 of its maximum HP, rounded down, if the weather is Rain, and loses 1/8 of its maximum HP, rounded down, if the weather is Sun. |
| Early Bird | Halves the number of Sleep turns the user is put to sleep (from 1-4 to 0-2). | This Pokemon's sleep counter drops by 2 instead of 1. |
| Effect Spore | Has a 30% chance to affect Pokémon that make contact with the user with Poison, Paralysis, or Sleep. | 30% chance a Pokemon making contact with this Pokemon will be poisoned, paralyzed, or fall asleep. This effect does not happen if this Pokemon did not lose HP from the attack. |
| Filter | Decreases damage from Super-Effective moves by 25%. | This Pokemon receives 3/4 damage from supereffective attacks. |
| Flame Body | Has a 30% chance to burn Pokémon that make contact with the user. | 30% chance a Pokemon making contact with this Pokemon will be burned. This effect does not happen if this Pokemon did not lose HP from the attack. |
| Flash Fire | Makes the user immune to Fire type moves, and increases the user's Attack or Special Attack by 50% when using a Fire type move after being hit by one. | This Pokemon is immune to Fire-type moves, as long as it is not frozen. The first time it is hit by a Fire-type move, damage from its Fire-type attacks will be multiplied by 1.5 as long as it remains active and has this Ability. |
| Flower Gift | Increases the Attack and Special Defense stats of the user and its allies by 50% in sun. | If Sun is active, Attack and Sp. Def of this Pokemon and its allies are 1.5×. |
| Forecast | Changes Castform's form depending on the current weather condition. | If this Pokemon is a Castform, its type changes to the current weather condition's type, except Sandstorm. |
| Forewarn | Warns the user of the opposing team's highest damaging move. | On switch-in, this Pokemon is alerted to the move with the highest power, at random, known by an opposing Pokemon. This effect considers OHKO moves to have 150 power, Counter, Mirror Coat, and Metal Burst to have 120 power, and every other attacking move with an unspecified power to have 80 power. |
| Frisk | Reveals the held item of an opposing Pokémon when the user enters the field. | On switch-in, this Pokemon identifies the held item of a random opposing Pokemon. |
| Gluttony | Causes the user to consume berries that are normally consumed at 25% of its total HP, at 50% of its total HP. | This Pokemon eats Berries at 1/2 max HP or less instead of their usual 1/4 max HP. |
| Guts | Increases the user's Attack stat by 50% if it has a status condition, and the user does not lose Attack from Burn. | If this Pokemon is statused, its Attack is 1.5×; ignores burn halving physical damage. |
| Heatproof | Halves damage done to the user by Fire type moves and Burn. | The power of Fire-type attacks against this Pokemon is halved; burn damage halved. |
| Honey Gather | _(none)_ | No competitive use. |
| Huge Power | Doubles the Attack stat of the user. | This Pokemon's Attack is doubled. |
| Hustle | Increases the Attack stat of the user by 50%, but lowers the accuracy of its Physical moves by 20%. | This Pokemon's Attack is 1.5× and accuracy of its physical attacks is 0.8×. |
| Hydration | Cures the user's status condition at the end of every turn in rain. | This Pokemon has its non-volatile status condition cured at the end of each turn if Rain is active. |
| Hyper Cutter | Protects the user from Attack drops caused by other Pokémon. | Prevents other Pokemon from lowering this Pokemon's Attack stat stage. |
| Ice Body | Heals the user by 1/16 of its total HP at the end of every turn in hail, and protects it from hail damage. | If Hail is active, this Pokemon heals 1/16 of its max HP each turn; immunity to Hail. |
| Illuminate | _(none)_ | No competitive use. |
| Immunity | Protects the user from Poison. | This Pokemon cannot be poisoned. Gaining this Ability while poisoned cures it. |
| Inner Focus | Protects the user from flinching. | This Pokemon cannot be made to flinch. |
| Insomnia | Protects the user from Sleep. | This Pokemon cannot fall asleep. Gaining this Ability while asleep cures it. |
| Intimidate | Lowers the Attack stat of all opposing Pokémon by one stage when the user enters the field. | On switch-in, this Pokemon lowers the Attack of opponents by 1 stage. |
| Iron Fist | Increases the power of Punching moves by 20%. | This Pokemon's punch-based attacks have 1.2× power. Sucker Punch is not boosted. |
| Keen Eye | Protects the user from accuracy drops caused by other Pokémon. | Prevents other Pokemon from lowering this Pokemon's accuracy stat stage. |
| Klutz | Prevents the effects of the user's held item. | This Pokemon's held item has no effect, except Macho Brace. Fling cannot be used. |
| Leaf Guard | Protects the user from status conditions in sun. | If Sun is active, this Pokemon cannot be statused, but Rest works normally. |
| Levitate | Makes the user immune to Ground type moves, Arena Trap, Spikes, and Toxic Spikes. | This Pokemon is immune to Ground; Gravity/Ingrain/Iron Ball nullify it. |
| Lightningrod | Forces Electric type single-target moves to redirect to the user. | This Pokemon draws single-target Electric moves to itself. |
| Limber | Protects the user from Paralysis. | This Pokemon cannot be paralyzed. Gaining this Ability while paralyzed cures it. |
| Liquid Ooze | Causes draining moves targeting the user to damage the attacker instead of healing it. | This Pokemon damages those draining HP from it for as much as they would heal. This effect does not consider Dream Eater. |
| Magic Guard | Protects the user from indirect damage. | This Pokemon can only be damaged by direct attacks, and can't be fully paralyzed. |
| Magma Armor | Protects the user from Freeze. | This Pokemon cannot be frozen. Gaining this Ability while frozen cures it. |
| Magnet Pull | Prevents all opposing Steel type Pokémon from switching out or fleeing. | Prevents opposing Steel-type Pokemon from choosing to switch out. |
| Marvel Scale | Increases the user's Defense stat by 50% if it has a status condition. | If this Pokemon has a non-volatile status condition, its Defense is multiplied by 1.5. |
| Minus | Increases the user's Special Attack stat by 50% if its ally has the ability Plus. | If an active ally has the Plus Ability, this Pokemon's Sp. Atk is 1.5×. |
| Mold Breaker | When the user makes a move, prevents the effects of any abilities on the field that would affect that move. | This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Battle Armor, Clear Body, Damp, Dry Skin, Filter, Flash Fire, Flower Gift, Heatproof, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Lightning Rod, Limber, Magma Armor, Marvel Scale, Motor Drive, Oblivious, Own Tempo, Sand Veil, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Tangled Feet, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Veil, White Smoke, and Wonder Guard. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move. The Attack modifier from an ally's Flower Gift Ability is not negated. |
| Motor Drive | Raises the Speed stat of the user by one stage when hit by an Electric type move. | This Pokemon's Speed is raised 1 stage if hit by an Electric move; Electric immunity. |
| Multitype | Changes the user's type depending on the plate it is holding. | If this Pokemon is an Arceus, its type changes to match its held Plate. This Pokemon cannot lose its held item due to another Pokemon's attack. |
| Natural Cure | Cures the user's status condition upon switching out, or at the end of a battle if the user was on the field. | This Pokemon has its non-volatile status condition cured when it switches out. |
| No Guard | Prevents the user's moves and any moves targeting the user from missing. | Every move used by or against this Pokemon will always hit. |
| Normalize | Changes the type of all moves used by the user to the Normal type. | This Pokemon's moves are changed to be Normal type. This effect comes after other effects that change a move's type, except Struggle. |
| Oblivious | Protects the user from infatuation and Captivate | This Pokemon cannot be infatuated. Gaining this Ability while infatuated cures it. |
| Overgrow | Increases the power of Grass type moves when the user's HP is equal to or lower than 33% of its maximum HP. | At 1/3 or less of its max HP, this Pokemon's Grass-type attacks have 1.5× power. |
| Own Tempo | Protects the user from confusion. | This Pokemon cannot be confused. |
| Pickup | _(none)_ | No competitive use. |
| Plus | Increases the user's Special Attack stat by 50% if its ally has the ability Minus. | If an active ally has the Minus Ability, this Pokemon's Sp. Atk is 1.5×. |
| Poison Heal | If the user is poisoned, heals it by 1/8 of its total HP at the end of every turn instead of damaging it. | This Pokemon is healed by 1/8 of its max HP each turn when poisoned; no HP loss. |
| Poison Point | Has a 30% chance to poison Pokémon that make contact with the user. | 30% chance a Pokemon making contact with this Pokemon will be poisoned. This effect does not happen if this Pokemon did not lose HP from the attack. |
| Pressure | Forces all Pokémon on the field to use an additional PP for every move that targets the user or the field. | If this Pokemon is the target of a move, that move loses one additional PP. |
| Pure Power | Doubles the Attack stat of the user. | This Pokemon's Attack is doubled. |
| Quick Feet | Increases the user's Speed stat by 50% if it has a status condition, and the user does not lose Speed from Paralysis. | If this Pokemon has a non-volatile status condition, its Speed is multiplied by 1.5. This Pokemon ignores the paralysis effect of quartering Speed. |
| Rain Dish | Heals the user by 1/16 of its total HP at the end of every turn in rain. | If Rain is active, this Pokemon restores 1/16 of its maximum HP, rounded down, at the end of each turn. |
| Reckless | Increases the power of recoil or crash damage moves by 20%. | This Pokemon's attacks with recoil or crash damage have 1.2× power; not Struggle. |
| Rivalry | Increases the damage the of user's moves by 25% if the target is of the same gender, and reduces it by 25% if they are of opposite genders. | This Pokemon's attacks do 1.25× on same gender targets; 0.75× on opposite gender. |
| Rock Head | Prevents the user from taking recoil damage. | This Pokemon does not take recoil damage besides Struggle/Life Orb/crash damage. |
| Rough Skin | Damages Pokémon that make contact with the user by 1/8 of their total HP. | Pokemon making contact with this Pokemon lose 1/8 of their maximum HP, rounded down. This effect does not happen if this Pokemon did not lose HP from the attack. |
| Run Away | The user can always flee or use Teleport successfully. | No competitive use. |
| Sand Stream | Summons a sandstorm when the user switches in, which lasts indefinitely until replaced by another weather condition | On switch-in, this Pokemon summons Sandstorm. |
| Sand Veil | Decreases the accuracy of moves targeting the user by 20% in sandstorm, and protects it from sandstorm damage. | If Sandstorm is active, this Pokemon's evasiveness is 1.25×; immunity to Sandstorm. |
| Scrappy | Enables the user to hit Ghost type Pokémon with Normal or Fighting type moves. | This Pokemon can hit Ghost types with Normal- and Fighting-type moves. |
| Serene Grace | Doubles the chance of additional effects of moves. | This Pokemon's moves have their secondary effect chance doubled. |
| Shadow Tag | Prevents all opposing Pokémon from switching out or fleeing, and protects the user from the effect of opposing Shadow Tag. | Prevents foes from choosing to switch unless they also have this Ability. |
| Shed Skin | Has a 30% chance to cure the user's status condition at the end of every turn. | This Pokemon has a 33% chance to have its status cured at the end of each turn. |
| Shell Armor | Protects the user from critical hits. | This Pokemon cannot be struck by a critical hit. |
| Shield Dust | Protects the user from the secondary effects of Pokémon's moves. | This Pokemon is not affected by the secondary effect of another Pokemon's attack. Attacks with secondary effects that are prevented include those with a chance (even 100%) to paralyze, sleep, freeze, burn, poison, confuse, cause this Pokemon to flinch, cause this Pokemon's stat stages to be lowered, and Fling. Secondary effects added by King's Rock and Razor Fang are also prevented against this Pokemon. |
| Simple | Doubles the effectiveness of stat stages. | This Pokemon's stat stages are considered doubled during stat calculations. |
| Skill Link | Forces moves that hit up to 5 times to hit all 5 times. | This Pokemon's multi-hit attacks always hit the maximum number of times. Does not affect Triple Kick. |
| Slow Start | Halves the user's Attack and Speed stats for the first five turns after it enters the field. | On switch-in, this Pokemon's Attack and Speed are halved for 5 turns. |
| Sniper | Increases critical hit damage by 50%. | If this Pokemon strikes with a critical hit, the damage is multiplied by 1.5. |
| Snow Cloak | Decreases the accuracy of moves targeting the user by 20% in hail, and protects it from hail damage. | If Hail is active, this Pokemon's evasiveness is 1.25×; immunity to Hail. |
| Snow Warning | Summons hail when the user switches in, which lasts indefinitely until replaced by another weather condition. | On switch-in, this Pokemon summons Hail. |
| Solar Power | In sun, increases the user's Special attack by 50%, but damages it by 1/8 of its total HP at the end of every turn. | If Sun is active, this Pokemon's Special Attack is multiplied by 1.5 and it loses 1/8 of its maximum HP, rounded down, at the end of each turn. |
| Solid Rock | Decreases damage from Super-Effective moves by 25%. | This Pokemon receives 3/4 damage from supereffective attacks. |
| Soundproof | Makes the user immune to Sound-based moves. | This Pokemon is immune to sound-based moves, including Heal Bell. |
| Speed Boost | Raises the Speed stat of the user by one stage at the end of every turn. | This Pokemon's Speed is raised 1 stage at the end of each full turn on the field. |
| Stall | Forces the user to move last in its priority bracket. | This Pokemon moves last among Pokemon using the same or greater priority moves. |
| Static | Has a 30% chance to paralyze Pokémon that make contact with the user. | 30% chance a Pokemon making contact with this Pokemon will be paralyzed. This effect does not happen if this Pokemon did not lose HP from the attack. |
| Steadfast | Raises the Speed stat of the user when it flinches. | If this Pokemon flinches, its Speed is raised by 1 stage. |
| Stench | _(none)_ | No competitive use. |
| Sticky Hold | Prevents the user from losing its held item by Bug Bite, Pluck, or Knock Off. | This Pokemon cannot lose its held item due to another Pokemon's attack, even if the attack knocks out this Pokemon. A Sticky Barb will be transferred to other Pokemon regardless of this Ability. |
| Storm Drain | Forces Water type single-target moves to redirect to the user. | This Pokemon draws single-target Water moves to itself. |
| Sturdy | Protects the Pokémon from one-hit KO moves. | OHKO moves fail when used against this Pokemon. |
| Suction Cups | Protects the user from being phazed out by Whirlwind or Roar. | This Pokemon cannot be forced to switch out by another Pokemon's attack or item. |
| Super Luck | Raises the user's critical hit ratio by 1 stage. | This Pokemon's critical hit ratio is raised by 1 stage. |
| Swarm | Increases the power of Bug type moves when the user's HP is equal to or lower than 33% of its maximum HP. | At 1/3 or less of its max HP, this Pokemon's Bug-type attacks have 1.5× power. |
| Swift Swim | Doubles the Speed stat of the user in rain. | If Rain is active, this Pokemon's Speed is doubled. |
| Synchronize | When the user is burned, poisoned, or paralyzed by another Pokémon, that Pokémon is also inflicted with that status condition. | If another Pokemon burns, paralyzes, or poisons this Pokemon, that Pokemon receives the same non-volatile status condition. If another Pokemon badly poisons this Pokemon, that Pokemon becomes poisoned. |
| Tangled Feet | Halves the accuracy of moves targeting the user when it is confused. | This Pokemon's evasiveness is doubled as long as it is confused. |
| Technician | Increases the power of moves with a base power of 60 or less by 50%. | This Pokemon's moves of 60 power or less have 1.5× power, except Struggle. |
| Thick Fat | Halves the damage of Fire or Ice type moves targeting the user. | The power of Fire- and Ice-type attacks against this Pokemon is halved. |
| Tinted Lens | Doubles the damage of Not-Very-Effective moves. | This Pokemon's attacks that are not very effective on a target deal double damage. |
| Torrent | Increases the power of Water type moves when the user's HP is equal to or lower than 33% of its maximum HP. | At 1/3 or less of its max HP, this Pokemon's Water-type attacks have 1.5× power. |
| Trace | Copies the ability of an opposing Pokémon when the user enters the field. | On switch-in, this Pokemon copies a random opposing Pokemon's Ability. Abilities that cannot be copied are Forecast, Multitype, and Trace. If no opposing Pokemon has an Ability that can be copied, this Ability will activate as soon as one does. |
| Truant | The user cannot move every other turn. | This Pokemon skips every other turn instead of using a move. |
| Unaware | Ignores the opposing Pokémon's stat changes when calculating damage. | This Pokemon ignores other Pokemon's stat stages when taking or doing damage. |
| Unburden | Increases the Speed stat of the user by 100% when its held item is consumed or lost. | Speed is doubled on held item loss; boost is lost if it switches, gets new item/Ability. |
| Vital Spirit | Protects the user from Sleep. | This Pokemon cannot fall asleep. Gaining this Ability while asleep cures it. |
| Volt Absorb | Heals the user by 25% of its total HP when hit by an Electric type move. | This Pokemon heals 1/4 of its max HP when hit by Electric moves; Electric immunity. |
| Water Absorb | Heals the user by 25% of its total HP when hit by an Water type move. | This Pokemon heals 1/4 of its max HP when hit by Water moves; Water immunity. |
| Water Veil | Protects the user from Burn. | This Pokemon cannot be burned. Gaining this Ability while burned cures it. |
| White Smoke | Protects the user from stat drops caused by other Pokémon. | Prevents other Pokemon from lowering this Pokemon's stat stages. |
| Wonder Guard | Makes the user immune to damaging moves that are not Super-Effective. | This Pokemon is only damaged by Fire Fang, supereffective moves, indirect damage. |

## 8. Items and other notes

- Item effects (other than King's Rock, Fling power and Natural Gift) were not compared. Check `items.js` in the calc for changed held items.
- Safari Ball: enabled for Gen 4 (Showdown treats it as a later-generation item). Check its effect matches Kaizo: "Used for catching Pokémon. Modifies the catch rate by 1.5x, only usable in the <span data-target="location/greatmarsh">Great Marsh.</span>"
- Cherish Ball: enabled for Gen 4 (Showdown treats it as a later-generation item). Check its effect matches Kaizo: "Used in special distribution events."
- Berserk Gene: enabled for Gen 4 (Showdown treats it as a removed item). Check its effect matches Kaizo: "A consumable held item that increases the Attack stat of the Pokémon immediately."
- Big Nugget: enabled for Gen 4 (Showdown treats it as a later-generation item). Check its effect matches Kaizo: "This item serves no purpose except to be sold."
- Learnsets are replaced entirely with Kaizo's level-up, TM and tutor moves. The Kaizo dex has no egg moves, so Showdown's Gen 4 egg moves were kept.
- Hidden abilities and Gen 3 transfer moves are not available.
