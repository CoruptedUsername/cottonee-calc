import type * as I from './data/interface';

export namespace State {
  export interface Pokemon {
    name: I.SpeciesName;
    level?: number;
    ability?: I.AbilityName;
    abilityOn?: boolean;
    isDynamaxed?: boolean | 'gmax';
    dynamaxLevel?: number;
    isBig?: boolean;
    alliesFainted?: number;
    foesFainted?: number;
    boostedStat?: I.StatIDExceptHP | 'auto';
    reactiveCore?: string;
    item?: I.ItemName;
    gender?: I.GenderName;
    nature?: I.NatureName;
    ivs?: Partial<I.StatsTable>;
    evs?: Partial<I.StatsTable>;
    boosts?: Partial<I.StatsTable>;
    originalCurHP?: number;
    status?: I.StatusName | '';
    teraType?: I.TypeName;
    toxicCounter?: number;
    moves?: I.MoveName[];
    overrides?: Partial<I.Specie>;
    flags?: I.SpeciesFlags;
  }

  export interface Move {
    name: I.MoveName;
    useZ?: boolean;
    useMax?: boolean | 'gmax';
    isCrit?: boolean;
    isStellarFirstUse?: boolean;
    hits?: number;
    timesUsed?: number;
    timesUsedWithMetronome?: number;
    ppLeft?: number;
    alliesFainted?: number;
    numTrumps?: number;
    timesForged?: number;
    overrides?: Partial<I.Move>;
  }

  export interface Field {
    gameType: I.GameType;
    weather?: I.Weather;
    terrain?: I.Terrain;
    isMagicRoom?: boolean;
    isTrickRoom?: boolean;
    isWonderRoom?: boolean;
    isGravity?: boolean;
    isRuststorm?: boolean;
    isAuraBreak?: boolean;
    isFairyAura?: boolean;
    isDarkAura?: boolean;
    isBeadsOfRuin?: boolean;
    isSwordOfRuin?: boolean;
    isTabletsOfRuin?: boolean;
    isVesselOfRuin?: boolean;
    isAutomatonOfRuin?: boolean;
    isDogOfRuin?: boolean;
    isLoveOfRuin?: boolean;
    isPoultryOfRuin?: boolean;
    attackerSide: Side;
    defenderSide: Side;
  }

  export interface Side {
    spikes?: number;
    steelsurge?: boolean;
    vinelash?: boolean;
    wildfire?: boolean;
    cannonade?: boolean;
    volcalith?: boolean;
    isSR?: boolean;
    is24kLabubu?: boolean;
    isReflect?: boolean;
    isLightScreen?: boolean;
    isProtected?: boolean;
    isSeeded?: boolean;
    isSaltCured?: boolean;
    isForesight?: boolean;
    isTailwind?: boolean;
    isHelpingHand?: boolean;
    isFlowerGift?: boolean;
    isPowerTrick?: boolean;
    isFriendGuard?: boolean;
    isAuroraVeil?: boolean;
    isBattery?: boolean;
    isPowerSpot?: boolean;
    isSteelySpirit?: boolean;
    isSwitching?: 'out' | 'in';
    isCharged?: boolean;
    isDragonCharged?: boolean;
    isBlastblighted?: boolean;
    isBubbleblighted?: boolean;
    isDefenseDown?: boolean;
    isStenched?: boolean;
    isBlottedOut?: boolean;
    isSigma?: boolean;
    fishingTokens?: number;
  }
}
