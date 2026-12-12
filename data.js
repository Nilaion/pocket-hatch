// ============================================================
// POCKET HATCH: ELEMENTAL FRIENDS — COMPLETE GAME DATABASE
// ============================================================

const TYPE_COLORS = {
  normal: '#A8A77A', fire: '#EE8130', water: '#6390F0', grass: '#7AC74C',
  electric: '#F7D02C', ice: '#96D9D6', fighting: '#C22E28', poison: '#A33EA1',
  ground: '#E2BF65', flying: '#A98FF3', psychic: '#F95587', bug: '#A6B91A',
  rock: '#B6A136', ghost: '#735797', dragon: '#6F35FC', dark: '#705746',
  steel: '#B7B7CE', fairy: '#D685AD',
  metal: '#E6C65C', wood: '#3FB950', water_god: '#38BDF8', fire_god: '#FB923C',
  earth: '#C69C4B', mythic: '#A78BFA'
};

// Standard 18-Type Pokemon Effectiveness Chart
const TYPE_CHART = {
  normal:   { strong: [], weak: ['rock','steel'], immune: ['ghost'] },
  fire:     { strong: ['grass','ice','bug','steel'], weak: ['fire','water','rock','dragon'], immune: [] },
  water:    { strong: ['fire','ground','rock'], weak: ['water','grass','dragon'], immune: [] },
  grass:    { strong: ['water','ground','rock'], weak: ['fire','grass','poison','flying','bug','dragon','steel'], immune: [] },
  electric: { strong: ['water','flying'], weak: ['grass','electric','dragon'], immune: ['ground'] },
  ice:      { strong: ['grass','ground','flying','dragon'], weak: ['fire','water','ice','steel'], immune: [] },
  fighting: { strong: ['normal','ice','rock','dark','steel'], weak: ['poison','flying','psychic','bug','fairy'], immune: ['ghost'] },
  poison:   { strong: ['grass','fairy'], weak: ['poison','ground','rock','ghost'], immune: ['steel'] },
  ground:   { strong: ['fire','electric','poison','rock','steel'], weak: ['grass','bug'], immune: ['flying'] },
  flying:   { strong: ['grass','fighting','bug'], weak: ['electric','rock','steel'], immune: [] },
  psychic:  { strong: ['fighting','poison'], weak: ['psychic','steel'], immune: ['dark'] },
  bug:      { strong: ['grass','psychic','dark'], weak: ['fire','fighting','poison','flying','ghost','steel','fairy'], immune: [] },
  rock:     { strong: ['fire','ice','flying','bug'], weak: ['fighting','ground','steel'], immune: [] },
  ghost:    { strong: ['psychic','ghost'], weak: ['dark'], immune: ['normal'] },
  dragon:   { strong: ['dragon'], weak: ['steel'], immune: ['fairy'] },
  dark:     { strong: ['psychic','ghost'], weak: ['fighting','dark','fairy'], immune: [] },
  steel:    { strong: ['ice','rock','fairy'], weak: ['fire','water','electric','steel'], immune: [] },
  fairy:    { strong: ['fighting','dragon','dark'], weak: ['fire','poison','steel'], immune: [] },
  // 5 Primordial God Elements
  metal:     { strong: ['wood'], weak: ['fire_god'], super15: ['ice','rock','fairy'], immune: [] },
  wood:      { strong: ['earth'], weak: ['metal'], super15: ['water','ground','rock'], immune: [] },
  water_god: { strong: ['fire_god'], weak: ['earth'], super15: ['fire','ground','rock'], immune: [] },
  fire_god:  { strong: ['metal'], weak: ['water_god'], super15: ['grass','ice','bug','steel'], immune: [] },
  earth:     { strong: ['water_god'], weak: ['wood'], super15: ['fire','electric','poison','steel'], immune: [] },
  // Mythic Dragon/Fairy (Aethelgard)
  mythic:    { strong: ['dragon','dark','fighting'], weak: ['steel','poison','ice','fairy'], immune: [] }
};

function getTypeMultiplier(atkType, defType) {
  if (defType === 'mythic') {
    if (atkType === 'dragon') return 0.0;
    if (['steel','poison','ice','fairy'].includes(atkType)) return 2.0;
    if (['fire','water','grass','electric','fighting','bug','dark'].includes(atkType)) return 0.5;
    return 1.0;
  }
  const row = TYPE_CHART[atkType];
  if (!row) return 1.0;
  if (row.immune && row.immune.includes(defType)) return 0.0;
  if (row.strong && row.strong.includes(defType)) return 2.0;
  if (row.super15 && row.super15.includes(defType)) return 1.5;
  if (row.weak && row.weak.includes(defType)) return 0.5;
  return 1.0;
}

// 16 Natures
const NATURES = [
  { id: 'adamant',  name: 'Adamant',  up: 'atk', down: 'def', desc: '+10% ATK / -10% DEF' },
  { id: 'brave',    name: 'Brave',    up: 'atk', down: 'spd', desc: '+10% ATK / -10% SPD' },
  { id: 'reckless', name: 'Reckless', up: 'atk', down: 'hp',  desc: '+10% ATK / -10% HP' },
  { id: 'impish',   name: 'Impish',   up: 'def', down: 'atk', desc: '+10% DEF / -10% ATK' },
  { id: 'relaxed',  name: 'Relaxed',  up: 'def', down: 'spd', desc: '+10% DEF / -10% SPD' },
  { id: 'cautious', name: 'Cautious', up: 'def', down: 'hp',  desc: '+10% DEF / -10% HP' },
  { id: 'jolly',    name: 'Jolly',    up: 'spd', down: 'def', desc: '+10% SPD / -10% DEF' },
  { id: 'timid',    name: 'Timid',    up: 'spd', down: 'atk', desc: '+10% SPD / -10% ATK' },
  { id: 'hasty',    name: 'Hasty',    up: 'spd', down: 'hp',  desc: '+10% SPD / -10% HP' },
  { id: 'sturdy',   name: 'Sturdy',   up: 'hp',  down: 'spd', desc: '+10% HP / -10% SPD' },
  { id: 'gentle',   name: 'Gentle',   up: 'hp',  down: 'atk', desc: '+10% HP / -10% ATK' },
  { id: 'bold',     name: 'Bold',     up: 'hp',  down: 'def', desc: '+10% HP / -10% DEF' },
  { id: 'hardy',    name: 'Hardy',    special: 'all3', desc: '+3% All Stats' },
  { id: 'keen',     name: 'Keen',     special: 'crit8', down: 'def5', desc: '+8% Crit Rate / -5% DEF' },
  { id: 'serene',   name: 'Serene',   special: 'res12', down: 'atk5', desc: '+12% Status Resist / -5% ATK' },
  { id: 'fierce',   name: 'Fierce',   special: 'ulti8', down: 'hp5', desc: '+8% Ultimate DMG / -5% HP' }
];

