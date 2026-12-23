import type {
  Generation,
  ID,
  ItemName,
  MoveCategory,
  NatureName,
  StatID,
  StatsTable,
  Terrain,
  TypeName,
  Weather,
} from '../data/interface';
import {toID} from '../util';
import type {Field, Side} from '../field';
import type {Move} from '../move';
import type {Pokemon} from '../pokemon';
import {Stats} from '../stats';
import type {RawDesc} from '../desc';
import {IF_MEGA_STONES} from '../data/items';

const EV_ITEMS = [
  'Macho Brace',
  'Power Anklet',
  'Power Band',
  'Power Belt',
  'Power Bracer',
  'Power Lens',
  'Power Weight',
];

export function isGrounded(pokemon: Pokemon, field: Field) {
  return (field.isGravity || pokemon.hasItem('Iron Ball') ||
    (!pokemon.hasType('Flying') &&
      !pokemon.hasAbility('Levitate', 'Impalpable', 'Shields Up', 'Eelevate') &&
      !pokemon.hasItem('Air Balloon')));
}

export function getModifiedStat(stat: number, mod: number, gen?: Generation,
  isMeteorShower?: boolean) {
  mod = mod < 0 && isMeteorShower ? 0 : mod;
  if (gen && [1, 2, 10].includes(gen.num)) {
    if (mod >= 0) {
      const pastGenBoostTable = [1, 1.5, 2, 2.5, 3, 3.5, 4];
      stat = Math.floor(stat * pastGenBoostTable[mod]);
    } else {
      const numerators = [100, 66, 50, 40, 33, 28, 25];
      stat = Math.floor((stat * numerators[-mod]) / 100);
    }
    return Math.min(999, Math.max(1, stat));
  }

  const numerator = 0;
  const denominator = 1;
  const modernGenBoostTable = [
    [2, 8],
    [2, 7],
    [2, 6],
    [2, 5],
    [2, 4],
    [2, 3],
    [2, 2],
    [3, 2],
    [4, 2],
    [5, 2],
    [6, 2],
    [7, 2],
    [8, 2],
  ];
  stat = OF16(stat * modernGenBoostTable[6 + mod][numerator]);
  stat = Math.floor(stat / modernGenBoostTable[6 + mod][denominator]);

  return stat;
}

export function computeFinalStats(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  field: Field,
  ...stats: StatID[]
) {
  const sides: Array<[Pokemon, Side]> =
    [[attacker, field.attackerSide], [defender, field.defenderSide]];
  for (const [pokemon, side] of sides) {
    for (const stat of stats) {
      if (stat === 'spe') {
        let opp;
        let oppSide;
        if (pokemon === attacker) {
          opp = defender;
          oppSide = field.defenderSide;
        } else {
          opp = attacker;
          oppSide = field.attackerSide;
        }
        pokemon.stats.spe = getFinalSpeed(gen, pokemon, field, side, opp, oppSide);
      } else {
        pokemon.stats[stat] = getModifiedStat(pokemon.rawStats[stat]!, pokemon.boosts[stat]!, gen,
          field.hasWeather('Meteor'));
      }
    }
  }
}

