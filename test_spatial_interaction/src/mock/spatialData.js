// Mock Data for Spatial Interaction Cyberpunk HUD Prototype

export const INITIAL_SCENARIO = {
  id: 'perimeter-breach-7',
  title: 'SCENARIO: PERIMETER BREACH - SECTOR 7',
  sector: 'SECTOR 7 // GRID ALPHA',
  ap: 4,
  maxAp: 4,
  turnPhase: 'PHASE 01 // OPERATIONAL',
  status: 'ONLINE // GRID ACT'
};

export const INITIAL_LOGS = [
  {
    id: 'log-1',
    timestamp: '14:20:01',
    level: 'INFO',
    message: 'System initialization complete. Grid mesh established at Sector 7.'
  },
  {
    id: 'log-2',
    timestamp: '14:20:03',
    level: 'INFO',
    message: 'Hacker Core Alpha connected on cell C4. AP capacity set to 4/4.'
  },
  {
    id: 'log-3',
    timestamp: '14:20:07',
    level: 'WARN',
    message: 'Hostile signal detected: Firewall Boss active on cell G7.'
  },
  {
    id: 'log-4',
    timestamp: '14:20:12',
    level: 'ALERT',
    message: 'Security Sentinel Drone scanning sector grid perimeter.'
  },
  {
    id: 'log-5',
    timestamp: '14:20:15',
    level: 'SUCCESS',
    message: 'Data Terminal Delta unlocked on cell E2. Payload encrypted.'
  }
];

export const MOCK_NODES = [
  {
    id: 'node-player-1',
    name: 'Hacker Core Alpha',
    type: 'player',
    subType: 'Command Unit',
    gridPos: { x: 2, y: 3 }, // C4
    gridRef: 'C4',
    stats: { hp: 100, maxHp: 100, ap: 4, maxAp: 4, attack: 25, defense: 15, range: 3 },
    status: 'idle',
    color: '#00f0ff',
    icon: 'Shield',
    description: 'Primary hacker unit responsible for counter-operation execution.'
  },
  {
    id: 'node-enemy-1',
    name: 'Firewall Boss',
    type: 'enemy',
    subType: 'Defense Node',
    gridPos: { x: 6, y: 6 }, // G7
    gridRef: 'G7',
    stats: { hp: 200, maxHp: 200, ap: 2, maxAp: 2, attack: 40, defense: 30, range: 4 },
    status: 'alerted',
    color: '#ff0055',
    icon: 'Zap',
    description: 'Heavy threat node defending central server gateway.'
  },
  {
    id: 'node-enemy-2',
    name: 'Sentinel Drone',
    type: 'enemy',
    subType: 'Patrol Unit',
    gridPos: { x: 8, y: 2 }, // I3
    gridRef: 'I3',
    stats: { hp: 80, maxHp: 80, ap: 3, maxAp: 3, attack: 20, defense: 10, range: 2 },
    status: 'idle',
    color: '#ff0055',
    icon: 'Eye',
    description: 'Autonomous security drone patrolling grid perimeter.'
  },
  {
    id: 'node-npc-1',
    name: 'Data Terminal Delta',
    type: 'npc',
    subType: 'Intel Vault',
    gridPos: { x: 4, y: 1 }, // E2
    gridRef: 'E2',
    stats: { hp: 50, maxHp: 50, ap: 0, maxAp: 0, attack: 0, defense: 5, range: 0 },
    status: 'idle',
    color: '#39ff14',
    icon: 'Database',
    description: 'Encrypted telemetry server containing sector access codes.'
  }
];

export const MOCK_PATHS = [
  {
    id: 'path-1',
    fromNodeId: 'node-player-1',
    toNodeId: 'node-npc-1',
    type: 'nav_route',
    status: 'active',
    color: '#00f0ff'
  },
  {
    id: 'path-2',
    fromNodeId: 'node-enemy-1',
    toNodeId: 'node-player-1',
    type: 'attack_vector',
    status: 'active',
    color: '#ff0055'
  }
];
