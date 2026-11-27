import {Moves as Generated} from './generated/moves';
import {mergeTables} from './generated/merge';

/**
 * Hand-written Platinum Kaizo changes. Entries here are merged over the generated data
 * (field by field), so you only need to write what the generator couldn't. See REVIEW.md.
 */
const Custom: import('../../../sim/dex-moves').ModdedMoveDataTable = {
};

export const Moves: import('../../../sim/dex-moves').ModdedMoveDataTable = mergeTables(Generated, Custom);