export function getFinalSpeed(gen: Generation, pokemon: Pokemon, field: Field, side: Side,
  opp?: Pokemon, oppSide?: Side) {
  const weather = field.weather || '';
  const terrain = field.terrain;
  let speed = getModifiedStat(pokemon.rawStats.spe, pokemon.boosts.spe, gen,
    field.hasWeather('Meteor'));
  const speedMods = [];

  if (side.isTailwind) speedMods.push(8192);
  // Pledge swamp would get applied here when implemented
  // speedMods.push(1024);

  if ((pokemon.hasAbility('Berry Diet', 'Berry Feast', 'Germinate', 'Off-Scale', 'Unburden') &&
      pokemon.abilityOn) ||
      (pokemon.hasAbility('Chlorophyll', 'Fast Venom', 'Growing Grass', 'Quick Delivery',
        'Speed Demon', 'Summer Heat', 'Sun Bathe', 'Sunlit Flight') && weather.includes('Sun')) ||
      (pokemon.hasAbility('Sand Rush', 'Sharpshooter', 'Soulstone', 'Tundra Rush') &&
        ['Sand', 'Dust Devil'].includes(weather)) ||
      (pokemon.hasAbility('Hydrophilic', 'Hydrotechnic', 'Marine Menace', 'Swift Swim',
        'Wet Bugs', 'champion') && weather.includes('Rain')) ||
      (pokemon.hasAbility('Abominable', 'Polar Power', 'Slush Rush', 'Tundra Rush') &&
        ['Hail', 'Snow', 'Absolute Zero'].includes(weather)) ||
      (pokemon.hasAbility('Surge Surfer') && terrain === 'Electric') ||
      (pokemon.hasAbility('Monster Mash') && weather === 'Grave') ||
      (pokemon.hasAbility('Toxic Wisdom') && weather === 'Acid') ||
      (pokemon.hasAbility('awesomeability') && (weather || terrain)) ||
      (pokemon.hasAbility('Starwalker') && weather === 'Meteor')
  ) {
    if (gen.num === 11) {
      speedMods.push(6144);
    } else {
      speedMods.push(8192);
    }
  } else if (pokemon.hasAbility('Quick Feet', 'Snakewood') && pokemon.status) {
    speedMods.push(6144);
  } else if (pokemon.hasAbility('Slow Start', 'Pristine Dessert') && pokemon.abilityOn) {
    speedMods.push(2048);
  } else if (isQPActive(pokemon, field) && getQPBoostedStat(pokemon, gen) === 'spe') {
    speedMods.push(6144);
  } else if (pokemon.hasAbility('Quickstart') && pokemon.abilityOn) {
    speedMods.push(8192);
  }
  if (side.isCharged && pokemon.hasAbility('Howling Thunder')) {
    speedMods.push(6144);
  }
  if (opp && oppSide) {
    if (pokemon.hasAbility('Bewitching Tail') && opp.hasStatus('drs')) {
      speedMods.push(4915);
    } else if (pokemon.hasAbility('Gravedrum') && (opp.hasStatus('brn') ||
      oppSide.isBlastblighted)) {
      speedMods.push(8192);
    }
  }

  if (pokemon.hasAbility('Misty Step') && isGrounded(pokemon, field) && field.hasTerrain('Misty')) {
    speedMods.push(8192);
  }

  if (opp) {
    if (pokemon.hasAbility('Demon Parade') && opp.hasStatus('brn')) {
      speedMods.push(8192);
    } else if (opp.hasAbility('Supersour Syrup') && opp.abilityOn) {
      switch (pokemon.boosts.spe) {
      case -5:
        speedMods.push(3584);
        break;
      case -4:
        speedMods.push(3511);
        break;
      case -3:
        speedMods.push(3413);
        break;
      case -2:
        speedMods.push(3277);
        break;
      case -1:
        speedMods.push(3072);
        break;
      case 0:
        speedMods.push(2731);
        break;
      case 1:
        speedMods.push(2731);
        break;
      case 2:
        speedMods.push(3072);
        break;
      case 3:
        speedMods.push(3277);
        break;
      case 4:
        speedMods.push(3413);
        break;
      case 5:
        speedMods.push(3511);
        break;
      case 6:
        speedMods.push(3584);
        break;
      default:
      }
    }
  }

  if (!pokemon.hasAbility('Absolute Zero') && weather.includes('Absolute Zero')) {
    speedMods.push(3072);
  }

  if (!(pokemon.hasAbility('Berry Diet', 'Berry Feast', 'Germinate', 'Off-Scale', 'Unburden') &&
    pokemon.abilityOn)) {
    // Unburden active implies item no longer present
    if (pokemon.hasItem('Choice Scarf')) {
      speedMods.push(6144);
    } else if (pokemon.hasItem('Iron Ball', ...EV_ITEMS)) {
      speedMods.push(2048);
    } else if (pokemon.hasItem('Quick Powder') && pokemon.named('Ditto')) {
      speedMods.push(8192);
    }
  }

  if (side.isBubbleblighted) {
    speedMods.push(8192);
  }

  if (pokemon.hasAbility('Katabatic Winds') && field.isGravity) {
    speedMods.push(6144);
  }

  if ((pokemon.hasAbility('Big Lady') && pokemon.isBig) ||
    (pokemon.hasAbility('Kaiju Killer') && opp?.isBig)) {
    switch (pokemon.boosts.spe) {
    case -6:
      speedMods.push(4681);
      break;
    case -5:
      speedMods.push(4778);
      break;
    case -4:
      speedMods.push(4915);
      break;
    case -3:
      speedMods.push(5120);
      break;
    case -2:
      speedMods.push(5461);
      break;
    case -1:
      speedMods.push(6144);
      break;
    case 0:
      speedMods.push(6144);
      break;
    case 1:
      speedMods.push(5461);
      break;
    case 2:
      speedMods.push(5120);
      break;
    case 3:
      speedMods.push(4915);
      break;
    case 4:
      speedMods.push(4778);
      break;
    case 5:
      speedMods.push(4681);
      break;
    default:
    }
  }

  speed = OF32(pokeRound((speed * chainMods(speedMods, 410, 131172)) / 4096));
  if (pokemon.hasStatus('par') && !pokemon.hasAbility('Quick Feet', 'Snakewood')) {
    speed = Math.floor(OF32(speed * ([1, 2, 3, 4, 5, 6, 10, 11].includes(gen.num) ? 25 : 50)) /
      100);
  }


  speed = Math.min((gen.num <= 2 || gen.num === 10) ? 999 : 10000, speed);
  return Math.max(0, speed);
}

