import { toID } from '../sim/dex-data';
import {
	AGOnlyAbilities, AGOnlyItems, AGOnlyMoves, AGOnlySpeciesAbilities, AGOnlyTMMoves, OURestrictedSets,
} from '../data/mods/platinumkaizo-all/tiers';

type TeamValidator = import('../sim/team-validator').TeamValidator;

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;

const orList = (items: string[]) => (
	items.length > 1 ? `${items.slice(0, -1).join(', ')} or ${items[items.length - 1]}` : items[0]
);

const KaizoOU = {
	mod: 'platinumkaizo-all',
	ruleset: ['Obtainable', '!! EV Limit = 0', 'Species Clause', 'Sleep Clause Mod', 'HP Percentage Mod', 'Cancel Mod'],
	banlist: [
		'AG', 'Uber', ...AGOnlyAbilities,
		...Object.entries(AGOnlySpeciesAbilities).flatMap(([species, abilities]) => (
			abilities.map(ability => `${species} + ${ability}`)
		)),
	],
	checkCanLearn(
		this: TeamValidator, move: Move, species: Species,
		setSources: import('../sim/team-validator').PokemonSources, set: PokemonSet
	) {
		if (AGOnlyTMMoves.map(toID).includes(move.id)) {
			const level = set.level || 100;
			const learnableWithoutTM = this.dex.species.getFullLearnset(species.id).some(({ learnset }) => (
				(learnset[move.id] || []).some(source => (
					!source.startsWith('4M') && !(source.charAt(1) === 'L' && parseInt(source.slice(2)) > level)
				))
			));
			if (!learnableWithoutTM) return ` can't learn ${move.name} (its TM is banned).`;
		}
		const unsketchable: Move = Object.create(move, { flags: { value: { ...move.flags, nosketch: 1 } } });
		const problem = this.checkCanLearn(unsketchable, species, setSources, set);
		if (problem?.includes(`can't be Sketched`)) return ` can't learn ${move.name}.`;
		return problem;
	},
	onValidateSet(this: TeamValidator, set: PokemonSet) {
		const species = this.dex.species.get(set.species);
		const problems = [];
		const item = this.dex.items.get(set.item);
		if (item.exists && AGOnlyItems.map(toID).includes(item.id)) {
			problems.push(`${species.name}'s item ${item.name} is banned.`);
		}
		for (const moveName of set.moves) {
			const move = this.dex.moves.get(moveName);
			if (move.exists && AGOnlyMoves.map(toID).includes(move.id)) {
				problems.push(`${species.name}'s move ${move.name} is banned.`);
			}
		}
		const restricted = OURestrictedSets[species.baseSpecies];
		if (!restricted) return problems;
		if (!restricted.natures.includes(this.dex.natures.get(set.nature).name)) {
			problems.push(`${species.name} must have a ${orList(restricted.natures)} nature to be used in OU (it has ${set.nature || 'no nature'}).`);
		}
		if (restricted.gender && set.gender !== restricted.gender) {
			const genderName = (gender: string) => (gender === 'M' ? 'Male' : gender === 'F' ? 'Female' : 'no gender set');
			problems.push(`${species.name} must be ${genderName(restricted.gender)} to be used in OU (it has ${genderName(set.gender)}).`);
		}
		if (set.name !== restricted.nickname) {
			const current = !set.name || set.name === species.name || set.name === species.baseSpecies ?
				'no nickname' : `the nickname "${set.name}"`;
			problems.push(`${species.name} must be nicknamed exactly "${restricted.nickname}" to be used in OU (it has ${current}).`);
		}
		const lowIVs = STATS.filter(stat => set.ivs[stat] !== 31);
		if (lowIVs.length) {
			problems.push(`${species.name} must have 31 IVs in every stat to be used in OU ` +
				`(${lowIVs.map(stat => `${this.dex.stats.shortNames[stat]} ${set.ivs[stat]}`).join(', ')}).`);
		}
		return problems;
	},
};

export const Formats: import('../sim/dex-formats').FormatList = [
	{
		section: "Platinum Kaizo",
	},
	{
		name: "[Gen 4] Platinum Kaizo OU",
		desc: `Singles with Platinum Kaizo's Pok&eacute;mon, moves, abilities and learnsets. Only Pok&eacute;mon in OU and lower tiers are allowed.`,
		...KaizoOU,
	},
	{
		name: "[Gen 4] Platinum Kaizo Doubles OU",
		desc: `Doubles with Platinum Kaizo's Pok&eacute;mon, moves, abilities and learnsets. Only Pok&eacute;mon in OU and lower tiers are allowed.`,
		gameType: 'doubles',
		...KaizoOU,
	},
];
