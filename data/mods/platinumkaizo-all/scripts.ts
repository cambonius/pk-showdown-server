import { toID } from '../../../sim/dex-data';
import { KaizoTiers } from './tiers';

export const Scripts: ModdedBattleScriptsData = {
	inherit: 'gen4pt',
	init() {
		// Moves use their exact Platinum Kaizo PP: no PP Ups, so max PP is never a fraction (e.g. 1 * 8/5 = 1.6).
		for (const id in this.data.Moves) {
			if (!this.data.Moves[id].noPPBoosts) this.modData('Moves', id).noPPBoosts = true;
			// Typed Hidden Powers (always 70 BP) are removed; only plain Hidden Power, whose type depends on IVs, stays.
			if (id !== 'hiddenpower' && toID(this.data.Moves[id].placeholderFor) === 'hiddenpower') {
				this.modData('Moves', id).isNonstandard = 'Past';
			}
		}

		const assigned: { [baseSpeciesId: string]: string } = {};
		for (const tier in KaizoTiers) {
			for (const name of KaizoTiers[tier]) {
				const id = toID(name);
				if (!this.data.Pokedex[id]) throw new Error(`tiers.ts: unknown Pokémon "${name}"`);
				if (assigned[id]) throw new Error(`tiers.ts: "${name}" is in both ${assigned[id]} and ${tier}`);
				assigned[id] = tier;
			}
		}

		const isGen4 = (id: string) => {
			const entry = this.data.Pokedex[id];
			return !!entry && entry.num >= 1 && entry.num <= 493 && !entry.isNonstandard;
		};
		for (const id in this.data.FormatsData) {
			const species = this.data.Pokedex[id];
			const vanillaTier = this.data.FormatsData[id].tier;
			if (!isGen4(id) || !vanillaTier || ['Illegal', 'Unreleased'].includes(vanillaTier)) continue;

			let tier = assigned[toID(species.baseSpecies || species.name)];
			if (!tier) {
				const canEvolve = (species.evos || []).some(evo => isGen4(toID(evo)));
				tier = canEvolve ? (species.prevo ? 'NFE' : 'LC') : 'OU';
			}
			this.modData('FormatsData', id).tier = tier;
		}
	},
};