// 18 Standard Pets (BST 400 Evolved, 65% Stage 1)
const PET_SPECIES = {
  normal: {
    id: 'normal', tier: 'Standard', type: 'normal', baseName: 'Fluffpup', evoName: 'Goldmane', role: 'Balanced Fighter',
    stats: { hp: 105, atk: 100, def: 95, spd: 100 },
    skills: [
      { lv: 1,  name: 'Tackle',          mult: 0.90, kind: 'atk',  desc: 'Basic elemental strike (90% ATK).' },
      { lv: 5,  name: 'Friendly Pounce', mult: 1.05, kind: 'atk',  desc: '105% ATK strike, boosts SPD.' },
      { lv: 10, name: 'Rallying Bark',   mult: 0,    kind: 'buff', desc: '+15% ATK & +15% DEF for 2 turns.' },
      { lv: 15, name: 'Loyal Charge',    mult: 1.45, kind: 'atk',  desc: '145% ATK (+20% DMG if HP > 70%).' },
      { lv: 20, name: 'Golden Aura',     mult: 2.10, kind: 'ulti', desc: '210% ATK, cleanses & heals 15% HP.' }
    ]
  },
  fire: {
    id: 'fire', tier: 'Standard', type: 'fire', baseName: 'Emberkit', evoName: 'Flaretail', role: 'Burst Mage',
    stats: { hp: 80, atk: 130, def: 75, spd: 115 },
    skills: [
      { lv: 1,  name: 'Spark Bite',      mult: 0.90, kind: 'atk',  desc: 'Basic flame bite (90% ATK).' },
      { lv: 5,  name: 'Playful Ember',   mult: 1.10, kind: 'atk',  effect: 'burn', desc: '110% ATK, 25% chance to Burn.' },
      { lv: 10, name: 'Flame Ring',      mult: 0,    kind: 'buff', desc: 'Flame shield for 2 turns (+20% DEF).' },
      { lv: 15, name: 'Blazing Tails',   mult: 1.50, kind: 'atk',  desc: '150% ATK (+25% vs Burned foes).' },
      { lv: 20, name: 'Nine-Tail Inferno', mult: 2.40, kind: 'ulti', effect: 'burn', desc: '240% ATK, guaranteed Burn & -20% DEF.' }
    ]
  },
  water: {
    id: 'water', tier: 'Standard', type: 'water', baseName: 'Bubblax', evoName: 'Aquarion', role: 'Durable Bruiser',
    stats: { hp: 115, atk: 95, def: 105, spd: 85 },
    skills: [
      { lv: 1,  name: 'Splash Tap',      mult: 0.90, kind: 'atk',  desc: 'Basic water strike (90% ATK).' },
      { lv: 5,  name: 'Pressure Bubble', mult: 1.00, kind: 'atk',  desc: '100% ATK, lowers enemy SPD.' },
      { lv: 10, name: 'Tidal Mist',      mult: 0,    kind: 'heal', healPct: 0.22, desc: 'Heals 22% Max HP & cleanses 1 debuff.' },
      { lv: 15, name: 'Whirlpool Surge', mult: 1.40, kind: 'atk',  desc: '140% ATK + 8% Max HP bonus DMG.' },
      { lv: 20, name: 'Abyssal Wave',    mult: 2.05, kind: 'ulti', shieldPct: 0.20, desc: '205% ATK & gains 20% HP water shield.' }
    ]
  },
  grass: {
    id: 'grass', tier: 'Standard', type: 'grass', baseName: 'Sproutling', evoName: 'Florafawn', role: 'Healer Support',
    stats: { hp: 120, atk: 85, def: 105, spd: 90 },
    skills: [
      { lv: 1,  name: 'Leaf Whip',       mult: 0.90, kind: 'atk',  desc: 'Basic vine strike (90% ATK).' },
      { lv: 5,  name: 'Sap Vine',        mult: 0.95, kind: 'atk',  lifesteal: 0.40, desc: '95% ATK, heals 40% of DMG dealt.' },
      { lv: 10, name: 'Soothing Pollen', mult: 0,    kind: 'heal', healPct: 0.25, desc: 'Heals 25% Max HP & +15% DEF.' },
      { lv: 15, name: 'Petal Storm',     mult: 1.35, kind: 'atk',  desc: '135% ATK, reduces enemy ATK.' },
      { lv: 20, name: 'Forest Blessing', mult: 1.80, kind: 'ulti', healPct: 0.30, desc: '180% ATK & restores 30% Max HP.' }
    ]
  },
  electric: {
    id: 'electric', tier: 'Standard', type: 'electric', baseName: 'Sparkmouse', evoName: 'Voltspark', role: 'Speed Assassin',
    stats: { hp: 70, atk: 120, def: 65, spd: 145 },
    skills: [
      { lv: 1,  name: 'Quick Zap',       mult: 0.90, kind: 'atk',  desc: 'Fast electric jolt (90% ATK).' },
      { lv: 5,  name: 'Flash Bolt',      mult: 1.05, kind: 'atk',  desc: '105% ATK, high priority strike.' },
      { lv: 10, name: 'High Voltage',    mult: 0,    kind: 'buff', desc: '+25% SPD & +20% Crit Rate.' },
      { lv: 15, name: 'Chain Surge',     mult: 1.45, kind: 'atk',  pierce: 0.25, desc: '145% ATK, ignores 25% DEF if faster.' },
      { lv: 20, name: 'Heavenly Thunder',mult: 2.30, kind: 'ulti', effect: 'stun', desc: '230% ATK, 50% chance to Stun.' }
    ]
  },
  ice: {
    id: 'ice', tier: 'Standard', type: 'ice', baseName: 'Snowkit', evoName: 'Glacifox', role: 'Frost Controller',
    stats: { hp: 85, atk: 120, def: 85, spd: 110 },
    skills: [
      { lv: 1,  name: 'Frost Scratch',   mult: 0.90, kind: 'atk',  desc: 'Basic icy claw (90% ATK).' },
      { lv: 5,  name: 'Ice Shard',       mult: 1.05, kind: 'atk',  desc: '105% ATK, chills target.' },
      { lv: 10, name: 'Glacial Armor',   mult: 0,    kind: 'buff', shieldPct: 0.18, desc: 'Creates 18% Max HP frost shield.' },
      { lv: 15, name: 'Blizzard Slash',  mult: 1.45, kind: 'atk',  desc: '145% ATK cutting snowstorm.' },
      { lv: 20, name: 'Absolute Zero',   mult: 2.20, kind: 'ulti', effect: 'freeze', desc: '220% ATK, freezes target for 1 turn.' }
    ]
  },
  fighting: {
    id: 'fighting', tier: 'Standard', type: 'fighting', baseName: 'Cubfu', evoName: 'Pandafist', role: 'Armor Breaker',
    stats: { hp: 105, atk: 130, def: 90, spd: 75 },
    skills: [
      { lv: 1,  name: 'Palm Strike',     mult: 0.90, kind: 'atk',  desc: 'Basic martial punch (90% ATK).' },
      { lv: 5,  name: 'Combo Punch',     mult: 1.10, kind: 'atk',  desc: '110% ATK rapid combo.' },
      { lv: 10, name: 'Iron Focus',      mult: 0,    kind: 'buff', desc: '+25% ATK for 2 turns.' },
      { lv: 15, name: 'Guard Breaker',   mult: 1.50, kind: 'atk',  pierce: 0.25, desc: '150% ATK, shatters shields & DEF.' },
      { lv: 20, name: 'Hundred Fist',    mult: 2.50, kind: 'ulti', desc: '250% ATK (+30% DMG if HP < 50%).' }
    ]
  },
  poison: {
    id: 'poison', tier: 'Standard', type: 'poison', baseName: 'Shroomfrog', evoName: 'Venomdrake', role: 'Damage Over Time',
    stats: { hp: 100, atk: 110, def: 95, spd: 95 },
    skills: [
      { lv: 1,  name: 'Toxic Spit',      mult: 0.90, kind: 'atk',  desc: 'Basic venom spit (90% ATK).' },
      { lv: 5,  name: 'Purple Spore',    mult: 0.95, kind: 'atk',  effect: 'poison', desc: '95% ATK & inflicts Poison.' },
      { lv: 10, name: 'Corrosive Mist',  mult: 0,    kind: 'buff', desc: 'Weakens enemy ATK & healing.' },
      { lv: 15, name: 'Venom Burst',     mult: 1.40, kind: 'atk',  desc: '140% ATK (+20% if Poisoned).' },
      { lv: 20, name: 'Swamp Annihilation', mult: 2.15, kind: 'ulti', effect: 'poison', desc: '215% ATK & heavy Poison burst.' }
    ]
  },
  ground: {
    id: 'ground', tier: 'Standard', type: 'ground', baseName: 'Digmole', evoName: 'Terrapang', role: 'Counter Tank',
    stats: { hp: 125, atk: 105, def: 115, spd: 55 },
    skills: [
      { lv: 1,  name: 'Sand Tackle',     mult: 0.90, kind: 'atk',  desc: 'Basic earth bash (90% ATK).' },
      { lv: 5,  name: 'Mud Slam',        mult: 1.05, kind: 'atk',  desc: '105% ATK, slows enemy.' },
      { lv: 10, name: 'Burrow Guard',    mult: 0,    kind: 'buff', desc: '+35% DEF & reflects 25% DMG.' },
      { lv: 15, name: 'Quake Claw',      mult: 1.45, kind: 'atk',  defScale: 0.30, desc: '145% ATK + 30% DEF bonus DMG.' },
      { lv: 20, name: 'Earth Shatter',   mult: 2.35, kind: 'ulti', pierce: 0.30, desc: '235% ATK, ignores 30% DEF.' }
    ]
  },
  flying: {
    id: 'flying', tier: 'Standard', type: 'flying', baseName: 'Skybirb', evoName: 'Galehawk', role: 'Agile Striker',
    stats: { hp: 80, atk: 110, def: 75, spd: 135 },
    skills: [
      { lv: 1,  name: 'Wing Gust',       mult: 0.90, kind: 'atk',  desc: 'Basic wind slash (90% ATK).' },
      { lv: 5,  name: 'Swift Glide',     mult: 1.05, kind: 'atk',  desc: '105% ATK & +10% Dodge.' },
      { lv: 10, name: 'Tailwind Boost',  mult: 0,    kind: 'buff', desc: '+25% SPD for 3 turns.' },
      { lv: 15, name: 'Feather Cyclone', mult: 1.45, kind: 'atk',  desc: '145% ATK, strips enemy buff.' },
      { lv: 20, name: 'Sky King Dive',   mult: 2.30, kind: 'ulti', desc: '230% ATK, cannot miss, +25% Crit DMG.' }
    ]
  },
  psychic: {
    id: 'psychic', tier: 'Standard', type: 'psychic', baseName: 'Bunmyst', evoName: 'Astracat', role: 'Tactical Mage',
    stats: { hp: 85, atk: 135, def: 75, spd: 105 },
    skills: [
      { lv: 1,  name: 'Mind Pulse',      mult: 0.90, kind: 'atk',  desc: 'Basic psychic ray (90% ATK).' },
      { lv: 5,  name: 'Telekinetic Wave',mult: 1.10, kind: 'atk',  desc: '110% ATK, lowers enemy DEF.' },
      { lv: 10, name: 'Future Sight',    mult: 0,    kind: 'buff', desc: '+20% ATK for 2 turns.' },
      { lv: 15, name: 'Spiral Illusion', mult: 1.50, kind: 'atk',  desc: '150% ATK, confuses enemy.' },
      { lv: 20, name: 'Astral Sphere',   mult: 2.55, kind: 'ulti', pierce: 0.20, desc: '255% ATK, ignores 20% DEF.' }
    ]
  },
  bug: {
    id: 'bug', tier: 'Standard', type: 'bug', baseName: 'Caterbud', evoName: 'Lumifly', role: 'Speed Disruptor',
    stats: { hp: 75, atk: 100, def: 85, spd: 140 },
    skills: [
      { lv: 1,  name: 'Bug Bite',        mult: 0.90, kind: 'atk',  desc: 'Basic nibble (90% ATK).' },
      { lv: 5,  name: 'Silk Snare',      mult: 0.95, kind: 'atk',  desc: '95% ATK, lowers enemy SPD.' },
      { lv: 10, name: 'Butterfly Dance', mult: 0,    kind: 'buff', desc: '+15% ATK, DEF & SPD.' },
      { lv: 15, name: 'Mystic Powder',   mult: 1.35, kind: 'atk',  effect: 'poison', desc: '135% ATK & random status.' },
      { lv: 20, name: 'Radiant Flutter', mult: 2.15, kind: 'ulti', healPct: 0.20, desc: '215% ATK & heals 20% HP.' }
    ]
  },
  rock: {
    id: 'rock', tier: 'Standard', type: 'rock', baseName: 'Pebblepup', evoName: 'Crystagolem', role: 'Fortress Wall',
    stats: { hp: 115, atk: 100, def: 140, spd: 45 },
    skills: [
      { lv: 1,  name: 'Rock Toss',       mult: 0.90, kind: 'atk',  desc: 'Basic stone throw (90% ATK).' },
      { lv: 5,  name: 'Crystal Throw',   mult: 1.05, kind: 'atk',  desc: '105% ATK & +10% DEF.' },
      { lv: 10, name: 'Diamond Shell',   mult: 0,    kind: 'buff', shieldPct: 0.25, desc: '25% Max HP shield & +20% DEF.' },
      { lv: 15, name: 'Boulder Crush',   mult: 1.20, kind: 'atk',  defScale: 0.60, desc: 'Scales heavily with DEF.' },
      { lv: 20, name: 'Crystal Meteor',  mult: 2.30, kind: 'ulti', effect: 'stun', desc: '230% ATK, 40% Stun & 15% shield.' }
    ]
  },
  ghost: {
    id: 'ghost', tier: 'Standard', type: 'ghost', baseName: 'Wispy', evoName: 'Phantofox', role: 'Evasion Assassin',
    stats: { hp: 75, atk: 125, def: 70, spd: 130 },
    skills: [
      { lv: 1,  name: 'Shadow Lick',     mult: 0.90, kind: 'atk',  desc: 'Basic spectral hit (90% ATK).' },
      { lv: 5,  name: 'Night Stalk',     mult: 1.10, kind: 'atk',  desc: '110% ATK, lowers enemy ATK.' },
      { lv: 10, name: 'Phantom Veil',    mult: 0,    kind: 'buff', desc: '+25% Dodge Rate for 2 turns.' },
      { lv: 15, name: 'Soul Curse',      mult: 1.45, kind: 'atk',  effect: 'burn', desc: '145% ATK & drains HP per turn.' },
      { lv: 20, name: 'Spirit Nocturne', mult: 2.40, kind: 'ulti', pierce: 0.35, desc: '240% ATK, ignores 35% DEF.' }
    ]
  },
  dragon: {
    id: 'dragon', tier: 'Standard', type: 'dragon', baseName: 'Drakeling', evoName: 'Emeraldrake', role: 'All-Round Warrior',
    stats: { hp: 100, atk: 125, def: 95, spd: 80 },
    skills: [
      { lv: 1,  name: 'Scale Bash',      mult: 0.90, kind: 'atk',  desc: 'Basic dragon strike (90% ATK).' },
      { lv: 5,  name: 'Dragon Claw',     mult: 1.10, kind: 'atk',  desc: '110% ATK, builds Dragon Might.' },
      { lv: 10, name: 'Jade Scales',     mult: 0,    kind: 'buff', desc: '+20% DEF for 2 turns.' },
      { lv: 15, name: 'Emerald Breath',  mult: 1.55, kind: 'atk',  desc: '155% ATK, lowers enemy DEF.' },
      { lv: 20, name: 'True Dragon Ascent', mult: 2.45, kind: 'ulti', healPct: 0.15, desc: '245% ATK & heals 15% HP.' }
    ]
  },
  dark: {
    id: 'dark', tier: 'Standard', type: 'dark', baseName: 'Moonkit', evoName: 'Shadowlynx', role: 'Crit Assassin',
    stats: { hp: 80, atk: 125, def: 70, spd: 125 },
    skills: [
      { lv: 1,  name: 'Dark Scratch',    mult: 0.90, kind: 'atk',  desc: 'Basic shadow swipe (90% ATK).' },
      { lv: 5,  name: 'Crescent Claw',   mult: 1.05, kind: 'atk',  bonusCrit: 0.20, desc: '105% ATK (+20% Crit Rate).' },
      { lv: 10, name: 'Night Shroud',    mult: 0,    kind: 'buff', desc: '+20% ATK & +25% Crit DMG.' },
      { lv: 15, name: 'Shadow Ambush',   mult: 1.45, kind: 'atk',  desc: '145% ATK, auto-Crit if foe < 50% HP.' },
      { lv: 20, name: 'Lunar Eclipse',   mult: 2.40, kind: 'ulti', bonusCrit: 0.30, desc: '240% ATK lethal critical slash.' }
    ]
  },
  steel: {
    id: 'steel', tier: 'Standard', type: 'steel', baseName: 'Robopup', evoName: 'Ironfang', role: 'Steel Guardian',
    stats: { hp: 110, atk: 95, def: 135, spd: 60 },
    skills: [
      { lv: 1,  name: 'Metal Snap',      mult: 0.90, kind: 'atk',  desc: 'Basic steel bite (90% ATK).' },
      { lv: 5,  name: 'Alloy Fang',      mult: 1.05, kind: 'atk',  desc: '105% ATK, +15% DEF chance.' },
      { lv: 10, name: 'Armor Repair',    mult: 0,    kind: 'heal', healPct: 0.20, desc: 'Restores 20% Max HP & cleanses.' },
      { lv: 15, name: 'Pulse Cannon',    mult: 1.40, kind: 'atk',  defScale: 0.40, desc: '140% ATK + 40% DEF energy beam.' },
      { lv: 20, name: 'Iron Fortress',   mult: 2.25, kind: 'ulti', shieldPct: 0.25, effect: 'stun', desc: '225% ATK, 25% shield & Stun chance.' }
    ]
  },
  fairy: {
    id: 'fairy', tier: 'Standard', type: 'fairy', baseName: 'Pixiepuff', evoName: 'Faefawn', role: 'Versatile Support',
    stats: { hp: 110, atk: 105, def: 95, spd: 90 },
    skills: [
      { lv: 1,  name: 'Star Tap',        mult: 0.90, kind: 'atk',  desc: 'Basic fairy sparkle (90% ATK).' },
      { lv: 5,  name: 'Pixie Dust',      mult: 1.05, kind: 'atk',  desc: '105% ATK, lowers enemy ATK.' },
      { lv: 10, name: 'Purifying Song',  mult: 0,    kind: 'heal', healPct: 0.20, desc: 'Cleanses all debuffs & heals 20% HP.' },
      { lv: 15, name: 'Moonbeam Charm',  mult: 1.45, kind: 'atk',  desc: '145% ATK, charms opponent.' },
      { lv: 20, name: 'Fairytale Miracle', mult: 2.20, kind: 'ulti', desc: '220% ATK & +15% All Stats.' }
    ]
  },

  // 5 PRIMORDIAL ELEMENTAL GOD PETS (BST 540 Evolved, 70% Stage 1)
  god_metal: {
    id: 'god_metal', tier: 'God', type: 'metal', baseName: 'Aureon', evoName: 'Aureos', role: 'Divine Armor Breaker',
    stats: { hp: 120, atk: 165, def: 140, spd: 115 },
    skills: [
      { lv: 1,  name: 'Sacred Claw',        mult: 1.00, kind: 'atk',  desc: 'Divine metal strike (100% ATK).' },
      { lv: 5,  name: 'Radiant Slash',      mult: 1.25, kind: 'atk',  desc: '125% ATK, lowers DEF by 20%.' },
      { lv: 10, name: 'Blade Ward',         mult: 0,    kind: 'buff', desc: '+25% DEF & reflects 20% DMG.' },
      { lv: 15, name: 'Sovereign Blade',    mult: 1.70, kind: 'atk',  pierce: 0.40, desc: '170% ATK, ignores 40% DEF.' },
      { lv: 20, name: 'Astral Sword Domain',mult: 2.80, kind: 'ulti', lifesteal: 0.15, pierce: 0.30, desc: '280% ATK, armor pierce & 15% lifesteal.' }
    ]
  },
  god_wood: {
    id: 'god_wood', tier: 'God', type: 'wood', baseName: 'Sylvlet', evoName: 'Sylvakor', role: 'Immortal Healer',
    stats: { hp: 160, atk: 120, def: 135, spd: 125 },
    skills: [
      { lv: 1,  name: 'Emerald Vine',       mult: 1.00, kind: 'atk',  desc: 'Sacred forest lash (100% ATK).' },
      { lv: 5,  name: "Nature's Lash",      mult: 1.15, kind: 'atk',  lifesteal: 0.35, desc: '115% ATK, heals 35% of DMG.' },
      { lv: 10, name: 'Verdant Grace',      mult: 0,    kind: 'heal', healPct: 0.30, desc: 'Cleanses all debuffs & heals 30% HP.' },
      { lv: 15, name: 'Forest Bramble',     mult: 1.55, kind: 'atk',  desc: '155% ATK, roots & weakens foe.' },
      { lv: 20, name: 'Primordial Eden',    mult: 2.40, kind: 'ulti', healPct: 0.45, desc: '240% ATK & restores 45% Max HP.' }
    ]
  },
  god_water_god: {
    id: 'god_water_god', tier: 'God', type: 'water_god', baseName: 'Leviath', evoName: 'Leviathos', role: 'Abyssal Controller',
    stats: { hp: 150, atk: 135, def: 145, spd: 110 },
    skills: [
      { lv: 1,  name: 'Ocean Fang',         mult: 1.00, kind: 'atk',  desc: 'Deep sea strike (100% ATK).' },
      { lv: 5,  name: 'Torrential Jet',     mult: 1.15, kind: 'atk',  desc: '115% ATK high-pressure beam.' },
      { lv: 10, name: 'Abyssal Veil',       mult: 0,    kind: 'buff', shieldPct: 0.25, desc: 'Creates 25% Max HP water shield.' },
      { lv: 15, name: 'Tidal Crash',        mult: 1.60, kind: 'atk',  desc: '160% ATK (+35% vs debuffed foes).' },
      { lv: 20, name: "Leviathan's Deluge", mult: 2.65, kind: 'ulti', effect: 'freeze', shieldPct: 0.25, desc: '265% ATK, guaranteed Freeze & 25% shield.' }
    ]
  },
  god_fire_god: {
    id: 'god_fire_god', tier: 'God', type: 'fire_god', baseName: 'Solaris', evoName: 'Solarix', role: 'Solar Nuker',
    stats: { hp: 110, atk: 175, def: 115, spd: 140 },
    skills: [
      { lv: 1,  name: 'Sun Claw',           mult: 1.00, kind: 'atk',  desc: 'Solar ember strike (100% ATK).' },
      { lv: 5,  name: 'Solar Flare',        mult: 1.30, kind: 'atk',  effect: 'burn', desc: '130% ATK, guaranteed Sacred Burn.' },
      { lv: 10, name: 'Ignition Core',      mult: 0,    kind: 'buff', desc: '+30% ATK & +25% Crit Rate.' },
      { lv: 15, name: 'Blazing Cyclone',    mult: 1.80, kind: 'atk',  bonusCrit: 0.50, desc: '180% ATK, auto-Crit on Burned foe.' },
      { lv: 20, name: 'Supernova Extinction', mult: 3.10, kind: 'ulti', pierce: 0.35, desc: '310% ATK supreme burst, ignores 35% DEF.' }
    ]
  },
  god_earth: {
    id: 'god_earth', tier: 'God', type: 'earth', baseName: 'Gaiapup', evoName: 'Gaiadon', role: 'Titan Tank',
    stats: { hp: 175, atk: 130, def: 165, spd: 70 },
    skills: [
      { lv: 1,  name: 'Amber Bash',         mult: 1.00, kind: 'atk',  desc: 'Heavy earth slam (100% ATK).' },
      { lv: 5,  name: 'Stone Slam',         mult: 1.20, kind: 'atk',  desc: '120% ATK & +15% DEF.' },
      { lv: 10, name: 'Fortress Domain',    mult: 0,    kind: 'buff', desc: '+40% DEF & immune to CC.' },
      { lv: 15, name: 'Continental Crush',  mult: 1.50, kind: 'atk',  defScale: 0.50, effect: 'stun', desc: '150% ATK + 50% DEF, 30% Stun.' },
      { lv: 20, name: 'Terra Cataclysm',    mult: 2.45, kind: 'ulti', defScale: 0.50, shieldPct: 0.35, desc: '245% ATK + 50% DEF & 35% shield.' }
    ]
  },

  // UNIQUE MYTHIC DRAGON/FAIRY (BST 650)
  aethelgard: {
    id: 'aethelgard', tier: 'Mythic', type: 'mythic', baseName: 'Aethelgard (Stage 1)', evoName: 'Aethelgard', role: 'Celestial Prism Dragon',
    stats: { hp: 155, atk: 185, def: 145, spd: 165 },
    passive: 'Celestial Sovereignty: Immune to Stun/Freeze, starts with 20% HP Astral Ward, marks enemies with Starlight Mark.',
    skills: [
      { lv: 1,  name: 'Prism Fang',           mult: 1.15, kind: 'atk',  desc: 'Celestial crystal bite (115% ATK).' },
      { lv: 5,  name: 'Prismatic Dragon Claw',mult: 1.50, kind: 'atk',  pierce: 0.35, desc: '150% ATK, shatters shields & lowers DEF.' },
      { lv: 10, name: 'Aether Starlight Domain', mult: 1.20, kind: 'atk', healPct: 0.15, desc: '120% ATK, cleanses & heals 15% HP.' },
      { lv: 15, name: 'Cosmic Aether Breath', mult: 2.20, kind: 'atk',  pierce: 0.60, desc: '220% ATK, ignores 60% DEF.' },
      { lv: 20, name: 'Celestial Judgement: Astral End', mult: 3.60, kind: 'ulti', healPct: 0.20, pierce: 0.50, desc: '360% ATK Mythic annihilation.' }
    ]
  }
};