export function getMoveEffectiveness(
  gen: Generation,
  move: Move,
  type: TypeName,
  isGhostRevealed?: boolean,
  isGravity?: boolean,
  isRingTarget?: boolean,
  isPerforated?: boolean,
  isRuststorm?: boolean,
  isGoggles?: boolean,
  isAirControlled?: boolean,
) {
  if (isGhostRevealed && type === 'Ghost' && move.hasType('Normal', 'Fighting')) {
    return 1;
  } else if ((isAirControlled || isGravity) && type === 'Flying' && move.hasType('Ground')) {
    return 1;
  } else if (isPerforated && type === 'Steel' && move.hasType('Poison')) {
    return 1;
  } else if (move.named('Freeze-Dry') && type === 'Water') {
    return 2;
  } else if (move.named('Flytrap') && type === 'Bug') {
    return 2;
  } else if (move.named('Lone Shot') && type === 'Silly') {
    return 2;
  } else if (move.named('Frozen Cleave') && type === 'Water') {
    return 2;
  } else if (move.named('Soul Wind') && type === 'Ghost') {
    return 2;
  } else if (move.named('Dragonator') && type === 'Dragon') {
    return 2;
  } else if (move.named('Magnet Bomb') && type === 'Steel' && gen.num === 13) {
    return 2;
  } else if (move.named('Feebas Pro Shops') && type === 'Ghost') {
    return 2;
  } else if (move.flags.powder && (type === 'Grass' || isGoggles)) {
    return 0;
  } else if (move.named('Nihil Light') && type === 'Fairy') {
    return 1;
  } else if (move.named('Bad Apple!!') && type === 'Fairy') {
    return 2;
  } else if (move.named('Splat Bomb') && type === 'Poison') {
    return 2;
  } else {
    let effectiveness = gen.types.get(toID(move.type))!.effectiveness[type]!;
    if (effectiveness === 0 && isRingTarget) {
      effectiveness = 1;
    }
    if (move.named('Flying Press')) {
      // Can only do this because flying has no other interactions
      effectiveness *= gen.types.get('flying' as ID)!.effectiveness[type]!;
    }
    if (isRuststorm && type === 'Steel' && effectiveness < 1) {
      effectiveness = 1;
    }
    return effectiveness;
  }
}

export function checkAirLock(pokemon: Pokemon, field: Field) {
  if (pokemon.hasAbility('Air Lock', 'Cloud Nine')) {
    field.weather = undefined;
  }
}

export function checkTeraformZero(pokemon: Pokemon, field: Field) {
  if (pokemon.hasAbility('Teraform Zero') && pokemon.abilityOn) {
    field.weather = undefined;
    field.terrain = undefined;
  }
}

export function checkForecast(pokemon: Pokemon, weather?: Weather) {
  if (pokemon.hasAbility('Forecast') && pokemon.named('Castform')) {
    switch (weather) {
    case 'Sun':
    case 'Harsh Sunshine':
      pokemon.types = ['Fire'];
      break;
    case 'Rain':
    case 'Heavy Rain':
      pokemon.types = ['Water'];
      break;
    case 'Hail':
    case 'Snow':
    case 'Absolute Zero':
      pokemon.types = ['Ice'];
      break;
    default:
      pokemon.types = ['Normal'];
    }
  }
}

export function checkFourSeasons(pokemon: Pokemon, weather?: Weather) {
  if (pokemon.hasAbility('Four Seasons') && pokemon.named('Okina Matara')) {
    switch (weather) {
    case 'Sun':
      pokemon.types = ['Fire', 'Dark'];
      break;
    case 'Rain':
      pokemon.types = ['Water', 'Dark'];
      break;
    case 'Snow':
      pokemon.types = ['Rock', 'Dark'];
      break;
    case 'Sand':
      pokemon.types = ['Rock', 'Dark'];
      break;
    default:
      pokemon.types = ['Normal', 'Dark'];
    }
  }
}

export function checkItem(pokemon: Pokemon, magicRoomActive?: boolean, isStenched?: boolean,
  isLockedDown?: boolean) {
  // Pokemon with Klutz still get their speed dropped in generation 4
  if (pokemon.gen.num === 4 && pokemon.hasItem('Iron Ball')) return;
  if (
    pokemon.hasAbility('Klutz') && !EV_ITEMS.includes(pokemon.item!) ||
    magicRoomActive || isStenched || isLockedDown
  ) {
    pokemon.disabledItem = pokemon.item;
    pokemon.item = '' as ItemName;
  }
}

export function checkRawStatChanges(
  pokemon: Pokemon,
  powerTrickActive?: boolean,
  wonderRoomActive?: boolean,
) {
  if (powerTrickActive) {
    [pokemon.rawStats.atk, pokemon.rawStats.def] = [pokemon.rawStats.def, pokemon.rawStats.atk];
  }
  if (wonderRoomActive) {
    [pokemon.rawStats.def, pokemon.rawStats.spd] = [pokemon.rawStats.spd, pokemon.rawStats.def];
  }
//  Power Trick acts first - the two checks could be separated into their own
//  functions, but keeping them together ensures they apply in the correct order
}

export function checkIntimidate(gen: Generation, source: Pokemon, target: Pokemon) {
  const blocked =
    target.hasAbility('Clear Body', 'Eliminate', 'Full Metal Body', 'Hunger Fate', 'Hyper Cutter',
      'Metagaming', 'Obsidian Body', 'Protolithos', 'Rustle Rage', 'Smoke Absorb', 'White Smoke',
      'toxic masculinity') ||
    // More abilities now block Intimidate in Gen 8+ (DaWoblefet, Cloudy Mistral)
    ((gen.num >= 8 && gen.num !== 10) && target.hasAbility('Inner Focus', 'Own Tempo', 'Oblivious',
      'Prideful', 'Scrappy', 'Socially Unaware', 'Bravery')) ||
    target.hasItem('Clear Amulet');
  if (source.hasAbility('Dominate', 'Eliminate', 'Incorporate', 'Inflame', 'Intimidate',
    'Migrate', 'Obliterate', 'Sea Monster', 'Underestimate', 'Venom Glare') &&
    source.abilityOn && !blocked) {
    if (target.hasAbility('Combative', 'Contrary', 'Defiant', 'Guard Dog', 'Fight and Flight',
      'Royal Guard')) {
      target.boosts.atk = Math.min(6, target.boosts.atk + 1);
    } else if (target.hasAbility('Simple')) {
      target.boosts.atk = Math.max(-6, target.boosts.atk - 2);
    } else {
      target.boosts.atk = Math.max(-6, target.boosts.atk - 1);
    }
    if (target.hasAbility('Competitive', 'Goo-Getter', 'Neutral Match', 'Polarity')) {
      target.boosts.spa = Math.min(6, target.boosts.spa + 2);
    }
  }
  if (target.hasAbility('Metagaming')) {
    target.boosts.spa = Math.min(6, target.boosts.spa + 2);
  }
}

