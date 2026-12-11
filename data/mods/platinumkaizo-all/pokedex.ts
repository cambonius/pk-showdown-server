import { Pokedex as Generated } from './keypokeinfo/pokedex';
import { mergeTables } from './keypokeinfo/merge';

const Custom: import('../../../sim/dex-species').ModdedSpeciesDataTable = {
};

export const Pokedex: import('../../../sim/dex-species').ModdedSpeciesDataTable = mergeTables(Generated, Custom);
