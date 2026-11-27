import {Learnsets as Generated} from './generated/learnsets';
import {mergeTables} from './generated/merge';

/**
 * Hand-written Platinum Kaizo changes. Entries here are merged over the generated data
 * (field by field), so you only need to write what the generator couldn't. See REVIEW.md.
 */
const Custom: import('../../../sim/dex-species').ModdedLearnsetDataTable = {
};

export const Learnsets: import('../../../sim/dex-species').ModdedLearnsetDataTable = mergeTables(Generated, Custom);
