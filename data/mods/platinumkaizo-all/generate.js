#!/usr/bin/env node
// @ts-nocheck: a Node build script, not part of the server; Showdown's tsc also checks .js files in data/
'use strict';
/**
 * Platinum Kaizo mod generator
 *
 * Reads the Platinum Kaizo calc's dex data (PK-Showdown-Server/src/js/data/dex/*.js),
 * compares it against Showdown's own Gen 4 Platinum data (mod `gen4pt`), and writes only
 * the differences into `generated/*.ts` using `inherit: true`.
 *
 * Files in `generated/` and REVIEW.md are rewritten on every run. Hand-written code belongs in
 * the top-level pokedex.ts / moves.ts / abilities.ts / items.ts / learnsets.ts files, which
 * merge their `Custom` tables over the generated ones and are never overwritten.
 *
 * Usage, from the pokemon-showdown folder (Showdown must have been built once with `node build`):
 *   node data/mods/platinumkaizo-all/generate.js [path/to/PK-Showdown-Server/src/js/data/dex]
 * then run `node build` again so the server picks up the changes.
 */

const fs = require('fs');
const vm = require('vm');
const path = require('path');

const MOD_DIR = __dirname;
const MOD_ID = path.basename(MOD_DIR);
const OUT_DIR = path.join(MOD_DIR, 'generated');
const PS_ROOT = path.resolve(MOD_DIR, '../../..');
const KAIZO_DIR = path.resolve(
	process.argv[2] || path.join(PS_ROOT, '../PK-Showdown-Server/src/js/data/dex')
);
const PARENT_MOD = 'gen4pt';

// ---------------------------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------------------------

function loadKaizo(file, globalName) {
	const ctx = {};
	vm.createContext(ctx);
	const src = fs.readFileSync(path.join(KAIZO_DIR, file), 'utf8');
	vm.runInContext(`${src};\nthis.__data = ${globalName};`, ctx, {filename: file});
	return ctx.__data;
}

const K = {
	// `none` (num 0) is the calc's "-----" placeholder
	species: Object.fromEntries(Object.entries(loadKaizo('species.js', 'SPECIES')).filter(([, s]) => s.num > 0)),
	moves: loadKaizo('moves.js', 'MOVES'),
	abilities: loadKaizo('abilities.js', 'ABILITIES'),
	items: loadKaizo('items.js', 'ITEMS'),
};

let Dex;
try {
	({Dex} = require(path.join(PS_ROOT, 'dist/sim/dex')));
} catch (e) {
	console.error(`Could not load Showdown from ${PS_ROOT}/dist. Run "node build" in pokemon-showdown first.`);
	throw e;
}
const dex = Dex.mod(PARENT_MOD);
const TEXT = Dex.loadTextData();

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

const toID = s => `${s}`.toLowerCase().replace(/[^a-z0-9]+/g, '');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const typeName = t => (t === 'mystery' ? '???' : cap(t));
const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const STAT_NAMES = {
	'attack': 'atk', 'defense': 'def', 'special attack': 'spa', 'special defense': 'spd',
	'sp. atk': 'spa', 'sp. def': 'spd', 'speed': 'spe', 'accuracy': 'accuracy',
	'evasion': 'evasion', 'evasiveness': 'evasion',
};

/** Kaizo dex IDs that are spelled differently from Showdown's, or are calc-only helper entries. */
const MOVE_RENAMES = {
	vicegrip: 'visegrip',
	hijumpkick: 'highjumpkick',
	faintattack: 'feintattack',
	smellingsalt: 'smellingsalts',
	solar_beam: 'solarbeam',
};
function psMoveID(kaizoID) {
	if (MOVE_RENAMES[kaizoID]) return MOVE_RENAMES[kaizoID];
	if (kaizoID.startsWith('weatherball')) return 'weatherball';
	if (kaizoID.startsWith('hiddenpower')) return 'hiddenpower';
	return kaizoID;
}

function shortDescOf(table, id) {
	const t = TEXT[table][id];
	if (!t) return '';
	for (const gen of ['gen4', 'gen5', 'gen6', 'gen7', 'gen8']) {
		if (t[gen] && (t[gen].shortDesc || t[gen].desc)) return t[gen].shortDesc || t[gen].desc;
	}
	return t.shortDesc || t.desc || '';
}

const sortKeys = obj => (obj ? Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b))) : obj);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isGen4Move = m => m.exists && m.num > 0 && m.gen <= 4 && !m.isNonstandard;

// ---------------------------------------------------------------------------------------------
// TypeScript serializer
// ---------------------------------------------------------------------------------------------

/** Marks a value as raw code (e.g. a method) that is emitted verbatim instead of serialized. */
const code = src => ({__code: src});

