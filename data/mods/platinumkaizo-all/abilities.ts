import {Abilities as Generated} from './generated/abilities';
import {mergeTables} from './generated/merge';

/**
 * Hand-written Platinum Kaizo ability changes. Entries here are merged over the generated data
 * (field by field). The generator only copies Kaizo's ability descriptions, because it can't tell
 * which abilities Kaizo changed: compare the Abilities table in REVIEW.md and add changed ones here, e.g.
 *
 *	swiftswim: {
 *		inherit: true,
 *		onModifySpe(spe, pokemon) { ... },
 *	},
 */
const Custom: import('../../../sim/dex-abilities').ModdedAbilityDataTable = {
};

export const Abilities: import('../../../sim/dex-abilities').ModdedAbilityDataTable = mergeTables(Generated, Custom);
