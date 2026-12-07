// Floodlight Five — tuning constants. One place for every number the match
// runs on: canvas size, pitch geometry, teams, palette and physics.

export const VIEW = { width: 1120, height: 780 };

// The HUD strip sits at the top; crowd strips hug the pitch above and below.
export const LAYOUT = {
  hudHeight: 64,
  crowdTop: 64,
  crowdHeight: 28,
  pitch: { x: 44, y: 92, width: 1032, height: 656 },
  crowdBottom: 748,
};

export const MATCH_SECONDS = 180;
export const GOAL_FREEZE_SECONDS = 2.4;

export const PALETTE = {
  night: '#101A2E',
  nightSoft: '#1B2A45',
  pitch: '#0E7A45',
  pitchDark: '#0B6B3C',
  line: '#FAF9F6',
  gold: '#F5C542',
  sky: '#7FD4FF',
  ball: '#FFFFFF',
  ink: '#101A2E',
  muted: '#8FA3BF',
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Lantern Rovers',
    short: 'LAN',
    colour: PALETTE.gold,
    textOnKit: PALETTE.ink,
    attacksRight: true,
  },
  away: {
    key: 'away',
    name: 'Harbour Athletic',
    short: 'HAR',
    colour: PALETTE.sky,
    textOnKit: PALETTE.ink,
    attacksRight: false,
  },
};

// Squad numbers and roles. 5 a side: one keeper, two defenders, two forwards.
export const SQUAD = [
  { number: 1, role: 'keeper', home: { x: 0.06, y: 0.5 }, away: { x: 0.94, y: 0.5 } },
  { number: 4, role: 'defender', home: { x: 0.22, y: 0.28 }, away: { x: 0.78, y: 0.28 } },
  { number: 5, role: 'defender', home: { x: 0.22, y: 0.72 }, away: { x: 0.78, y: 0.72 } },
  { number: 8, role: 'forward', home: { x: 0.38, y: 0.32 }, away: { x: 0.62, y: 0.32 } },
  { number: 9, role: 'forward', home: { x: 0.38, y: 0.68 }, away: { x: 0.62, y: 0.68 } },
];

export const PHYSICS = {
  playerRadius: 15,
  ballRadius: 9,
  playerAccel: 1500,
  playerMaxSpeed: 238,
  sprintMultiplier: 1.34,
  playerDamping: 4.2,
  ballDamping: 0.55,
  ballRestitution: 0.55,
  shootPower: 780,
  passPower: 520,
  dribbleStick: 0.86,
  keeperReach: 46,
  goalMouth: 180,
  netDepth: 36,
  staminaMax: 100,
  staminaDrain: 34,
  staminaRegen: 22,
};

export const SHOT_NAMES = ['start', 'play', 'goal', 'end'];
