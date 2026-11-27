import {Items as Generated} from './generated/items';
import {mergeTables} from './generated/merge';

/**
 * Hand-written Platinum Kaizo changes. Entries here are merged over the generated data
 * (field by field), so you only need to write what the generator couldn't. See REVIEW.md.
 */
const Custom: import('../../../sim/dex-items').ModdedItemDataTable = {
};

export const Items: import('../../../sim/dex-items').ModdedItemDataTable = mergeTables(Generated, Custom);