const STANDARD_18_IDS = [
  'normal','fire','water','grass','electric','ice',
  'fighting','poison','ground','flying','psychic','bug',
  'rock','ghost','dragon','dark','steel','fairy'
];

// 18 Held Battle Items
const HELD_ITEMS = [
  { id: 'item_01', name: 'Power Fang',      rarity: 'Rare',      price: 450,  tag: 'ATK +15%',      desc: 'Increases holder ATK by +15% in battle.' },
  { id: 'item_02', name: 'Iron Buckler',    rarity: 'Rare',      price: 450,  tag: 'DEF +15%',      desc: 'Increases holder DEF by +15% in battle.' },
  { id: 'item_03', name: 'Swift Feather',   rarity: 'Rare',      price: 450,  tag: 'SPD +15%',      desc: 'Increases holder SPD by +15% in battle.' },
  { id: 'item_04', name: 'Vitality Heart',  rarity: 'Rare',      price: 450,  tag: 'HP +15%',       desc: 'Increases holder Max HP by +15% in battle.' },
  { id: 'item_05', name: 'Quick Claw',      rarity: 'Legendary', price: 1500, tag: 'First Strike',  desc: 'Strikes first on Turn 1 (25% chance each turn).' },
  { id: 'item_06', name: 'Phoenix Feather', rarity: 'Legendary', price: 1800, tag: 'Revive',        desc: 'Once per battle: revives with 35% Max HP on fatal hit.' },
  { id: 'item_07', name: 'Crit Lens',       rarity: 'Epic',      price: 900,  tag: 'Crit +10%',     desc: '+10% Crit Rate and +15% Crit Damage.' },
  { id: 'item_08', name: 'Vampire Fang',    rarity: 'Epic',      price: 950,  tag: 'Lifesteal 15%', desc: 'Restores HP equal to 15% of attack damage dealt.' },
  { id: 'item_09', name: 'Purify Bell',     rarity: 'Epic',      price: 850,  tag: 'Cleanse',       desc: 'Every 2 turns, cleanses debuffs and heals 5% HP.' },
  { id: 'item_10', name: 'Focus Sash',      rarity: 'Legendary', price: 1600, tag: 'Endure (1 HP)', desc: 'Once per battle: survives fatal hit with 1 HP.' },
  { id: 'item_11', name: 'Thorn Armor',     rarity: 'Epic',      price: 900,  tag: 'Reflect 15%',   desc: 'Reflects 15% of incoming attack damage.' },
  { id: 'item_12', name: 'Mirage Cloak',    rarity: 'Epic',      price: 900,  tag: 'Dodge +10%',    desc: 'Increases Dodge Rate by +10%.' },
  { id: 'item_13', name: 'Ulti Crystal',    rarity: 'Legendary', price: 1700, tag: 'Ulti +15%',     desc: 'Boosts Lv.20 Ultimate skill damage by +15%.' },
  { id: 'item_14', name: 'Flame Ruby',      rarity: 'Rare',      price: 500,  tag: 'Fire DMG +20%', desc: 'Boosts Fire-type skill damage by +20%.' },
  { id: 'item_15', name: 'Aqua Pearl',      rarity: 'Rare',      price: 500,  tag: 'Water DMG +20%',desc: 'Boosts Water-type skill damage by +20%.' },
  { id: 'item_16', name: 'Nature Leaf',     rarity: 'Rare',      price: 520,  tag: 'HP Regen 6%',   desc: 'Heals 6% Max HP every turn & +15% Grass DMG.' },
  { id: 'item_17', name: 'Volt Charm',      rarity: 'Rare',      price: 500,  tag: 'Elec DMG +20%', desc: 'Boosts Electric-type skill damage by +20%.' },
  { id: 'item_18', name: 'Mystic Crown',    rarity: 'Legendary', price: 2000, tag: 'All Stats +8%', desc: '+8% HP, ATK, DEF, SPD & +10% Elemental DMG.' }
];

