/**
 * Platinum Kaizo tiers, highest first: AG > Uber > OU > UU > RU > NU (> NFE / LC).
 * A Pokémon is banned from formats for tiers below its own, as in standard Showdown
 * (e.g. the OU format bans AG and Uber).
 *
 * List base species only: every forme follows its base species (Deoxys-Attack, Giratina-Origin,
 * Shaymin-Sky, Arceus-Fire, all Unown letters, ...).
 *
 * Anything not listed is tiered automatically by `init` in scripts.ts:
 * fully evolved -> OU, can still evolve -> NFE, or LC if it is the first stage.
 *
 * After editing, run `node build` and rebuild the client (see README.md).
 */
export const KaizoTiers: { [tier: string]: string[] } = {
	AG: [
		'Chansey', 'Articuno', 'Zapdos', 'Moltres', 'Dragonair', 'Mewtwo', 'Yanma', 'Unown', 'Smeargle',
		'Blissey', 'Suicune', 'Raikou', 'Entei', 'Lugia', 'Ho-Oh', 'Celebi', 'Nincada', 'Ninjask', 'Shedinja',
		'Latias', 'Latios', 'Kyogre', 'Groudon', 'Rayquaza', 'Jirachi', 'Deoxys', 'Hippopotas', 'Hippowdon',
		'Bronzong', 'Yanmega', 'Dialga', 'Palkia', 'Heatran', 'Regigigas', 'Giratina', 'Cresselia', 'Manaphy',
		'Darkrai', 'Shaymin', 'Arceus',
	],
	Uber: [],
	// Fully evolved Pokémon are OU automatically; list here only what needs placing by hand
	// (Wynaut would otherwise be LC, below every tier).
	OU: ['Garchomp', 'Mew', 'Wobbuffet', 'Wynaut'],
	UU: [],
	RU: [],
	NU: [],
};

/** Abilities allowed only in AG: banned in every format from Uber down. */
export const AGOnlyAbilities = ['Drought', 'Drizzle', 'Sand Stream', 'Snow Warning'];

/**
 * Pokémon that are only OU-legal with this nature and 31 IVs in every stat.
 * Formats from OU down enforce this.
 */
export const OURestrictedSets: { [species: string]: string } = {
	Slugma: 'Quiet', Magcargo: 'Quiet',
	Numel: 'Brave', Camerupt: 'Brave',
	Snover: 'Hasty', Abomasnow: 'Hasty',
	Trapinch: 'Jolly', Vibrava: 'Jolly', Flygon: 'Jolly',
};
