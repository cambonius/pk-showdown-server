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

export interface RestrictedSet {
	natures: string[];
	gender?: 'M' | 'F';
	nickname: string;
}

const SlugmaLine: RestrictedSet = {natures: ['Docile'], gender: 'M', nickname: 'Chestnut'};
const NumelLine: RestrictedSet = {natures: ['Brave'], gender: 'F', nickname: 'Nomu'};
const SnoverLine: RestrictedSet = {natures: ['Bashful'], gender: 'F', nickname: 'HAUNTER'};
const TrapinchLine: RestrictedSet = {natures: ['Quirky'], gender: 'M', nickname: 'Mr.Crunchy'};

export const OURestrictedSets: { [species: string]: RestrictedSet } = {
	Slugma: SlugmaLine, Magcargo: SlugmaLine,
	Numel: NumelLine, Camerupt: NumelLine,
	Snover: SnoverLine, Abomasnow: SnoverLine,
	Trapinch: TrapinchLine, Vibrava: TrapinchLine, Flygon: TrapinchLine,
};
