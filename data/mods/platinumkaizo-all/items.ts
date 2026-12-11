import {Items as Generated} from './keypokeinfo/items';
import {mergeTables} from './keypokeinfo/merge';

const Custom: import('../../../sim/dex-items').ModdedItemDataTable = {
};

export const Items: import('../../../sim/dex-items').ModdedItemDataTable = mergeTables(Generated, Custom);