export function checkFlygonMega(source: Pokemon, desc: RawDesc, isAttacker: boolean) {
  if (source.item) {
    if (source.hasAbility('i\'ll get a mega this time i swear') &&
      Object.keys(IF_MEGA_STONES).includes(source.item)) {
      source.rawStats.hp += 2;
      source.rawStats.atk += 22;
      source.rawStats.def += 22;
      source.rawStats.spa += 22;
      source.rawStats.spd += 22;
      source.rawStats.spe += 22;
      if (isAttacker) {
        desc.attackerAbility = source.ability;
      } else {
        desc.defenderAbility = source.ability;
      }
    }
  }
}

export function checkChainedWrath(gen: Generation, field: Field, source: Pokemon, target: Pokemon) {
  if (getFinalSpeed(gen, target, field, field.attackerSide, source) >
    getFinalSpeed(gen, source, field, field.attackerSide, target) &&
    source.hasAbility('Chained Wrath')) {
    source.boosts.atk = Math.min(6, source.boosts.atk + 1);
  }
}

export function checkBigAbilities(source: Pokemon, target: Pokemon) {
  if (source.hasAbility('Big Lady') && source.isBig) {
    source.boosts.atk = Math.min(6, source.boosts.atk + 1);
    source.boosts.def = Math.min(6, source.boosts.def + 1);
    source.boosts.spa = Math.min(6, source.boosts.spa + 1);
    source.boosts.spd = Math.min(6, source.boosts.spd + 1);
  } else if (source.hasAbility('Kaiju Killer') && target.isBig) {
    source.boosts.atk = Math.min(6, source.boosts.atk + 1);
    source.boosts.def = Math.min(6, source.boosts.def + 1);
    source.boosts.spa = Math.min(6, source.boosts.spa + 1);
    source.boosts.spd = Math.min(6, source.boosts.spd + 1);
  }
}

export function checkKatabaticWinds(source: Pokemon, field: Field) {
  if (source.hasAbility('Katabatic Winds') && field.isGravity) {
    source.boosts.spd = Math.min(6, source.boosts.spd + 1);
  }
}

export function checkSurprise(gen: Generation, source: Pokemon, target: Pokemon) {
  const blocked =
    target.hasAbility('Clear Body', 'Smoke Absorb', 'White Smoke', 'Hyper Cutter',
      'Full Metal Body') ||
    // More abilities now block Intimidate in Gen 8+ (DaWoblefet, Cloudy Mistral)
    (target.hasAbility('Inner Focus', 'Own Tempo', 'Oblivious', 'Prideful', 'Scrappy',
      'Socially Unaware', 'Bravery')) ||
    target.hasItem('Clear Amulet') || target.hasType('Psychic');
  if (source.hasAbility('Surprise') && source.abilityOn && !blocked) {
    if (target.hasAbility('Contrary', 'Competitive', 'Goo-Getter', 'Neutral Match', 'Unfiltered',
      'Polarity')) {
      target.boosts.spa = Math.min(6, target.boosts.spa + 1);
    } else if (target.hasAbility('Simple')) {
      target.boosts.spa = Math.max(-6, target.boosts.spa - 2);
    } else {
      target.boosts.spa = Math.max(-6, target.boosts.spa - 1);
    }
    if (target.hasAbility('Combative', 'Defiant', 'Fight and Flight', 'Royal Guard')) {
      target.boosts.atk = Math.min(6, target.boosts.atk + 2);
    }
  }
}

export function checkDownload(source: Pokemon, target: Pokemon, wonderRoomActive?: boolean) {
  if (source.hasAbility('Download', 'Malware')) {
    let def = target.stats.def;
    let spd = target.stats.spd;
    // We swap the defense stats again here since Download ignores Wonder Room
    if (wonderRoomActive) [def, spd] = [spd, def];
    if (spd <= def) {
      source.boosts.spa = Math.min(6, source.boosts.spa + 1);
    } else {
      source.boosts.atk = Math.min(6, source.boosts.atk + 1);
    }
  }
}

export function checkIntrepidSword(source: Pokemon, gen: Generation) {
  if (source.hasAbility('Intrepid Sword') && (gen.num === 8 || source.abilityOn)) {
    source.boosts.atk = Math.min(6, source.boosts.atk + 1);
  }
}