// 10 Avatar Frames
const AVATAR_FRAMES = [
  { id: 'frame_00', name: 'Classic Border',    rarity: 'Common', price: 0,    img: null },
  { id: 'frame_01', name: 'Frost Crystal',     rarity: 'Rare',   price: 350,  img: 'assets/frames/frame_01.png' },
  { id: 'frame_02', name: 'Oceanic Tide',      rarity: 'Rare',   price: 350,  img: 'assets/frames/frame_02.png' },
  { id: 'frame_03', name: 'Emerald Spirit',    rarity: 'Rare',   price: 350,  img: 'assets/frames/frame_03.png' },
  { id: 'frame_04', name: 'Arcane Void',       rarity: 'Epic',   price: 800,  img: 'assets/frames/frame_04.png' },
  { id: 'frame_05', name: 'Cyber Neon',        rarity: 'Epic',   price: 800,  img: 'assets/frames/frame_05.png' },
  { id: 'frame_06', name: 'Valiant Paladin',   rarity: 'Epic',   price: 850,  img: 'assets/frames/frame_06.png' },
  { id: 'frame_07', name: 'Dragon Emperor',    rarity: 'Legend', price: 1800, img: 'assets/frames/frame_07.png' },
  { id: 'frame_08', name: 'Solar Phoenix',     rarity: 'Legend', price: 1800, img: 'assets/frames/frame_08.png' },
  { id: 'frame_09', name: 'Celestial Cosmos',  rarity: 'Legend', price: 2000, img: 'assets/frames/frame_09.png' },
  { id: 'frame_10', name: 'Divine Sovereign',  rarity: 'Legend', price: 2200, img: 'assets/frames/frame_10.png' }
];

