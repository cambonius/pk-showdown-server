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

export const AGOnlySpeciesAbilities: { [species: string]: string[] } = {
	Vibrava: ['Tinted Lens'],
};

export const AGOnlyItems = [
	'Leftovers', 'Salac Berry', 'Silk Scarf', 'Berserk Gene', 'Black Sludge', 'Charti Berry',
	'Heat Rock', 'Damp Rock', 'Smooth Rock', 'Icy Rock',
	'Draco Plate', 'Dread Plate', 'Earth Plate', 'Fist Plate', 'Flame Plate', 'Icicle Plate', 'Insect Plate', 'Iron Plate',
	'Meadow Plate', 'Mind Plate', 'Sky Plate', 'Splash Plate', 'Spooky Plate', 'Stone Plate', 'Toxic Plate', 'Zap Plate',
	'Flame Orb', 'Toxic Orb', 'Lansat Berry', 'Liechi Berry', 'Occa Berry', 'Passho Berry', 'Wacan Berry', 'Yache Berry',
	'Adamant Orb', 'Griseous Orb', 'Lucky Punch', 'Lustrous Orb', 'Soul Dew',
	'Aguav Berry', 'Figy Berry', 'Iapapa Berry', 'Wiki Berry',
	'Macho Brace', 'Power Band', 'Power Belt', 'Power Bracer', 'Power Lens', 'Power Weight',
	'Reaper Cloth', 'Dubious Disc',
	'Claw Fossil', 'Dome Fossil', 'Helix Fossil', 'Old Amber', 'Root Fossil',
	'Damp Mulch', 'Gooey Mulch', 'Growth Mulch', 'Stable Mulch',
	'Lava Cookie', 'PP Up', 'PP Max', 'Calcium', 'Iron', 'Zinc', 'Carbos', 'HP Up', 'Protein',
];

export const AGOnlyMoves: string[] = [];

export const AGOnlyTMMoves = [
	'Calm Mind', 'Vital Throw', 'Sunny Day', 'Rain Dance', 'Double Team', 'Sandstorm', 'Hail', 'Rest', 'Overheat',
	'Roost', 'Charge Beam', 'Endure', 'Drain Punch', 'Will-O-Wisp', 'Recycle', 'Giga Impact', 'Rock Polish',
	'Swords Dance', 'Stealth Rock', 'Swagger', 'Substitute',
];

export interface RestrictedSet {
	natures: string[];
	gender?: 'M' | 'F';
	nickname: string;
}

const SlugmaLine: RestrictedSet = { natures: ['Docile'], gender: 'M', nickname: 'Chestnut' };
const NumelLine: RestrictedSet = { natures: ['Brave'], gender: 'F', nickname: 'Nomu' };
const SnoverLine: RestrictedSet = { natures: ['Bashful'], gender: 'F', nickname: 'HAUNTER' };
const TrapinchLine: RestrictedSet = { natures: ['Quirky'], gender: 'M', nickname: 'Mr.Crunchy' };

export const OURestrictedSets: { [species: string]: RestrictedSet } = {
	Slugma: SlugmaLine, Magcargo: SlugmaLine,
	Numel: NumelLine, Camerupt: NumelLine,
	Snover: SnoverLine, Abomasnow: SnoverLine,
	Trapinch: TrapinchLine, Vibrava: TrapinchLine, Flygon: TrapinchLine,
};

/**
 * Moves that are legal only in Platinum Kaizo AG, on these species (and their formes, e.g. every Arceus).
 * The AG format checks this on top of the normal learnsets, and the teambuilder shows them in AG only.
 */
export const AGOnlyLearnsets: { [move: string]: string[] } = {
	'Trick Room': [
		'Porygon-Z', 'Abra', 'Kadabra', 'Alakazam', 'Slowpoke', 'Slowbro', 'Slowking', 'Gastly', 'Haunter', 'Gengar',
		'Drowzee', 'Hypno', 'Exeggcute', 'Exeggutor', 'Starmie', 'Porygon', 'Jynx', 'Mewtwo', 'Mew', 'Natu', 'Xatu',
		'Espeon', 'Misdreavus', 'Girafarig', 'Porygon2', 'Stantler', 'Smoochum', 'Celebi', 'Ralts', 'Kirlia', 'Gardevoir',
		'Spoink', 'Grumpig', 'Spinda', 'Lunatone', 'Solrock', 'Claydol', 'Kecleon', 'Shuppet', 'Banette', 'Duskull',
		'Dusclops', 'Chimecho', 'Jirachi', 'Deoxys', 'Mismagius', 'Chingling', 'Bronzor', 'Bronzong', 'Mime Jr.', 'Gallade',
		'Dusknoir', 'Uxie', 'Mesprit', 'Azelf', 'Dialga', 'Palkia', 'Cresselia', 'Arceus',
	],
};
