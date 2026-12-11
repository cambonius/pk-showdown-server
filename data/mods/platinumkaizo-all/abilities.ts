import { Abilities as Generated } from './keypokeinfo/abilities';
import { mergeTables } from './keypokeinfo/merge';

const Custom: import('../../../sim/dex-abilities').ModdedAbilityDataTable = {
};

export const Abilities: import('../../../sim/dex-abilities').ModdedAbilityDataTable = mergeTables(Generated, Custom);