// 4 Adventure Maps (Global Success Grades 6, 7, 8, 9)
const ADVENTURE_MAPS = [
  {
    id: 1, name: 'Meadow of Beginnings', grade: 'Grade 6 — Global Success', lvRange: [1, 5],
    bg: 'assets/maps/map1.svg', wildPool: ['normal','grass','water','fire','bug','flying'],
    baseExp: 45, baseGold: 35, dropChance: 0.25, dropTiers: ['Rare'],
    leaders: [
      { id: 'm1_l1', name: 'Leader Mia',    petId: 'grass',     lv: 3, bstBoost: 1.12 },
      { id: 'm1_l2', name: 'Leader Leo',    petId: 'water',     lv: 4, bstBoost: 1.14 },
      { id: 'm1_l3', name: 'Leader Ken',    petId: 'fire',      lv: 4, bstBoost: 1.16 },
      { id: 'm1_l4', name: 'Leader Hana',   petId: 'electric',  lv: 5, bstBoost: 1.18 },
      { id: 'm1_l5', name: 'Guardian Sylvan', petId: 'god_wood', lv: 6, bstBoost: 1.10, isGodLeader: true }
    ]
  },
  {
    id: 2, name: 'Azure Coastline', grade: 'Grade 7 — Global Success', lvRange: [5, 10],
    bg: 'assets/maps/map2.svg', wildPool: ['water','ice','electric','poison','ground','rock'],
    baseExp: 140, baseGold: 80, dropChance: 0.35, dropTiers: ['Rare','Epic'],
    leaders: [
      { id: 'm2_l1', name: 'Leader Kai',     petId: 'ice',           lv: 7,  bstBoost: 1.15 },
      { id: 'm2_l2', name: 'Leader Chloe',   petId: 'poison',        lv: 8,  bstBoost: 1.16 },
      { id: 'm2_l3', name: 'Leader Noah',    petId: 'ground',        lv: 9,  bstBoost: 1.18 },
      { id: 'm2_l4', name: 'Leader Aria',    petId: 'fighting',      lv: 10, bstBoost: 1.20 },
      { id: 'm2_l5', name: 'Guardian Abyss', petId: 'god_water_god', lv: 11, bstBoost: 1.12, isGodLeader: true }
    ]
  },
  {
    id: 3, name: 'Crimson Highlands', grade: 'Grade 8 — Global Success', lvRange: [10, 15],
    bg: 'assets/maps/map3.svg', wildPool: ['fire','fighting','psychic','ghost','dark','steel'],
    baseExp: 480, baseGold: 165, dropChance: 0.45, dropTiers: ['Rare','Epic','Legendary'],
    leaders: [
      { id: 'm3_l1', name: 'Leader Zane',     petId: 'psychic',      lv: 12, bstBoost: 1.18 },
      { id: 'm3_l2', name: 'Leader Luna',     petId: 'ghost',        lv: 13, bstBoost: 1.20 },
      { id: 'm3_l3', name: 'Leader Victor',   petId: 'steel',        lv: 14, bstBoost: 1.22 },
      { id: 'm3_l4', name: 'Leader Raven',    petId: 'dark',         lv: 15, bstBoost: 1.25 },
      { id: 'm3_l5', name: 'Guardian Ignis',  petId: 'god_fire_god', lv: 16, bstBoost: 1.15, isGodLeader: true }
    ]
  },
  {
    id: 4, name: 'Celestial Spire', grade: 'Grade 9 — Global Success', lvRange: [15, 20],
    bg: 'assets/maps/map4.svg', wildPool: ['dragon','fairy','psychic','dark','steel','rock'],
    baseExp: 1450, baseGold: 320, dropChance: 0.60, dropTiers: ['Epic','Legendary'],
    leaders: [
      { id: 'm4_l1', name: 'Grandmaster Theo',  petId: 'dragon',     lv: 17, bstBoost: 1.20 },
      { id: 'm4_l2', name: 'Grandmaster Lyra',  petId: 'fairy',      lv: 18, bstBoost: 1.22 },
      { id: 'm4_l3', name: 'Guardian Aureos',   petId: 'god_metal',  lv: 19, bstBoost: 1.15, isGodLeader: true },
      { id: 'm4_l4', name: 'Guardian Gaiadon',  petId: 'god_earth',  lv: 19, bstBoost: 1.18, isGodLeader: true },
      { id: 'm4_l5', name: 'Celestial Sovereign', petId: 'aethelgard', lv: 20, bstBoost: 1.15, isGodLeader: true }
    ]
  }
];

