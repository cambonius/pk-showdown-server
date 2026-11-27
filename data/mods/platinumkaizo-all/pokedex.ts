import {Pokedex as Generated} from './generated/pokedex';
import {mergeTables} from './generated/merge';

/**
 * Hand-written Platinum Kaizo changes. Entries here are merged over the generated data
 * (field by field), so you only need to write what the generator couldn't. See REVIEW.md.
 */
const Custom: import('../../../sim/dex-species').ModdedSpeciesDataTable = {
};

export const Pokedex: import('../../../sim/dex-species').ModdedSpeciesDataTable = mergeTables(Generated, Custom);
