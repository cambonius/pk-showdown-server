import { Items as Generated } from './keypokeinfo/items';
import { mergeTables } from './keypokeinfo/merge';

const restoreLoweredStats = function (this: Battle, pokemon: Pokemon) {
	let activate = false;
	const boosts: SparseBoostsTable = {};
	let i: BoostID;
	for (i in pokemon.boosts) {
		if (pokemon.boosts[i] < 0) {
			activate = true;
			boosts[i] = 0;
		}
	}
	if (activate) {
		pokemon.setBoost(boosts);
		this.add('-clearnegativeboost', pokemon, '[silent]');
	}
};

const Custom: import('../../../sim/dex-items').ModdedItemDataTable = {
	bicycle: {
		name: "Bicycle",
		num: 450,
		gen: 4,
		fling: { basePower: 150 },
		desc: "This item serves no purpose.",
		shortDesc: "This item serves no purpose.",
	},
	blackflute: {
		name: "Black Flute",
		fling: {
			basePower: 30,
			effect(pokemon) {
				pokemon.cureStatus();
				pokemon.removeVolatile('confusion');
			},
		},
	},
	blueflute: {
		name: "Blue Flute",
		fling: {
			basePower: 30,
			effect(pokemon) {
				if (pokemon.status === 'slp') pokemon.cureStatus();
			},
		},
	},
	oranberry: {
		inherit: true,
		onEat(pokemon) {
			const cause = this.event?.effect;
			this.heal(cause && ['pluck', 'bugbite', 'fling'].includes(cause.id) ? 20 : 10);
		},
	},
	redflute: {
		name: "Red Flute",
		fling: {
			basePower: 30,
			effect(pokemon) {
				if (pokemon.status === 'brn') pokemon.cureStatus();
			},
		},
	},
	shoalsalt: {
		name: "Shoal Salt",
		num: 70,
		gen: 4,
		fling: { basePower: 30 },
		desc: "This item serves no purpose.",
		shortDesc: "This item serves no purpose.",
	},
	whiteflute: {
		name: "White Flute",
		fling: {
			basePower: 30,
			effect: restoreLoweredStats,
		},
	},
	yellowflute: {
		name: "Yellow Flute",
		fling: {
			basePower: 30,
			effect(pokemon) {
				if (pokemon.status === 'par') pokemon.cureStatus();
			},
		},
	},
	ragecandybar: {
		name: "RageCandyBar",
		onUpdate(pokemon) {
			if (pokemon.hp <= pokemon.maxhp / 2) {
				if (this.runEvent('TryHeal', pokemon, null, this.effect, 100) && pokemon.useItem()) {
					this.heal(100);
				}
			}
		},
	},
};

export const Items: import('../../../sim/dex-items').ModdedItemDataTable = mergeTables(Generated, Custom);
