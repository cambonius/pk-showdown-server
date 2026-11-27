// Platinum Kaizo formats. These are the only formats on this server (see config/formats.ts).
// The client's teambuilder recognises any format with "Platinum Kaizo" in its name and shows Kaizo data for it.
// Tiers and tier-based restrictions are defined in data/mods/platinumkaizo-all/tiers.ts.

import {AGOnlyAbilities, OURestrictedSets} from '../data/mods/platinumkaizo-all/tiers';

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;

/** OU restrictions, shared by the singles and doubles OU formats. */
const KaizoOU = {
	mod: 'platinumkaizo-all',
	ruleset: ['Obtainable', 'Species Clause', 'Sleep Clause Mod', 'HP Percentage Mod', 'Cancel Mod'],
	banlist: ['AG', 'Uber', ...AGOnlyAbilities],
	// Lower-tier formats that include an OU format in their ruleset inherit this check too.
	onValidateSet(this: import('../sim/team-validator').TeamValidator, set: PokemonSet) {
		const species = this.dex.species.get(set.species);
		const nature = OURestrictedSets[species.baseSpecies];
		if (!nature) return;
		const problems = [];
		if (this.dex.natures.get(set.nature).name !== nature) {
			problems.push(`${species.name} must have a ${nature} nature to be used in OU (it has ${set.nature || 'no nature'}).`);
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