export function checkDauntlessShield(source: Pokemon, gen: Generation) {
  if (source.hasAbility('Dauntless Shield') && (gen.num === 8 || source.abilityOn)) {
    source.boosts.def = Math.min(6, source.boosts.def + 1);
  }
}

export function checkWindRider(source: Pokemon, attackingSide: Side) {
  if (source.hasAbility('Sirocco', 'Wind Rider') && attackingSide.isTailwind) {
    source.boosts.atk = Math.min(6, source.boosts.atk + 1);
  }
}

export function checkWindEnergy(source: Pokemon, attackingSide: Side) {
  if (source.hasAbility('Wind Energy') && attackingSide.isTailwind) {
    source.boosts.spa = Math.min(6, source.boosts.spa + 1);
  }
}

export function checkTempestEnergy(source: Pokemon, attackingSide: Side, isSandy: boolean) {
  if (source.hasAbility('Tempest Energy', 'Wind Energy') && (attackingSide.isTailwind || isSandy)) {
    source.boosts.spa = Math.min(6, source.boosts.spa + 1);
  }
}

export function checkTempestForce(source: Pokemon, attackingSide: Side, isSandy: boolean) {
  if (source.hasAbility('Tempest Force') && (attackingSide.isTailwind || isSandy)) {
    source.boosts.atk = Math.min(6, source.boosts.atk + 1);
  }
}

export function checkAggravation(source: Pokemon) {
  if (source.hasAbility('Aggravation') && source.curHP() <= source.maxHP() / 2) {
    source.boosts.atk = Math.min(6, source.boosts.atk + 1);
  }
}

export function checkEmbody(source: Pokemon, gen: Generation) {
  if (gen.num < 9 || gen.num === 10) return;
  switch (source.ability) {
  case 'Embody Aspect (Cornerstone)':
    source.boosts.def = Math.min(6, source.boosts.def + 1);
    break;
  case 'Embody Aspect (Hearthflame)':
    source.boosts.atk = Math.min(6, source.boosts.atk + 1);
    break;
  case 'Embody Aspect (Teal)':
    source.boosts.spe = Math.min(6, source.boosts.spe + 1);
    break;
  case 'Embody Aspect (Wellspring)':
    source.boosts.spd = Math.min(6, source.boosts.spd + 1);
    break;
  }
}

export function checkInfiltrator(pokemon: Pokemon, affectedSide: Side) {
  if (pokemon.hasAbility('Deep Toxin', 'Infiltrator', 'Sly Slime')) {
    affectedSide.isReflect = false;
    affectedSide.isLightScreen = false;
    affectedSide.isAuroraVeil = false;
  }
}

export function checkSeedBoost(pokemon: Pokemon, field: Field) {
  if (!pokemon.item) return;
  if (field.terrain && pokemon.item.includes('Seed')) {
    const terrainSeed = pokemon.item.substring(0, pokemon.item.indexOf(' ')) as Terrain;
    if (field.hasTerrain(terrainSeed)) {
      if (terrainSeed === 'Grassy' || terrainSeed === 'Electric') {
        pokemon.boosts.def = pokemon.hasAbility('Contrary', 'Unfiltered')
          ? Math.max(-6, pokemon.boosts.def - 1)
          : Math.min(6, pokemon.boosts.def + 1);
      } else {
        pokemon.boosts.spd = pokemon.hasAbility('Contrary', 'Unfiltered')
          ? Math.max(-6, pokemon.boosts.spd - 1)
          : Math.min(6, pokemon.boosts.spd + 1);
      }
      pokemon.item = '' as ItemName;
    }
  }
}