function serKey(k) {
	return /^[A-Za-z_$][\w$]*$/.test(k) || /^\d+$/.test(k) ? k : JSON.stringify(k);
}
function isPrimitive(v) {
	return v === null || v === undefined || ['string', 'number', 'boolean'].includes(typeof v);
}
function ser(v, ind) {
	const pad = '\t'.repeat(ind);
	if (v === undefined) return 'undefined';
	if (isPrimitive(v)) return JSON.stringify(v);
	if (Array.isArray(v)) {
		if (v.every(isPrimitive)) return `[${v.map(x => ser(x, 0)).join(', ')}]`;
		return `[\n${v.map(x => `${pad}\t${ser(x, ind + 1)},`).join('\n')}\n${pad}]`;
	}
	const keys = Object.keys(v);
	if (!keys.length) return '{}';
	const values = keys.map(k => v[k]);
	if (values.every(isPrimitive) && keys.length <= 8) {
		return `{ ${keys.map(k => `${serKey(k)}: ${ser(v[k], 0)}`).join(', ')} }`;
	}
	const lines = keys.map(k => {
		const val = v[k];
		if (val && val.__code) return val.__code.split('\n').map(l => `${pad}\t${l}`).join('\n') + ',';
		return `${pad}\t${serKey(k)}: ${ser(val, ind + 1)},`;
	});
	return `{\n${lines.join('\n')}\n${pad}}`;
}

function writeTable(file, exportName, simModule, typeName, table) {
	const body = ser(table, 0);
	const src = `// AUTO-GENERATED by ../generate.js from the Platinum Kaizo calc dex. Do not edit:\n` +
		`// rerunning the generator overwrites this file. Put hand-written changes in ../${file}.\n` +
		`\nexport const ${exportName}: import('../../../../sim/${simModule}').${typeName} = ${body};\n`;
	fs.writeFileSync(path.join(OUT_DIR, file), src);
}

// ---------------------------------------------------------------------------------------------
// Moves
// ---------------------------------------------------------------------------------------------

const FLAG_MAP = {
	Contact: 'contact', Protect: 'protect', MirrorMove: 'mirror', Punch: 'punch',
	MagicCoat: 'reflectable', Sound: 'sound',
};
const MAPPED_FLAGS = Object.values(FLAG_MAP);
const KAIZO_TARGETS = [
	'normal', 'allAdjacentFoes', 'self', 'allAdjacent', 'allySide', 'scripted', 'all', 'foeSide', 'randomNormal',
];

/** Showdown move fields that carry behaviour the effect parser can't model. */
const COMPLEX_KEYS = [
	'condition', 'damage', 'ohko', 'selfdestruct', 'selfSwitch', 'forceSwitch', 'heal', 'sideCondition',
	'slotCondition', 'weather', 'pseudoWeather', 'terrain', 'thawsTarget', 'hasCrashDamage', 'isFutureMove',
	'struggleRecoil', 'status', 'boosts', 'willCrit', 'ignoreDefensive', 'ignoreEvasion', 'ignoreAbility',
	'breaksProtect', 'stallingMove', 'sleepUsable', 'overrideOffensivePokemon', 'overrideOffensiveStat',
	'overrideDefensiveStat',
];
function complexParts(m) {
	const parts = [];
	for (const k of Object.keys(m)) {
		if (typeof m[k] === 'function') parts.push(k);
	}
	for (const k of COMPLEX_KEYS) {
		if (m[k] !== undefined && m[k] !== null && m[k] !== false) parts.push(k);
	}
	if (m.volatileStatus && m.volatileStatus !== 'partiallytrapped') parts.push('volatileStatus');
	return [...new Set(parts)];
}

function statList(text) {
	const ids = text.replace(/ stats?$/, '').split(/,? and |, /).map(s => STAT_NAMES[s.trim().toLowerCase()]);
	return ids.every(Boolean) ? ids : null;
}

/**
 * Turns one sentence of Kaizo effect text into structured data on `out`.
 * Returns false if the sentence isn't recognised.
 */