// EXP Formula: Doubles early (Lv1->5), steep late-game curve up to Lv20
function expNeededForLevel(lv) {
  if (lv >= 20) return 999999;
  if (lv <= 5) return Math.round(50 * Math.pow(2, lv - 1)); // 50, 100, 200, 400, 800
  return Math.round(800 * Math.pow(1.42, lv - 5));
}

function getPetSprite(speciesId, lv, view = 'front') {
  const isEvolved = lv >= 15;
  const stage = lv <= 1 ? 'egg' : (isEvolved ? 'evolved' : 'base');
  if (view === 'back') {
    const backStage = isEvolved ? 'evolved_back' : 'base_back';
    return `assets/pets/${speciesId}_${backStage}.png`;
  }
  return `assets/pets/${speciesId}_${stage}.png`;
}

function computePetStats(pet) {
  const sp = PET_SPECIES[pet.speciesId] || PET_SPECIES.normal;
  const isEvolved = pet.lv >= 15;
  const stageMult = isEvolved ? 1.0 : (sp.tier === 'Standard' ? 0.65 : 0.70);
  const lvScale = 0.55 + (pet.lv * 0.045); // Scales smoothly from Lv1 to Lv20
  let s = {
    hp:  Math.round(sp.stats.hp  * stageMult * lvScale * 2.4),
    atk: Math.round(sp.stats.atk * stageMult * lvScale),
    def: Math.round(sp.stats.def * stageMult * lvScale),
    spd: Math.round(sp.stats.spd * stageMult * lvScale),
    critRate: 0.08,
    critDmg: 1.50,
    dodge: 0.04,
    ultiBonus: 0,
    res: 0
  };
  // Apply Nature
  const nat = NATURES.find(n => n.id === pet.natureId);
  if (nat) {
    if (nat.up) s[nat.up] = Math.round(s[nat.up] * 1.10);
    if (nat.down && s[nat.down] !== undefined) s[nat.down] = Math.round(s[nat.down] * 0.90);
    if (nat.special === 'all3') {
      s.hp = Math.round(s.hp * 1.03); s.atk = Math.round(s.atk * 1.03);
      s.def = Math.round(s.def * 1.03); s.spd = Math.round(s.spd * 1.03);
    }
    if (nat.special === 'crit8') { s.critRate += 0.08; s.def = Math.round(s.def * 0.95); }
    if (nat.special === 'res12') { s.res += 0.12; s.atk = Math.round(s.atk * 0.95); }
    if (nat.special === 'ulti8') { s.ultiBonus += 0.08; s.hp = Math.round(s.hp * 0.95); }
  }
  // Apply Held Item
  if (pet.itemId) {
    if (pet.itemId === 'item_01') s.atk = Math.round(s.atk * 1.15);
    if (pet.itemId === 'item_02') s.def = Math.round(s.def * 1.15);
    if (pet.itemId === 'item_03') s.spd = Math.round(s.spd * 1.15);
    if (pet.itemId === 'item_04') s.hp  = Math.round(s.hp  * 1.15);
    if (pet.itemId === 'item_07') { s.critRate += 0.10; s.critDmg += 0.15; }
    if (pet.itemId === 'item_12') s.dodge += 0.10;
    if (pet.itemId === 'item_13') s.ultiBonus += 0.15;
    if (pet.itemId === 'item_18') {
      s.hp = Math.round(s.hp * 1.08); s.atk = Math.round(s.atk * 1.08);
      s.def = Math.round(s.def * 1.08); s.spd = Math.round(s.spd * 1.08);
    }
  }
  if (pet.bstBoost) {
    s.hp = Math.round(s.hp * pet.bstBoost);
    s.atk = Math.round(s.atk * pet.bstBoost);
    s.def = Math.round(s.def * pet.bstBoost);
    s.spd = Math.round(s.spd * pet.bstBoost);
  }
  return s;
}