// NOTE: We only need to handle guaranteed, damage-relevant boosts here for multi-hit accuracy
export function checkMultihitBoost(
  gen: Generation,
  attacker: Pokemon,
  defender: Pokemon,
  move: Move,
  field: Field,
  desc: RawDesc,
  attackerUsedItem = false,
  defenderUsedItem = false
) {
  // NOTE: attacker.ability must be Parental Bond for these moves to be multi-hit
  if (move.named('Gyro Ball', 'Electro Ball') && defender.hasAbility('Gooey', 'Tangling Hair')) {
    // Gyro Ball (etc) makes contact into Gooey (etc) whenever its inflicting multiple hits because
    // this can only happen if the attacker ability is Parental Bond (and thus can't be Long Reach)
    if (attacker.hasItem('White Herb') && !attackerUsedItem) {
      desc.attackerItem = attacker.item;
      attackerUsedItem = true;
    } else {
      attacker.boosts.spe = Math.max(attacker.boosts.spe - 1, -6);
      attacker.stats.spe = getFinalSpeed(gen, attacker, field, field.attackerSide);
      desc.defenderAbility = defender.ability;
    }
    // BUG: Technically Sitrus/Figy Berry + Unburden can also affect the defender's speed, but
    // this goes far beyond what we care to implement (especially once Gluttony is considered) now
  } else if (move.named('Power-Up Punch')) {
    attacker.boosts.atk = Math.min(attacker.boosts.atk + 1, 6);
    attacker.stats.atk = getModifiedStat(attacker.rawStats.atk, attacker.boosts.atk, gen,
      field.hasWeather('Meteor'));
  }

  const atkSimple = attacker.hasAbility('Simple') ? 2 : 1;
  const defSimple = defender.hasAbility('Simple') ? 2 : 1;

  if ((!defenderUsedItem) &&
    (defender.hasItem('Luminous Moss') && move.hasType('Water')) ||
    (defender.hasItem('Maranga Berry') && move.category === 'Special') ||
    (defender.hasItem('Kee Berry') && move.category === 'Physical')) {
    const defStat = defender.hasItem('Kee Berry') ? 'def' : 'spd';
    if (attacker.hasAbility('Unaware', 'Socially Unaware')) {
      desc.attackerAbility = attacker.ability;
    } else {
      if (defender.hasAbility('Contrary', 'Unfiltered')) {
        desc.defenderAbility = defender.ability;
        if (defender.hasItem('White Herb') && !defenderUsedItem) {
          desc.defenderItem = defender.item;
          defenderUsedItem = true;
        } else {
          defender.boosts[defStat] = Math.max(-6, defender.boosts[defStat] - defSimple);
        }
      } else {
        defender.boosts[defStat] = Math.min(6, defender.boosts[defStat] + defSimple);
      }
      if (defSimple === 2) desc.defenderAbility = defender.ability;
      defender.stats[defStat] = getModifiedStat(defender.rawStats[defStat],
        defender.boosts[defStat],
        gen, field.hasWeather('Meteor'));
      desc.defenderItem = defender.item;
      defenderUsedItem = true;
    }
  }

  if (defender.hasAbility('Seed Sower')) {
    field.terrain = 'Grassy';
  }
  if (defender.hasAbility('Sand Spit')) {
    field.weather = 'Sand';
  }

  if (defender.hasAbility('Healthy Lunch', 'Stamina')) {
    if (attacker.hasAbility('Unaware', 'Socially Unaware')) {
      desc.attackerAbility = attacker.ability;
    } else {
      defender.boosts.def = Math.min(defender.boosts.def + 1, 6);
      defender.stats.def = getModifiedStat(defender.rawStats.def, defender.boosts.def, gen,
        field.hasWeather('Meteor'));
      desc.defenderAbility = defender.ability;
    }
  } else if (defender.hasAbility('Water Compaction') && move.hasType('Water')) {
    if (attacker.hasAbility('Unaware', 'Socially Unaware')) {
      desc.attackerAbility = attacker.ability;
    } else {
      defender.boosts.def = Math.min(defender.boosts.def + 2, 6);
      defender.stats.def = getModifiedStat(defender.rawStats.def, defender.boosts.def, gen,
        field.hasWeather('Meteor'));
      desc.defenderAbility = defender.ability;
    }
  } else if (defender.hasAbility('Weak Armor')) {
    if (attacker.hasAbility('Unaware', 'Socially Unaware')) {
      desc.attackerAbility = attacker.ability;
    } else {
      if (defender.hasItem('White Herb') && !defenderUsedItem && defender.boosts.def === 0) {
        desc.defenderItem = defender.item;
        defenderUsedItem = true;
      } else {
        defender.boosts.def = Math.max(defender.boosts.def - 1, -6);
        defender.stats.def = getModifiedStat(defender.rawStats.def, defender.boosts.def, gen,
          field.hasWeather('Meteor'));
      }
      desc.defenderAbility = defender.ability;
    }
    defender.boosts.spe = Math.min(defender.boosts.spe + 2, 6);
    defender.stats.spe = getFinalSpeed(gen, defender, field, field.defenderSide);
  }

  if (move.dropsStats) {
    if (attacker.hasAbility('Unaware', 'Socially Unaware')) {
      desc.attackerAbility = attacker.ability;
    } else {
      // No move with dropsStats has fancy logic regarding category here
      const stat = move.category === 'Special' ? 'spa' : 'atk';

      let boosts = attacker.boosts[stat];
      if (attacker.hasAbility('Contrary', 'Unfiltered')) {
        boosts = Math.min(6, boosts + move.dropsStats);
        desc.attackerAbility = attacker.ability;
      } else {
        boosts = Math.max(-6, boosts - move.dropsStats * atkSimple);
      }
      if (atkSimple === 2) desc.attackerAbility = attacker.ability;

      if (attacker.hasItem('White Herb') && attacker.boosts[stat] < 0 && !attackerUsedItem) {
        boosts += move.dropsStats * atkSimple;
        desc.attackerItem = attacker.item;
        attackerUsedItem = true;
      }

      attacker.boosts[stat] = boosts;
      attacker.stats[stat] = getModifiedStat(attacker.rawStats[stat], defender.boosts[stat], gen,
        field.hasWeather('Meteor'));
    }
  }

  // Do ability swap after all other effects
  if (defender.hasAbility('Mummy', 'Wandering Spirit', 'Lingering Aroma') && move.flags.contact) {
    const oldAttackerAbility = attacker.ability;
    attacker.ability = defender.ability;
    // If attacker ability is notable, then ability swap is notable.
    if (desc.attackerAbility) {
      desc.defenderAbility = defender.ability;
    }
    if (defender.hasAbility('Wandering Spirit')) {
      defender.ability = oldAttackerAbility;
    }
  }

  return [attackerUsedItem, defenderUsedItem];
}

export function chainMods(mods: number[], lowerBound: number, upperBound: number) {
  let M = 4096;
  for (const mod of mods) {
    if (mod !== 4096) {
      M = (M * mod + 2048) >> 12;
    }
  }
  return Math.max(Math.min(M, upperBound), lowerBound);
}

