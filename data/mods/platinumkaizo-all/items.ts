import {Items as Generated} from './keypokeinfo/items';
import {mergeTables} from './keypokeinfo/merge';

const Custom: import('../../../sim/dex-items').ModdedItemDataTable = {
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