function parseSentence(s, out) {
	let m;
	if (/^No additional effect\.?$/i.test(s)) return true;
	if (/^Always lasts for 5 turns if the user is holding a Grip Claw\.?$/i.test(s)) return true;
	// Covered by the accuracy / priority numbers
	if (/^Never misses, except if the target is in a semi-invulnerable turn\.?$/i.test(s)) return true;
	if (/^Has increased priority\.?$/i.test(s)) return true;

	if ((m = /^Hits \d+(?: to \d+)? times, (has .+)$/i.exec(s))) return parseSentence(cap(m[1]), out);
	if ((m = /^Thaws the user, and (has .+)$/i.exec(s))) {
		out.defrost = true;
		return parseSentence(cap(m[1]), out);
	}
	if ((m = /^Has an? (\d+)% chance to cause the target to flinch\.?$/i.exec(s))) {
		out.secondaries.push({chance: +m[1], volatileStatus: 'flinch'});
		return true;
	}
	if ((m = /^Has an? (\d+)% chance to (?:increase|raise) all (?:of )?the user's stats by (\d+) stages?(?: each)?\.?$/i.exec(s))) {
		const n = +m[2];
		out.secondaries.push({chance: +m[1], self: {boosts: {atk: n, def: n, spa: n, spd: n, spe: n}}});
		return true;
	}

	if ((m = /^Has an? (\d+)% chance to (burn|paralyze|poison|badly poison|freeze|confuse|flinch|make the target flinch)(?: the target)?\.?$/i.exec(s))) {
		const chance = +m[1];
		const what = m[2].toLowerCase();
		const status = {burn: 'brn', paralyze: 'par', poison: 'psn', 'badly poison': 'tox', freeze: 'frz'}[what];
		if (status) out.secondaries.push({chance, status});
		else out.secondaries.push({chance, volatileStatus: what === 'confuse' ? 'confusion' : 'flinch'});
		return true;
	}
	if ((m = /^Has an? (\d+)% chance to (lower|decrease|raise|increase|boost) the (target|user)'s (.+?) by (\d+) stages?\.?$/i.exec(s))) {
		const chance = +m[1];
		const sign = /lower|decrease/i.test(m[2]) ? -1 : 1;
		const stats = statList(m[4]);
		if (!stats) return false;
		const boosts = {};
		for (const st of stats) boosts[st] = sign * +m[5];
		if (m[3].toLowerCase() === 'target') {
			out.secondaries.push({chance, boosts});
		} else if (chance === 100) {
			out.self = {boosts};
		} else {
			out.secondaries.push({chance, self: {boosts}});
		}
		return true;
	}
	if ((m = /^The user takes (\d+)% of the damage dealt\b.*recoil\.?$/i.exec(s))) {
		const pct = +m[1];
		out.recoil = pct === 25 ? [1, 4] : pct === 50 ? [1, 2] : pct === 33 ? [1, 3] : [pct, 100];
		return true;
	}
	if ((m = /^The user takes (\d+)\/(\d+) of the damage dealt\b.*recoil\.?$/i.exec(s))) {
		out.recoil = [+m[1], +m[2]];
		return true;
	}
	if ((m = /^Heals the user by (\d+)% of the damage dealt\b.*\.?$/i.exec(s))) {
		const pct = +m[1];
		out.drain = pct === 50 ? [1, 2] : pct === 75 ? [3, 4] : [pct, 100];
		return true;
	}
	if (/^Has an increased critical hit ratio\.?$/i.test(s) || /^High critical hit ratio\.?$/i.test(s)) {
		out.critRatio = 2;
		return true;
	}
	if ((m = /^Hits (?:up to |\d+ to )?(\d+) times, in(?:c)?reasing (?:in |the )?base power\b.*\.?$/i.exec(s))) {
		out.rising = +m[1];
		return true;
	}
	if (/^Hits \d+(?: to \d+)? times\.?$/i.test(s)) return true; // handled by the `hits` field
	if (/^Traps the target and causes it to lose 1\/16 of its maximum HP\b.*for 2-5 turns\.?$/i.test(s)) {
		out.trap = true;
		return true;
	}
	return false;
}

/** Kaizo dex description as plain text, without HTML or the notes about the game's AI. */
function kaizoText(html) {
	if (!html) return '';
	return `${html}`
		.replace(/<i>[\s\S]*?<\/i>/g, '')
		.replace(/<\/?(?:td|th|tr)[^>]*>/g, ' ')
		.replace(/<[^>]+>/g, '')
		.replace(/\.(?=[A-Z])/g, '. ')
		.replace(/\s+/g, ' ')
		.trim();
}

function parseEffect(text) {
	const clean = (text || '')
		.replace(/<i>[\s\S]*?<\/i>/g, '') // AI notes such as "(Uses vanilla Superpower AI ...)"
		.replace(/<[^>]+>/g, '')
		.replace(/\s+/g, ' ')
		.trim();
	const out = {
		secondaries: [], self: null, recoil: null, drain: null, critRatio: 1, trap: false, rising: 0, defrost: false,
	};
	const unparsed = [];
	for (const s of clean.split(/(?<=\.)\s+/).map(x => x.trim()).filter(Boolean)) {
		if (!parseSentence(s, out)) unparsed.push(s);
	}
	return {out, unparsed, clean};
}

function normSecondary(s) {
	const extra = Object.keys(s).filter(k => !['chance', 'status', 'volatileStatus', 'boosts', 'self'].includes(k));
	return JSON.stringify([s.chance, s.status || '', s.volatileStatus || '', sortKeys(s.boosts) || '',
		sortKeys(s.self && s.self.boosts) || '', extra.length ? 'complex' : '']);
}
function normSelf(self) {
	if (!self) return '';
	return JSON.stringify({...self, boosts: sortKeys(self.boosts)});
}
const ratio = r => (r ? Math.round((r[0] / r[1]) * 1000) / 1000 : 0);
const normHits = h => (h ? JSON.stringify(h) : '');

const review = {
	untranslated: [], // [id, kaizoText, psText]
	customLogic: [], // [id, parts, kaizoText, psText]
	newMoves: [],
	removedMoves: [],
	special: [],
	evolutions: [],
	items: [],
};

function buildMoves() {
	const out = {};
	const kaizoMoveIDs = new Set();
	const kingsRock = new Set();

	for (const km of Object.values(K.moves)) {
		if (!km.available) continue;
		const id = psMoveID(km.id);
		kaizoMoveIDs.add(id);
		if ((km.flags || []).includes('KingsRock')) kingsRock.add(id);
		const pm = dex.moves.get(id);
		if (!pm.exists) throw new Error(`Kaizo move "${km.name}" (${km.id}) has no Showdown equivalent`);
		const e = {};
		const isNew = !isGen4Move(pm);
		if (isNew) {
			e.isNonstandard = null;
			e.gen = 4;
			review.newMoves.push([id, km.name, km.effect, shortDescOf('Moves', id)]);
		}

		// --- plain numbers ---
		const type = typeName(km.type);
		if (type !== pm.type) e.type = type;
		const category = cap(km.category);
		if (category !== pm.category) e.category = category;
		const bpIsPlaceholder = km.basePower <= 1 && pm.basePower <= 1;
		if (!bpIsPlaceholder && km.basePower !== pm.basePower) e.basePower = km.basePower;
		const acc = km.accuracy === 0 ? true : km.accuracy;
		if (acc !== pm.accuracy) e.accuracy = acc;
		if (km.pp !== pm.pp) e.pp = km.pp;
		if (km.priority !== pm.priority) e.priority = km.priority;
		// The Kaizo dex only has these target labels, and uses "normal" for ones it can't express
		// (adjacentAllyOrSelf, adjacentAlly, allyTeam, ...), so only trust it for targets it can label.
		const sameTarget = km.target === pm.target || (km.target === 'normal' && pm.target === 'any');
		if (!sameTarget && KAIZO_TARGETS.includes(pm.target)) e.target = km.target;

		// --- flags ---
		const flags = {};
		for (const [f, v] of Object.entries(pm.flags)) if (!MAPPED_FLAGS.includes(f)) flags[f] = v;
		for (const kf of km.flags || []) if (FLAG_MAP[kf]) flags[FLAG_MAP[kf]] = 1;

		// --- effect text ---
		if (km.category !== 'status') {
			const {out: fx, unparsed, clean} = parseEffect(km.effect);
			const kaizoHits = km.hits === 1 ? null : km.hits;
			if (fx.rising) {
				e.multihit = fx.rising;
				e.multiaccuracy = true;
				e.basePowerCallback = code(
					`basePowerCallback(pokemon, target, move) {\n\treturn ${km.basePower} * move.hit;\n}`
				);
				review.special.push([id, `${km.basePower} → ${km.basePower * 2} → ${km.basePower * 3} BP per hit, each hit checks accuracy`]);
			} else if (normHits(kaizoHits) !== normHits(pm.multihit)) {
				e.multihit = kaizoHits;
			}

			const psText = shortDescOf('Moves', id);
			const parts = complexParts(pm).filter(p => !(fx.rising && p === 'basePowerCallback'));
			if (unparsed.length) {
				const numbers = Object.keys(e).filter(k => !['isNonstandard', 'gen'].includes(k));
				review.untranslated.push([id, km.name, clean, psText, unparsed, numbers]);
			} else {
				if (fx.defrost) flags.defrost = 1;
				// Secondaries
				const want = fx.secondaries.map(normSecondary).sort();
				const have = (pm.secondaries || []).map(normSecondary).sort();
				let changedFx = false;
				if (!same(want, have)) {
					changedFx = true;
					e.secondary = fx.secondaries.length === 1 ? fx.secondaries[0] : undefined;
					if (fx.secondaries.length > 1) e.secondaries = fx.secondaries;
					else if ((dex.data.Moves[id] || {}).secondaries) e.secondaries = undefined; // raw data may use `secondaries`
				}
				// Self effects: stat drops, recharge, Outrage-style locking
				if (normSelf(fx.self) !== normSelf(pm.self)) {
					changedFx = true;
					e.self = fx.self || undefined;
					if (pm.self && pm.self.volatileStatus === 'mustrecharge') delete flags.recharge;
				}
				if (ratio(fx.recoil) !== ratio(pm.recoil)) {
					changedFx = true;
					e.recoil = fx.recoil || undefined;
				}
				if (ratio(fx.drain) !== ratio(pm.drain)) {
					changedFx = true;
					e.drain = fx.drain || undefined;
				}
				if (fx.critRatio !== (pm.critRatio || 1)) {
					changedFx = true;
					e.critRatio = fx.critRatio;
				}
				const psTrap = pm.volatileStatus === 'partiallytrapped';
				if (fx.trap !== psTrap) {
					changedFx = true;
					e.volatileStatus = fx.trap ? "partiallytrapped" : undefined;
				}
				// Kaizo's text fully describes a different move (e.g. Swallow becoming a trapping attack),
				// so Showdown's leftover custom logic would be wrong: remove it.
				if (changedFx && parts.length) {
					for (const p of parts) e[p] = undefined;
					review.customLogic.push([id, km.name, parts, clean, psText]);
				}
			}
		}

		const psFlagsMapped = MAPPED_FLAGS.filter(f => pm.flags[f]).sort().join();
		const kaizoFlagsMapped = MAPPED_FLAGS.filter(f => flags[f]).sort().join();
		if (psFlagsMapped !== kaizoFlagsMapped || !!flags.recharge !== !!pm.flags.recharge ||
			!!flags.defrost !== !!pm.flags.defrost) {
			e.flags = flags;
		}

		// Kaizo's own description, shown by the client's teambuilder and battle tooltips
		const text = kaizoText(km.effect);
		if (text) {
			e.desc = text;
			e.shortDesc = text;
		}

		if (Object.keys(e).length) out[id] = {inherit: true, ...e};
	}

	// Gen 4 moves that Kaizo removed
	for (const pm of dex.moves.all()) {
		if (!isGen4Move(pm) || kaizoMoveIDs.has(pm.id)) continue;
		if (pm.id.startsWith('hiddenpower')) continue; // typed Hidden Power variants
		out[pm.id] = {inherit: true, isNonstandard: 'Past'};
		review.removedMoves.push(pm.name);
	}

	return {moves: sortKeys(out), kaizoMoveIDs, kingsRock};
}

// ---------------------------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------------------------

function buildItems(kingsRock) {
	const out = {};
	// King's Rock: Gen 4 uses a hard-coded list of moves it affects. Rebuild it from the Kaizo flags.
	const psKR = dex.items.get('kingsrock');
	const psList = new Set((psKR.onModifyMove.toString().match(/'([a-z0-9]+)'|"([a-z0-9]+)"/g) || [])
		.map(s => s.slice(1, -1)));
	const kaizoList = [...kingsRock].sort();
	if (!same(kaizoList, [...psList].sort())) {
		out.kingsrock = {
			inherit: true,
			onModifyMove: code(
				`onModifyMove(move) {\n` +
				`\tconst affectedByKingsRock = [\n` +
				kaizoList.map(id => `\t\t'${id}',`).join('\n') + '\n' +
				`\t];\n` +
				`\tif (affectedByKingsRock.includes(move.id)) {\n` +
				`\t\tif (!move.secondaries) move.secondaries = [];\n` +
				`\t\tmove.secondaries.push({\n\t\t\tchance: 10,\n\t\t\tvolatileStatus: 'flinch',\n\t\t});\n` +
				`\t}\n` +
				`}`
			),
		};
	}

	const gen4ItemNums = new Set(dex.items.all().filter(i => i.gen <= 4 && !i.isNonstandard).map(i => i.num));
	for (const ki of Object.values(K.items)) {
		const pi = dex.items.get(ki.id);
		if (!pi.exists) continue; // key items, medicine etc. that Showdown doesn't model
		const e = {};
		if (pi.gen > 4 || pi.isNonstandard) {
			// Items Kaizo has that Showdown treats as another generation's (e.g. Berserk Gene). Skip later
			// renames of items Gen 4 already has (Leek is Gen 8's name for Stick).
			if (gen4ItemNums.has(pi.num)) continue;
			e.isNonstandard = null;
			e.gen = 4;
			review.items.push([pi.name, 'enabled for Gen 4 (Showdown treats it as a ' +
				`${pi.isNonstandard === 'Past' ? 'removed' : 'later-generation'} item). Check its effect matches Kaizo: "${ki.desc}"`]);
		}
		const flingBP = Array.isArray(ki.fling) ? +ki.fling[1] || 0 : 0;
		const psFlingBP = (pi.fling && pi.fling.basePower) || 0;
		if (flingBP && flingBP !== psFlingBP) e.fling = {...(pi.fling || {}), basePower: flingBP};
		else if (!flingBP && psFlingBP) review.items.push([pi.name, `Kaizo dex lists no Fling power; Showdown has ${psFlingBP}. Left as Showdown's.`]);
		if (Array.isArray(ki.naturalGift) && +ki.naturalGift[0] > 0) {
			const ng = {basePower: +ki.naturalGift[0], type: typeName(`${ki.naturalGift[1]}`)};
			if (!same(ng, pi.naturalGift && {basePower: pi.naturalGift.basePower, type: pi.naturalGift.type})) {
				e.naturalGift = ng;
			}
		}
		const text = kaizoText(ki.desc);
		if (text) {
			e.desc = text;
			e.shortDesc = text;
		}
		if (Object.keys(e).length) out[pi.id] = {...(out[pi.id] || {inherit: true}), ...e};
	}
	return sortKeys(out);
}

// ---------------------------------------------------------------------------------------------
// Abilities (descriptions only: the generator can't tell which abilities Kaizo changed)
// ---------------------------------------------------------------------------------------------

function buildAbilities() {
	const out = {};
	for (const ka of Object.values(K.abilities)) {
		const pa = dex.abilities.get(ka.id);
		if (!pa.exists) continue;
		const text = kaizoText(ka.desc && ka.desc.battle);
		if (text) out[pa.id] = {inherit: true, desc: text, shortDesc: text};
	}
	return sortKeys(out);
}

// ---------------------------------------------------------------------------------------------
// Species and learnsets
// ---------------------------------------------------------------------------------------------

function genderData(str) {
	if (!str) return null;
	if (str === 'Genderless') return {gender: 'N'};
	if (str === '100% Male') return {gender: 'M'};
	if (str === '100% Female') return {gender: 'F'};
	const m = /([\d.]+)% Male, ([\d.]+)% Female/.exec(str);
	return m ? {genderRatio: {M: +m[1] / 100, F: +m[2] / 100}} : null;
}

function abilityName(id) {
	const a = dex.abilities.get(id);
	if (!a.exists) throw new Error(`Unknown ability ${id}`);
	return a.name;
}

function buildPokedex() {
	const out = {};

	// Kaizo evolution data lives on the pre-evolution; index it by the evolved species
	const evoInto = {};
	for (const ks of Object.values(K.species)) {
		for (const evo of ks.evos || []) (evoInto[evo.species] = evoInto[evo.species] || []).push({from: ks.id, ...evo});
	}

	for (const ks of Object.values(K.species)) {
		const ps = dex.species.get(ks.id);
		if (!ps.exists) throw new Error(`Kaizo species ${ks.id} has no Showdown equivalent`);
		const e = {};

		const types = ks.types.map(typeName);
		if (!same(types, ps.types)) e.types = types;

		const bs = {};
		for (const s of STATS) bs[s] = ks.baseStats[s];
		if (STATS.some(s => bs[s] !== ps.baseStats[s])) e.baseStats = bs;

		const abilities = {};
		ks.abilities.forEach((a, i) => { abilities[i] = abilityName(a); });
		const psAbilities = [ps.abilities[0], ps.abilities[1]].filter(Boolean);
		if (!same(Object.values(abilities), psAbilities)) e.abilities = abilities;

		// The Kaizo dex stores weight in pounds; Showdown uses kilograms
		if (typeof ks.weight === 'number') {
			const kg = Math.round((ks.weight / 2.20462) * 10) / 10;
			if (Math.abs(kg - ps.weightkg) > 0.15) e.weightkg = kg;
		}

		const g = genderData(ks.genderRatio);
		if (g && g.gender && g.gender !== ps.gender) e.gender = g.gender;
		if (g && g.genderRatio && (ps.gender || Math.abs(g.genderRatio.M - ps.genderRatio.M) > 0.001)) {
			e.genderRatio = g.genderRatio;
			if (ps.gender) e.gender = undefined;
		}

		// Evolution method. Kaizo replaces trade evolutions, and changes some levels.
		const evos = (evoInto[ks.id] || []).filter(x => ps.prevo && toID(ps.prevo) === x.from);
		if (evos.length) {
			const evo = evos[0];
			const extra = `${evo.extra}`;
			const level = /^\d+$/.test(extra) ? +extra : 0;
			const desc = `${dex.species.get(evo.from).name} → ${ps.name}: Kaizo "${evo.method}" (${extra}); ` +
				`Showdown ${ps.evoType || 'level'} ${ps.evoLevel || ''}${ps.evoItem || ''}${ps.evoMove || ''} ${ps.evoCondition || ''}`.trim();
			if (ps.evoType === 'trade') {
				if (evo.method.startsWith('Item')) {
					const item = dex.items.get(extra);
					if (!item.exists) {
						review.evolutions.push([desc, 'unknown item, not applied']);
					} else if (evo.method === 'Item (Day)' || evo.method === 'Item (Night)') {
						Object.assign(e, {
							evoType: 'levelHold', evoItem: item.name,
							evoCondition: evo.method === 'Item (Day)' ? 'during the day' : 'at night',
						});
					} else {
						Object.assign(e, {evoType: 'useItem', evoItem: item.name, evoCondition: undefined});
					}
				} else if (evo.method === 'Party Pokemon' && dex.species.get(extra).exists) {
					Object.assign(e, {
						evoType: 'levelExtra', evoCondition: `with a ${dex.species.get(extra).name} in the party`,
						evoItem: undefined,
					});
				} else if (level) {
					Object.assign(e, {evoType: undefined, evoLevel: level, evoItem: undefined, evoCondition: undefined});
				} else {
					review.evolutions.push([desc, 'not applied']);
				}
			} else if (evo.method === 'Level' && !ps.evoType && level && level !== ps.evoLevel) {
				e.evoLevel = level;
			} else if (evo.method !== 'Level' && level && level !== ps.evoLevel) {
				review.evolutions.push([desc, 'not applied (the Kaizo dex method label looks unreliable here)']);
			}
		}

		if (Object.keys(e).length) out[ps.id] = {inherit: true, ...e};
	}

	// Formes the Kaizo dex doesn't list separately (Arceus types, Castform, Cherrim, Shellos-East, ...)
	// share their base species' stats and abilities, so carry the Kaizo changes over to them.
	for (const ps of dex.species.all()) {
		if (ps.gen > 4 || ps.isNonstandard || ps.baseSpecies === ps.name || K.species[ps.id]) continue;
		const base = dex.species.get(ps.baseSpecies);
		const kBase = out[base.id];
		if (!kBase) continue;
		const e = {};
		if (kBase.baseStats && same(ps.baseStats, base.baseStats)) e.baseStats = kBase.baseStats;
		if (kBase.abilities && same(ps.abilities, base.abilities)) e.abilities = kBase.abilities;
		if (Object.keys(e).length) out[ps.id] = {inherit: true, ...e};
	}
	return sortKeys(out);
}

function buildLearnsets(kaizoMoveIDs) {
	const out = {};
	for (const ks of Object.values(K.species)) {
		if (!ks.learnset || !ks.learnset.length) continue;
		const learnset = {};
		const add = (move, src) => {
			if (!kaizoMoveIDs.has(move)) return;
			const list = learnset[move] || (learnset[move] = []);
			if (!list.includes(src)) list.push(src);
		};
		for (const l of ks.learnset) {
			// "prevo" entries are moves only the pre-evolution learns; Showdown checks prevos itself
			if (l.method === 'prevo') continue;
			const src = l.method === 'level' ? `4L${l.level}` : l.method === 'tm' ? '4M' : l.method === 'tutor' ? '4T' : null;
			if (!src) throw new Error(`Unknown learn method ${l.method} on ${ks.id}`);
			add(psMoveID(l.move), src);
		}
		// The Kaizo dex has no egg moves, so keep Showdown's Gen 4 egg moves
		const psLearnset = (dex.data.Learnsets[ks.id] || {}).learnset || {};
		for (const [move, sources] of Object.entries(psLearnset)) {
			if (sources.some(s => s.startsWith('4E'))) add(move, '4E');
		}
		out[ks.id] = {learnset: sortKeys(learnset)};
	}
	return sortKeys(out);
}

// ---------------------------------------------------------------------------------------------
// Review notes
// ---------------------------------------------------------------------------------------------

const md = s => `${s}`.replace(/\|/g, '\\|').replace(/\n/g, ' ');

function writeReview(counts) {
	const L = [];
	L.push('# Platinum Kaizo mod: things to check by hand');
	L.push('');
	L.push('Written by `generate.js`. It is rewritten every time the generator runs, so keep your own notes elsewhere.');
	L.push('');
	L.push(`Generated from \`${KAIZO_DIR.replace(/\\/g, '/')}\` against Showdown's \`${PARENT_MOD}\` data.`);
	L.push('');
	L.push('## What was generated');
	L.push('');
	for (const [k, v] of Object.entries(counts)) L.push(`- ${k}: ${v}`);
	L.push('');
	L.push('Numbers (power, accuracy, PP, priority, type, category, target, contact and other flags), stats, types, ' +
		'abilities, learnsets and simple move effects (status chances, stat changes, recoil, drain, crit rate, trapping, ' +
		'multi-hit) are applied automatically. The lists below are what it could not do safely.');
	L.push('');

	L.push(`## 1. Move effects that need code (${review.untranslated.length})`);
	L.push('');
	L.push('The Kaizo effect text uses wording the generator does not recognise. Numbers for these moves were still applied, but their ' +
		'behaviour is still Showdown\'s Gen 4 behaviour. Compare the two descriptions and write any differences as ' +
		'handlers in `moves.ts`. The unrecognised sentences are shown in bold.');
	L.push('');
	L.push('Many of these just describe vanilla behaviour in different words (charge turns, Fly double damage). ' +
		'Moves listed first also had their numbers changed by Kaizo, so they are the likeliest to be reworked.');
	L.push('');
	L.push('| Move | Numbers Kaizo changed | Kaizo effect | Showdown Gen 4 |');
	L.push('|---|---|---|---|');
	const rows = [...review.untranslated].sort((a, b) => (b[5].length > 0) - (a[5].length > 0) || a[1].localeCompare(b[1]));
	for (const [, name, clean, ps, unparsed, numbers] of rows) {
		let text = md(clean);
		for (const u of unparsed) text = text.replace(md(u), `**${md(u)}**`);
		L.push(`| ${name} | ${numbers.join(', ') || '—'} | ${text} | ${md(ps)} |`);
	}
	L.push('');

	L.push(`## 2. Reworked moves whose Showdown logic was removed (${review.customLogic.length})`);
	L.push('');
	L.push('The generator changed this move\'s secondary effects, recoil, drain, crit rate, trapping or self effects, but Showdown also ' +
		'it (the listed fields). Check nothing that Kaizo kept was lost.');
	L.push('');
	L.push('| Move | Removed Showdown fields | Kaizo effect | Showdown Gen 4 |');
	L.push('|---|---|---|---|');
	for (const [, name, parts, clean, ps] of review.customLogic) {
		L.push(`| ${name} | ${parts.join(', ')} | ${md(clean)} | ${md(ps)} |`);
	}
	L.push('');

	L.push(`## 3. Later-generation moves enabled for Gen 4 (${review.newMoves.length})`);
	L.push('');
	L.push('Kaizo puts these into old move slots. They use Showdown\'s modern implementation with Kaizo\'s numbers. ' +
		'Check the behaviour matches (e.g. Scald thawing the target, Hurricane in sun).');
	L.push('');
	L.push('| Move | Kaizo effect | Showdown (modern) |');
	L.push('|---|---|---|');
	for (const [, name, kz, ps] of review.newMoves) L.push(`| ${name} | ${md(kz.replace(/<[^>]+>/g, ''))} | ${md(ps)} |`);
	L.push('');

	L.push(`## 4. Special cases handled in code (${review.special.length})`);
	L.push('');
	for (const [id, note] of review.special) L.push(`- **${dex.moves.get(id).name}**: ${note}`);
	L.push('');

	L.push(`## 5. Removed moves (${review.removedMoves.length})`);
	L.push('');
	L.push('Not in the Kaizo move list, so they are marked `isNonstandard: "Past"`: they can\'t be used in teams or called by Metronome.');
	L.push('');
	L.push(review.removedMoves.sort().join(', '));
	L.push('');

	L.push(`## 6. Evolutions not changed (${review.evolutions.length})`);
	L.push('');
	L.push('Showdown checks evolution levels when validating teams (e.g. a level 30 Tyranitar is illegal). These differ ' +
		'between Kaizo and Showdown but were not applied automatically.');
	L.push('');
	for (const [d, note] of review.evolutions) L.push(`- ${d}: ${note}`);
	L.push('');

	L.push('## 7. Abilities');
	L.push('');
	L.push('The generator cannot tell from the text which abilities Kaizo changed, so it changed none. Compare the two columns ' +
		'and write any changed ones in `abilities.ts`.');
	L.push('');
	L.push('| Ability | Kaizo (battle) | Showdown Gen 4 |');
	L.push('|---|---|---|');
	for (const ka of Object.values(K.abilities).sort((a, b) => a.name.localeCompare(b.name))) {
		const battle = (ka.desc && (ka.desc.battle || '')) || '';
		L.push(`| ${ka.name} | ${md(battle.replace(/<[^>]+>/g, '')) || '_(none)_'} | ${md(shortDescOf('Abilities', ka.id))} |`);
	}
	L.push('');

	L.push('## 8. Items and other notes');
	L.push('');
	L.push('- Item effects (other than King\'s Rock, Fling power and Natural Gift) were not compared. Check `items.js` in the calc for changed held items.');
	for (const [name, note] of review.items) L.push(`- ${name}: ${note}`);
	L.push('- Learnsets are replaced entirely with Kaizo\'s level-up, TM and tutor moves. The Kaizo dex has no egg moves, so Showdown\'s Gen 4 egg moves were kept.');
	L.push('- Hidden abilities and Gen 3 transfer moves are not available.');
	L.push('');
	fs.writeFileSync(path.join(MOD_DIR, 'REVIEW.md'), L.join('\n'));
}

// ---------------------------------------------------------------------------------------------
// Hand-written wrapper files (created once, never overwritten)
// ---------------------------------------------------------------------------------------------

const WRAPPERS = {
	'pokedex.ts': ['Pokedex', '../../../sim/dex-species', 'ModdedSpeciesDataTable'],
	'learnsets.ts': ['Learnsets', '../../../sim/dex-species', 'ModdedLearnsetDataTable'],
	'moves.ts': ['Moves', '../../../sim/dex-moves', 'ModdedMoveDataTable'],
	'items.ts': ['Items', '../../../sim/dex-items', 'ModdedItemDataTable'],
	'abilities.ts': ['Abilities', '../../../sim/dex-abilities', 'ModdedAbilityDataTable'],
};

function writeWrappers() {
	for (const [file, [name, mod, type]] of Object.entries(WRAPPERS)) {
		const p = path.join(MOD_DIR, file);
		if (fs.existsSync(p)) continue;
		fs.writeFileSync(p,
			`import {${name} as Generated} from './generated/${file.replace('.ts', '')}';\n` +
			`import {mergeTables} from './generated/merge';\n\n` +
			`/**\n * Hand-written Platinum Kaizo changes. Entries here are merged over the generated data\n` +
			` * (field by field), so you only need to write what the generator couldn't. See REVIEW.md.\n */\n` +
			`const Custom: import('${mod}').${type} = {\n};\n\n` +
			`export const ${name}: import('${mod}').${type} = mergeTables(Generated, Custom);\n`);
	}
	const scripts = path.join(MOD_DIR, 'scripts.ts');
	if (!fs.existsSync(scripts)) {
		fs.writeFileSync(scripts, `export const Scripts: ModdedBattleScriptsData = {\n\tinherit: '${PARENT_MOD}',\n};\n`);
	}
}

// ---------------------------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------------------------

fs.mkdirSync(OUT_DIR, {recursive: true});

const {moves, kaizoMoveIDs, kingsRock} = buildMoves();
const items = buildItems(kingsRock);
const pokedex = buildPokedex();
const learnsets = buildLearnsets(kaizoMoveIDs);
const abilities = buildAbilities();

writeTable('moves.ts', 'Moves', 'dex-moves', 'ModdedMoveDataTable', moves);
writeTable('items.ts', 'Items', 'dex-items', 'ModdedItemDataTable', items);
writeTable('pokedex.ts', 'Pokedex', 'dex-species', 'ModdedSpeciesDataTable', pokedex);
writeTable('learnsets.ts', 'Learnsets', 'dex-species', 'ModdedLearnsetDataTable', learnsets);
writeTable('abilities.ts', 'Abilities', 'dex-abilities', 'ModdedAbilityDataTable', abilities);
fs.writeFileSync(path.join(OUT_DIR, 'merge.ts'),
	`// AUTO-GENERATED by ../generate.js.\n\n` +
	`/** Merges hand-written entries over generated ones, field by field. \`null\` removes an entry. */\n` +
	`export function mergeTables<T extends { [id: string]: any }>(generated: T, custom: T): T {\n` +
	`\tconst out: { [id: string]: any } = { ...generated };\n` +
	`\tfor (const id in custom) {\n` +
	`\t\tconst c = custom[id];\n` +
	`\t\tout[id] = c && generated[id] ? { ...generated[id], ...c } : c;\n` +
	`\t}\n` +
	`\treturn out as T;\n` +
	`}\n`);
writeWrappers();

const counts = {
	'Pokémon changed (pokedex)': Object.keys(pokedex).length,
	'Learnsets written': Object.keys(learnsets).length,
	'Moves with Kaizo data': Object.keys(moves).length - review.removedMoves.length,
	'Moves removed': review.removedMoves.length,
	'Items with Kaizo data': Object.keys(items).length,
	'Ability descriptions': Object.keys(abilities).length,
};
writeReview(counts);

console.log(`Platinum Kaizo mod "${MOD_ID}" generated from ${KAIZO_DIR}`);
for (const [k, v] of Object.entries(counts)) console.log(`  ${k}: ${v}`);
console.log(`  Needs review: ${review.untranslated.length} move effects, ${review.customLogic.length} moves with custom logic, ` +
	`${review.newMoves.length} new moves, ${review.evolutions.length} evolutions (see REVIEW.md)`);
console.log('Run "node build" in pokemon-showdown to compile the mod.');
