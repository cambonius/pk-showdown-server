import {Learnsets as Generated} from './keypokeinfo/learnsets';
import {mergeTables} from './keypokeinfo/merge';

const Custom: import('../../../sim/dex-species').ModdedLearnsetDataTable = {
};

/*
 * The rules below are applied after merging, so they survive regenerating keypokeinfo/ with pkmodscript.js.
 */

/**
 * Extra moves made legal on specific species, as move tutor moves (4T).
 * Added after the removals below, and a tutor source also gets around the OU ban on AG-only TMs (e.g. Roost).
 * (Don't put these in Custom above: mergeTables would replace the species' whole learnset.)
 */
const ADDED_MOVES: { [speciesid: string]: string[] } = {
	charizard: ['crosschop', 'roost', 'twister', 'skyattack'],
	milotic: ['aurasphere', 'moonlight'],
	kangaskhan: ['fakeout', 'milkdrink'],
	alakazam: ['earthpower'],
	steelix: ['glare', 'headsmash'],
};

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

type LearnsetTable = import('../../../sim/dex-species').ModdedLearnsetDataTable;
type MoveSource = import('../../../sim/dex-species').MoveSource;

function removeMoves(table: LearnsetTable) {
	for (const id of Object.keys(table) as IDEntry[]) {
		const original = table[id]?.learnset;
		if (!original) continue;
		let changed = false;
		const learnset: typeof original = {};
		for (const [move, sources] of Object.entries(original) as [IDEntry, MoveSource[]][]) {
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

function addMoves(table: LearnsetTable) {
	for (const [id, moves] of Object.entries(ADDED_MOVES) as [IDEntry, IDEntry[]][]) {
		if (!table[id]?.learnset) throw new Error(`learnsets.ts ADDED_MOVES: no Kaizo learnset for "${id}"`);
		const learnset = {...table[id].learnset};
		for (const move of moves) {
			const sources = learnset[move] || [];
			if (!sources.includes('4T')) learnset[move] = [...sources, '4T'];
		}
		table[id] = {...table[id], learnset};
	}
	return table;
}

export const Learnsets: import('../../../sim/dex-species').ModdedLearnsetDataTable =
	addMoves(removeMoves(mergeTables(Generated, Custom)));
