import {Learnsets as Generated} from './keypokeinfo/learnsets';
import {mergeTables} from './keypokeinfo/merge';

const Custom: import('../../../sim/dex-species').ModdedLearnsetDataTable = {
};

export const Learnsets: import('../../../sim/dex-species').ModdedLearnsetDataTable = mergeTables(Generated, Custom);