export function getBaseDamage(level: number, basePower: number, attack: number, defense: number) {
  return Math.floor(
    OF32(
      Math.floor(
        OF32(OF32(Math.floor((2 * level) / 5 + 2) * basePower) * attack) / defense
      ) / 50 + 2
    )
  );
}

/**
 * Get which stat will be boosted by Quark Drive or Protosynthesis
 * In the case that `pokemon.boostedStat` is set, it will always return that stat
 * In the case that two stats have equal value, stat choices will be prioritized
 * in the following order:
 * Attack, Defense, Special Attack, Special Defense, and Speed
 *
 * @param modifiedStats
 * @returns
 */
export function getQPBoostedStat(
  pokemon: Pokemon,
  gen?: Generation
): StatID {
  if (pokemon.boostedStat && pokemon.boostedStat !== 'auto') {
    return pokemon.boostedStat; // override.
  }
  let bestStat: StatID = 'atk';
  for (const stat of ['def', 'spa', 'spd', 'spe'] as StatID[]) {
    if (
      // proto/quark ignore boosts when considering their boost
      getModifiedStat(pokemon.rawStats[stat], pokemon.boosts[stat], gen) >
      getModifiedStat(pokemon.rawStats[bestStat], pokemon.boosts[bestStat], gen)
    ) {
      bestStat = stat;
    }
  }
  return bestStat;
}

export function isQPActive(
  pokemon: Pokemon,
  field: Field
) {
  if (!pokemon.boostedStat) {
    return false;
  }

  const weather = field.weather || '';
  const terrain = field.terrain;

  return (
    ((pokemon.hasAbility('Protosynthesis') || pokemon.hasAbility('Protopyre')) &&
      (weather.includes('Sun') || pokemon.hasItem('Booster Energy'))) ||
    (pokemon.hasAbility('Quark Drive') &&
      (terrain === 'Electric' || pokemon.hasItem('Booster Energy'))) ||
    (pokemon.boostedStat !== 'auto')
  );
}

export function getFinalDamage(
  baseAmount: number,
  i: number,
  effectiveness: number,
  isBurned: boolean,
  stabMod: number,
  finalMod: number,
  protect?: boolean
) {
  let damageAmount = Math.floor(OF32(baseAmount * (85 + i)) / 100);
  // If the stabMod would not accomplish anything we avoid applying it because it could cause
  // us to calculate damage overflow incorrectly (DaWoblefet)
  if (stabMod !== 4096) damageAmount = OF32(damageAmount * stabMod) / 4096;
  damageAmount = Math.floor(OF32(pokeRound(damageAmount) * effectiveness));

  if (isBurned) damageAmount = Math.floor(damageAmount / 2);
  if (protect) damageAmount = pokeRound(OF32(damageAmount * 1024) / 4096);
  return OF16(pokeRound(Math.max(1, OF32(damageAmount * finalMod) / 4096)));
}

/**
 * Determines which move category Shell Side Arm should behave as.
 *
 * A simplified formula can be used here compared to what the research
 * suggests as we do not want to implement the random tiebreak element of
 * move - instead we simply default to 'Special' and allow the user to override
 * this by manually adjusting the move's category.
 *
 * See also:
 * {@link https://github.com/smogon/pokemon-showdown/commit/65d2bb5d}
 *
 * @param source Attacking pokemon (after stat modifications)
 * @param target Target pokemon (after stat modifications)
 * @returns 'Physical' | 'Special'
 */
export function getShellSideArmCategory(
  source: Pokemon,
  target: Pokemon,
  wonderRoomActive?: boolean
): MoveCategory {
  let physicalDamage = source.stats.atk / target.stats.def;
  let specialDamage = source.stats.spa / target.stats.spd;
  if (wonderRoomActive) {
    physicalDamage = source.stats.atk / target.stats.spd;
    specialDamage = source.stats.spa / target.stats.def;
  }
  return physicalDamage > specialDamage ? 'Physical' : 'Special';
}

export function getWeight(pokemon: Pokemon, desc: RawDesc, role: 'defender' | 'attacker') {
  let weightHG = pokemon.weightkg * 10;
  const abilityFactor = pokemon.hasAbility('Heavy Drive', 'Heavy Metal') ? 2
    : pokemon.hasAbility('Automaton of Ruin', 'Light Metal') ? 0.5
    : 1;
  if (abilityFactor !== 1) {
    weightHG = Math.max(Math.trunc(weightHG * abilityFactor), 1);
    desc[`${role}Ability`] = pokemon.ability;
  }

  if (pokemon.hasItem('Float Stone')) {
    weightHG = Math.max(Math.trunc(weightHG * 0.5), 1);
    desc[`${role}Item`] = pokemon.item;
  }

  // convert back to kg
  return weightHG / 10;
}

