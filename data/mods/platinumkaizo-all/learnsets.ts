import {Learnsets as Generated} from './keypokeinfo/learnsets';
import {mergeTables} from './keypokeinfo/merge';

const Custom: import('../../../sim/dex-species').ModdedLearnsetDataTable = {
};

/*
 * Both rules below are applied after merging, so they survive regenerating keypokeinfo/ with pkmodscript.js.
 */

/** Moves taken out of every learnset, except for the listed species. */
const REMOVED_MOVES: { [moveid: string]: string[] } = {
	curse: ['spiritomb', 'shedinja'],
	dragondance: [],
	// Trainer-only move: pkmodscript.js gives it to species that use it in Kaizo trainer sets
	solardashbeam: [],
};

/**
 * Platinum Kaizo has no egg moves: Pokemon only get their Kaizo level-up, TM and tutor moves.
 * pkmodscript.js copies egg moves (4E) from the vanilla Showdown learnsets, so they're stripped here.
 */
const REMOVE_EGG_MOVES = true;

function removeMoves(table: import('../../../sim/dex-species').ModdedLearnsetDataTable) {
	for (const id in table) {
		const original = table[id]?.learnset;
		if (!original) continue;
		let changed = false;
		const learnset: typeof original = {};
		for (const [move, sources] of Object.entries(original)) {
			if (REMOVED_MOVES[move] && !REMOVED_MOVES[move].includes(id)) {
				changed = true;
				continue;
			}
			const kept = REMOVE_EGG_MOVES ? sources.filter(source => source !== '4E') : sources;
			if (kept.length !== sources.length) changed = true;
			if (kept.length) learnset[move] = kept;
		}
		if (changed) table[id] = {...table[id], learnset};
	}
	return table;
}

export const Learnsets: import('../../../sim/dex-species').ModdedLearnsetDataTable =
	removeMoves(mergeTables(Generated, Custom));
