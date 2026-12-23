import { Moves as Generated } from './keypokeinfo/moves';
import { mergeTables } from './keypokeinfo/merge';

const describe = (text: string) => ({ desc: text, shortDesc: text });

const triStatus = (chance: number) => ({
	chance,
	onHit(this: Battle, target: Pokemon, source: Pokemon) {
		const status = this.sample(['brn', 'par', 'frz']);
		target.trySetStatus(status, source);
	},
});

const Custom: import('../../../sim/dex-moves').ModdedMoveDataTable = {
	accelerock: {
		inherit: true,
		...describe("Has increased priority."),
	},
	aeroblast: {
		inherit: true,
		critRatio: 1,
		secondary: triStatus(30),
		...describe("30% chance to paralyze or burn or freeze target."),
	},
	bide: {
		inherit: true,
		target: 'scripted',
		volatileStatus: undefined,
		condition: undefined,
		beforeMoveCallback: undefined,
		damageCallback(pokemon) {
			const lastDamagedBy = pokemon.getLastDamagedBy(true);
			if (lastDamagedBy !== undefined) {
				return (lastDamagedBy.damage * 1.5) || 1;
			}
			return 0;
		},
		onTry(source) {
			const lastDamagedBy = source.getLastDamagedBy(true);
			if (!lastDamagedBy?.thisTurn) return false;
		},
		onModifyTarget(targetRelayVar, source, target, move) {
			const lastDamagedBy = source.getLastDamagedBy(true);
			if (lastDamagedBy) {
				targetRelayVar.target = this.getAtSlot(lastDamagedBy.slot);
			}
		},
	},
	blizzard: {
		inherit: true,
		secondary: { chance: 20, status: 'frz' },
		...describe("Has a 20% chance to freeze the target. If the weather is Hail, this move does not check accuracy."),
	},
	chatter: {
		inherit: true,
		secondary: { chance: 1, volatileStatus: 'confusion' },
		onModifyMove: undefined,
		...describe("Has a 1% chance to confuse the target."),
	},
	copycat: {
		inherit: true,
		// +1 priority comes from the generated data. The generated target ("scripted") aimed Copycat at the foe,
		// which then got to use the copied move itself, so Copycat targets its user, like the vanilla move.
		target: 'self',
		onHit(target, source) {
			// The last move used in the battle before Copycat, by any Pokemon
			const move = this.lastMove;
			if (!move) return false;
			if (move.id === 'drillrun') {
				this.add('message', "As of the most recent Platinum Kaizo Patch, Copycat-ing Drill Run is bugged and will always fail.");
				return false;
			}
			if (move.id === 'hiddenpower' && ['Grass', 'Psychic', 'Flying'].includes(move.type)) {
				return false;
			}
			if (move.flags['failcopycat'] || (this.field.pseudoWeather['gravity'] && move.flags['gravity']) ||
				(source.volatiles['healblock'] && move.flags['heal'])) {
				return false;
			}
			this.actions.useMove(move.id, source);
		},
		...describe("Has increased priority. Causes the user to use the last used move in the battle. " +
			"(Fails if the last used move is Drill Run, HP Grass, HP Psychic, or HP Flying)"),
	},
	hurricane: {
		inherit: true,
		onModifyMove(move) {
			if (this.field.isWeather('raindance')) move.accuracy = true;
		},
		...describe("Has a 30% chance to confuse the target. If the weather is Rain, this move does not check accuracy."),
	},
	iceball: {
		inherit: true,
		basePowerCallback: undefined,
		onAfterMove: undefined,
		condition: undefined,
		onModifyMove(move) {
			if (this.field.isWeather('hail')) move.accuracy = true;
		},
		...describe("If the weather is Hail, this move does not check accuracy."),
	},
	memento: {
		inherit: true,
		boosts: undefined,
		selfdestruct: 'always',
	},
	rage: {
		inherit: true,
		self: undefined,
		basePowerCallback(pokemon, target, move) {
			if (target.beingCalledBack || target.switchFlag) {
				this.debug('Rage damage boost');
				return move.basePower * 2;
			}
			return move.basePower;
		},
		beforeTurnCallback(pokemon) {
			pokemon.addVolatile('rage', pokemon, this.dex.getActiveMove('rage'));
		},
		onModifyMove(move, source, target) {
			if (target?.beingCalledBack || target?.switchFlag) {
				move.accuracy = true;
				move.tracksTarget = true;
			}
		},
		condition: {
			duration: 1,
			onFoeBeforeSwitchOut(pokemon) {
				const source: Pokemon = this.effectState.source;
				if (
					['frz', 'slp'].includes(source.status) || (source.hasAbility('truant') && source.volatiles['truant']) ||
					!source.isAdjacent(pokemon) || !source.hp ||
					(source.volatiles['encore'] && source.volatiles['encore'].move !== 'rage') ||
					!this.queue.cancelMove(source)
				) {
					return;
				}
				if (!pokemon.pursuitActivated) {
					this.add('-activate', pokemon, 'move: Pursuit');
					pokemon.pursuitActivated = true;
				}
				const move = this.dex.getActiveMove('rage');
				source.deductPP(move.id);
				source.moveUsed(move, pokemon.position);
				if (this.actions.useMove(move, source, { target: pokemon, sourceEffect: this.effectState.sourceEffect }) &&
					source.getItem().isChoice) {
					source.addVolatile('choicelock');
				}
			},
		},
	},
	secretpower: {
		inherit: true,
		onModifyMove: undefined,
		...describe("Has a 30% chance to paralyze the target."),
	},
	sheercold: {
		inherit: true,
		ohko: undefined,
		secondary: { chance: 100, status: 'frz' },
		onModifyMove(move) {
			if (this.field.isWeather('hail')) move.accuracy = true;
		},
		...describe("Has a 100% chance to freeze the target. If the weather is Hail, this move does not check accuracy."),
	},
	sketch: {
		inherit: true,
		onTry() {
			if (this.field.weather || this.field.pseudoWeather['gravity']) return false;
		},
		onHit(target, pokemon) {
			return pokemon.transformInto(target);
		},
	},
	skyuppercut: {
		inherit: true,
		onBasePower(basePower, pokemon, target) {
			if (target.volatiles['fly'] || target.volatiles['bounce']) {
				return this.chainModify(2);
			}
		},
		...describe("Power doubles if the target is using Fly or Bounce."),
	},
	suckerpunch: {
		inherit: true,
		onTry: undefined,
		...describe("Has increased priority."),
	},
	thief: {
		inherit: true,
		onAfterHit: undefined,
		...describe("No competitive use."),
	},
	thunder: {
		inherit: true,
		onModifyMove(move) {
			if (this.field.isWeather('raindance')) move.accuracy = true;
		},
		...describe("Has a 30% chance to paralyze the target. If the weather is Rain, this move does not check accuracy."),
	},
	triattack: {
		inherit: true,
		secondary: triStatus(30),
		...describe("30% chance to paralyze or burn or freeze target."),
	},
	uproar: {
		inherit: true,
		condition: {
			inherit: true,
			durationCallback() {
				return this.random(2, 6);
			},
		},
		...describe("Lasts 2-5 turns. Active Pokemon cannot sleep."),
	},
	wringout: {
		inherit: true,
		basePowerCallback: undefined,
		onBasePower(basePower, pokemon, target) {
			if (target.hp * 2 <= target.maxhp) {
				return this.chainModify(2);
			}
		},
		...describe("Power doubles if the target's HP is 50% or less."),
	},
};

/**
 * pkmodscript.js copies Kaizo's in-game target codes, where "scripted" means "depends on the move".
 * In Showdown, "scripted" aims the move at the foe, so these moves hit the wrong Pokemon (e.g. the foe got to use
 * the move called by Sleep Talk or Metronome) or failed outright. They target their user, like the vanilla moves.
 * Copycat gets the same fix in Custom above.
 */
const SELF_TARGETED: IDEntry[] = ['assist', 'magiccoat', 'metronome', 'mirrormove', 'naturepower', 'sleeptalk'];

function fixTargets(table: import('../../../sim/dex-moves').ModdedMoveDataTable) {
	for (const id of SELF_TARGETED) {
		if (!table[id]) throw new Error(`moves.ts SELF_TARGETED: no Kaizo move "${id}"`);
		table[id] = { ...table[id], target: 'self' };
	}
	return table;
}

export const Moves: import('../../../sim/dex-moves').ModdedMoveDataTable = fixTargets(mergeTables(Generated, Custom));