export function getStabMod(pokemon: Pokemon, move: Move, desc: RawDesc) {
  let stabMod = 4096;
  if (pokemon.hasAbility('Conversion-Z')) {
    return stabMod;
  }
  if (pokemon.hasOriginalType(move.type) ||
    (move.named('Dragon Fang') && !pokemon.hasOriginalType('Dragon'))) {
    stabMod += 2048;
  } else if (pokemon.hasAbility('Iron Lady')) {
    stabMod += 2048;
  } else if (pokemon.hasAbility('Protean', 'Libero', 'Escaton') && !pokemon.teraType) {
    if (pokemon.gen.num === 23) {
      stabMod += 1229;
    } else {
      stabMod += 2048;
    }
    desc.attackerAbility = pokemon.ability;
  } else if (pokemon.hasAbility('Insect Armor') && move.type === 'Bug') {
    stabMod += 2048;
    desc.attackerAbility = pokemon.ability;
  } else if (pokemon.hasAbility('Mad Dragon') && move.type === 'Dragon') {
    stabMod += 2048;
    desc.attackerAbility = pokemon.ability;
  } else if (pokemon.hasAbility('Frozen Calamity') && move.type === 'Ice') {
    stabMod += 2048;
    desc.attackerAbility = pokemon.ability;
  }
  const teraType = pokemon.teraType;
  if (teraType === move.type && teraType !== 'Stellar') {
    stabMod += pokemon.gen.num === 27 && !(pokemon.hasAbility('Adaptability') &&
      pokemon.hasType(move.type)) ? 1024 : 2048;
    desc.attackerTera = teraType;
  }
  if (pokemon.hasAbility('Adaptability', 'Night Vision') && pokemon.hasType(move.type)) {
    stabMod += teraType && pokemon.hasOriginalType(teraType) ? 1024 : 2048;
    desc.attackerAbility = pokemon.ability;
  }
  if (stabMod === 4096 && pokemon.hasAbility('Generalist')) {
    stabMod = 4915;
    desc.attackerAbility = pokemon.ability;
  } else if (pokemon.hasStatus('dgb') && !pokemon.hasOriginalType('Fairy')) {
    stabMod = 4096;
  }
  return stabMod;
}

export function getStellarStabMod(pokemon: Pokemon, move: Move, stabMod = 1, turns = 0) {
  const isStellarBoosted =
    pokemon.teraType === 'Stellar' &&
    ((move.isStellarFirstUse && turns === 0) || pokemon.named('Terapagos-Stellar'));
  if (isStellarBoosted) {
    if (pokemon.hasOriginalType(move.type)) {
      stabMod += 2048;
    } else {
      stabMod = 4915;
    }
  }
  return stabMod;
}

export function countBoosts(gen: Generation, boosts: StatsTable) {
  let sum = 0;

  const STATS: StatID[] = gen.num === 1 || gen.num === 10
    ? ['atk', 'def', 'spa', 'spe']
    : ['atk', 'def', 'spa', 'spd', 'spe'];

  for (const stat of STATS) {
    // Only positive boosts are counted
    const boost = boosts[stat];
    if (boost && boost > 0) sum += boost;
  }
  return sum;
}

export function getStatDescriptionText(
  gen: Generation,
  pokemon: Pokemon,
  stat: StatID,
  powerTrickActive?: boolean,
  wonderRoomActive?: boolean,
): string {
  const initialStat: StatID = stat;
  if (wonderRoomActive) {
    if (stat === 'def') { stat = 'spd'; } else if (stat === 'spd') { stat = 'def'; }
  }
  if (powerTrickActive) {
    if (stat === 'atk') { stat = 'def'; } else if (stat === 'def') { stat = 'atk'; }
  }
  //  decoding what checkRawStatChanges does
  const nature = gen.natures.get(toID(pokemon.nature))!;
  let desc = pokemon.evs[stat] +
    (stat === 'hp' || nature.plus === nature.minus ? ''
    : nature.plus === stat ? '+'
    : nature.minus === stat ? '-'
    : '') + ' ' +
     Stats.displayStat(initialStat);
  if (stat !== initialStat) {
    desc = desc + ' (' + Stats.displayStat(stat) + ')';
  }
  const iv = pokemon.ivs[stat];
  if (iv !== 31) desc += ` ${iv} IVs`;
  return desc;
}

export function handleFixedDamageMoves(attacker: Pokemon, move: Move, defender?: Pokemon) {
  if (move.named('Seismic Toss', 'Night Shade', 'Rage Ray')) {
    return attacker.level;
  } else if (move.named('Dragon Rage')) {
    return 40;
  } else if (move.named('Sonic Boom')) {
    return 20;
  } else if (move.named('Guillotine')) {
    return defender?.maxHP();
  } else if (move.named('Goomba Stomp') && defender?.named('Goomba')) {
    if (defender.isBig) {
      return Math.floor(defender.maxHP() / 3);
    } else {
      return defender.maxHP();
    }
  } else if (move.named('Piss on Grave') && defender?.named('Margaret Thatcher')) {
    return defender.maxHP();
  } else if (move.named('Everstorm Halberd')) {
    if (defender?.flags?.fakemon) {
      return 200;
    } else {
      return 150;
    }
  }
  return 0;
}

// Game Freak rounds DOWN on .5
export function pokeRound(num: number) {
  return num % 1 > 0.5 ? Math.ceil(num) : Math.floor(num);
}

// 16-bit Overflow
export function OF16(n: number) {
  return n > 65535 ? n % 65536 : n;
}

// 32-bit Overflow
export function OF32(n: number) {
  return n > 4294967295 ? n % 4294967296 : n;
}
