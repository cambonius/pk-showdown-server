export const KaizoTiers: { [tier: string]: string[] } = {
	AG: [
		'Chansey', 'Articuno', 'Zapdos', 'Moltres', 'Dragonair', 'Mewtwo', 'Yanma', 'Unown',
		'Blissey', 'Suicune', 'Raikou', 'Entei', 'Lugia', 'Ho-Oh', 'Celebi', 'Nincada', 'Ninjask', 'Shedinja',
		'Latias', 'Latios', 'Kyogre', 'Groudon', 'Rayquaza', 'Jirachi', 'Deoxys', 'Hippopotas', 'Hippowdon',
		'Bronzong', 'Yanmega', 'Dialga', 'Palkia', 'Heatran', 'Regigigas', 'Giratina', 'Cresselia', 'Manaphy',
		'Darkrai', 'Shaymin', 'Arceus', 'Porygon-Z',
	],
	Uber: [],
	OU: ['Garchomp', 'Mew', 'Wobbuffet', 'Wynaut', 'Smeargle'],
	UU: [],
	RU: [],
	NU: [],
};

export const AGOnlyAbilities = ['Drought', 'Drizzle', 'Sand Stream', 'Snow Warning'];

const NeutralNatures = ['Hardy', 'Docile', 'Serious', 'Bashful', 'Quirky'];

export const OURestrictedSets: { [species: string]: string[] } = {
	Slugma: NeutralNatures, Magcargo: NeutralNatures,
	Numel: ['Brave'], Camerupt: ['Brave'],
	Snover: NeutralNatures, Abomasnow: NeutralNatures,
	Trapinch: NeutralNatures, Vibrava: NeutralNatures, Flygon: NeutralNatures,
};
