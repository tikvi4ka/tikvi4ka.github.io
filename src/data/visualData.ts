export interface NordtraktRoom {
  id: string;
  floor: 'L0' | 'L1' | 'L2';
  name: string;
  capacity: number;
  baseStatus: 'OCCUPIED' | 'FREE' | 'BELONGINGS' | 'RECLAIMED';
  peopleCount: number;
  noiseDb: number;
  confidence: number;
}

export const NORDTRAKT_ROOMS: NordtraktRoom[] = [
  { id: 'N.0.07', floor: 'L0', name: 'Seminar Room', capacity: 18, baseStatus: 'OCCUPIED', peopleCount: 9, noiseDb: 44, confidence: 0.93 },
  { id: 'N.0.14a', floor: 'L0', name: 'Meeting Room', capacity: 8, baseStatus: 'FREE', peopleCount: 0, noiseDb: 29, confidence: 0.96 },
  { id: 'N.0.42', floor: 'L0', name: 'Seminar Room', capacity: 24, baseStatus: 'OCCUPIED', peopleCount: 14, noiseDb: 48, confidence: 0.95 },
  { id: 'N.0.45', floor: 'L0', name: 'Seminar Room', capacity: 36, baseStatus: 'BELONGINGS', peopleCount: 0, noiseDb: 31, confidence: 0.91 },
  { id: 'N.0.54', floor: 'L0', name: 'Self Access Center', capacity: 10, baseStatus: 'OCCUPIED', peopleCount: 6, noiseDb: 35, confidence: 0.94 },
  { id: 'N.0.56', floor: 'L0', name: 'Seminar Room', capacity: 20, baseStatus: 'RECLAIMED', peopleCount: 0, noiseDb: 28, confidence: 0.97 },
  { id: 'N.1.02a', floor: 'L1', name: 'Project Room', capacity: 6, baseStatus: 'OCCUPIED', peopleCount: 4, noiseDb: 42, confidence: 0.92 },
  { id: 'N.1.04', floor: 'L1', name: 'Seminar Room', capacity: 24, baseStatus: 'FREE', peopleCount: 0, noiseDb: 27, confidence: 0.98 },
  { id: 'N.1.12', floor: 'L1', name: 'Seminar Room', capacity: 24, baseStatus: 'OCCUPIED', peopleCount: 11, noiseDb: 45, confidence: 0.94 },
  { id: 'N.1.43', floor: 'L1', name: 'Seminar Room', capacity: 48, baseStatus: 'OCCUPIED', peopleCount: 22, noiseDb: 51, confidence: 0.96 },
  { id: 'N.1.44', floor: 'L1', name: 'Seminar Room', capacity: 48, baseStatus: 'FREE', peopleCount: 0, noiseDb: 30, confidence: 0.95 },
  { id: 'N.1.71', floor: 'L1', name: 'Seminar Room', capacity: 16, baseStatus: 'BELONGINGS', peopleCount: 0, noiseDb: 32, confidence: 0.89 },
  { id: 'N.2.00', floor: 'L2', name: 'Meeting Room', capacity: 8, baseStatus: 'RECLAIMED', peopleCount: 0, noiseDb: 28, confidence: 0.97 },
  { id: 'N.2.01', floor: 'L2', name: 'Seminar Room', capacity: 20, baseStatus: 'OCCUPIED', peopleCount: 8, noiseDb: 43, confidence: 0.93 },
  { id: 'N.2.08', floor: 'L2', name: 'Research Lab', capacity: 8, baseStatus: 'OCCUPIED', peopleCount: 3, noiseDb: 39, confidence: 0.95 },
  { id: 'N.2.22a', floor: 'L2', name: 'Meeting Room', capacity: 8, baseStatus: 'FREE', peopleCount: 0, noiseDb: 29, confidence: 0.96 },
  { id: 'N.2.35', floor: 'L2', name: 'Seminar Room', capacity: 48, baseStatus: 'OCCUPIED', peopleCount: 19, noiseDb: 49, confidence: 0.94 },
  { id: 'N.2.57', floor: 'L2', name: 'Seminar Room', capacity: 20, baseStatus: 'FREE', peopleCount: 0, noiseDb: 30, confidence: 0.95 },
];

export const EDGE_BOARD_EVENTS: string[] = [
  'POST /api/occupancy {"roomId":"N.1.43","occupied":true,"peopleCount":22,"noiseDb":51,"confidence":0.96,"source":"board"}',
  'POST /api/occupancy {"roomId":"N.0.45","occupied":false,"belongingsVisible":true,"peopleCount":0,"confidence":0.91,"source":"board"}',
  'POST /api/occupancy {"roomId":"N.0.56","occupied":false,"peopleCount":0,"noiseDb":28,"confidence":0.97,"source":"board"} -> GHOST RECLAIMED',
  'POST /api/occupancy {"roomId":"N.2.08","occupied":true,"peopleCount":3,"noiseDb":39,"confidence":0.95,"source":"board"}',
  'POST /api/room-action {"roomId":"N.1.02a","action":"checkin","via":"gesture"} -> 200 OK',
  'POST /api/occupancy {"roomId":"N.0.42","occupied":true,"peopleCount":14,"noiseDb":48,"confidence":0.95,"source":"board"}',
];

export interface EmbeddingNode {
  id: string;
  nx: number;
  ny: number;
  cluster: number;
}

export interface QueryAnchor {
  nx: number;
  ny: number;
  collection: string;
  queryLabel: string;
  dim: number;
}

export interface V3CQuerySpec {
  text: string;
  collection: string;
  dim: number;
}

export const V3C_QUERY_POOL: V3CQuerySpec[] = [
  { text: 'harbor dusk', collection: 'v3c_keyframes · SigLIP-SO400M (1152d)', dim: 1152 },
  { text: 'lab robotics', collection: 'v3c_keyframes · SigLIP-SO400M (1152d)', dim: 1152 },
  { text: 'alpine ridge', collection: 'v3c_text · MiniLM-L6-v2 (384d)', dim: 384 },
  { text: 'city rain', collection: 'v3c_keyframes · SigLIP-SO400M (1152d)', dim: 1152 },
  { text: 'street tram', collection: 'v3c_text · MiniLM-L6-v2 (384d)', dim: 384 },
  { text: 'night traffic', collection: 'v3c_keyframes · SigLIP-SO400M (1152d)', dim: 1152 },
  { text: 'coastal cliff', collection: 'v3c_keyframes · SigLIP-SO400M (1152d)', dim: 1152 },
  { text: 'drone flight', collection: 'v3c_text · MiniLM-L6-v2 (384d)', dim: 384 },
  { text: 'metro platform', collection: 'v3c_text · MiniLM-L6-v2 (384d)', dim: 384 },
  { text: 'forest trail', collection: 'v3c_keyframes · SigLIP-SO400M (1152d)', dim: 1152 },
  { text: 'concert stage', collection: 'v3c_keyframes · SigLIP-SO400M (1152d)', dim: 1152 },
  { text: 'library desk', collection: 'v3c_text · MiniLM-L6-v2 (384d)', dim: 384 },
];

export const V3C_QUERY_ANCHORS: QueryAnchor[] = [
  { nx: 0.14, ny: 0.34, collection: 'v3c_keyframes · SigLIP-SO400M (1152d)', queryLabel: 'q_01: harbor dusk', dim: 1152 },
  { nx: 0.58, ny: 0.11, collection: 'v3c_keyframes · SigLIP-SO400M (1152d)', queryLabel: 'q_02: lab robotics', dim: 1152 },
  { nx: 0.87, ny: 0.45, collection: 'v3c_text · MiniLM-L6-v2 (384d)', queryLabel: 'q_03: alpine ridge', dim: 384 },
  { nx: 0.76, ny: 0.85, collection: 'v3c_keyframes · SigLIP-SO400M (1152d)', queryLabel: 'q_04: city rain', dim: 1152 },
  { nx: 0.21, ny: 0.80, collection: 'v3c_text · MiniLM-L6-v2 (384d)', queryLabel: 'q_05: street tram', dim: 384 },
];

export const V3C_EMBEDDING_NODES: EmbeddingNode[] = [
  { id: '00001_s04', nx: 0.06, ny: 0.23, cluster: 0 },
  { id: '00002_s11', nx: 0.13, ny: 0.19, cluster: 0 },
  { id: '00005_s08', nx: 0.22, ny: 0.26, cluster: 0 },
  { id: '00007_s03', nx: 0.09, ny: 0.37, cluster: 0 },
  { id: '00010_s14', nx: 0.20, ny: 0.43, cluster: 0 },
  { id: '00012_s02', nx: 0.12, ny: 0.49, cluster: 0 },
  { id: '00014_s02', nx: 0.29, ny: 0.33, cluster: 0 },
  { id: '00015_s09', nx: 0.06, ny: 0.55, cluster: 0 },
  { id: '00017_s06', nx: 0.43, ny: 0.08, cluster: 1 },
  { id: '00018_s07', nx: 0.52, ny: 0.07, cluster: 1 },
  { id: '00019_s04', nx: 0.64, ny: 0.08, cluster: 1 },
  { id: '00021_s05', nx: 0.71, ny: 0.14, cluster: 1 },
  { id: '00023_s12', nx: 0.49, ny: 0.17, cluster: 1 },
  { id: '00025_s12', nx: 0.63, ny: 0.18, cluster: 1 },
  { id: '00026_s01', nx: 0.37, ny: 0.15, cluster: 1 },
  { id: '00027_s09', nx: 0.80, ny: 0.32, cluster: 2 },
  { id: '00028_s03', nx: 0.91, ny: 0.36, cluster: 2 },
  { id: '00030_s10', nx: 0.84, ny: 0.41, cluster: 2 },
  { id: '00031_s06', nx: 0.94, ny: 0.48, cluster: 2 },
  { id: '00033_s08', nx: 0.79, ny: 0.52, cluster: 2 },
  { id: '00035_s01', nx: 0.89, ny: 0.58, cluster: 2 },
  { id: '00036_s11', nx: 0.74, ny: 0.43, cluster: 2 },
  { id: '00038_s04', nx: 0.69, ny: 0.78, cluster: 3 },
  { id: '00040_s10', nx: 0.81, ny: 0.75, cluster: 3 },
  { id: '00041_s02', nx: 0.90, ny: 0.81, cluster: 3 },
  { id: '00042_s04', nx: 0.73, ny: 0.90, cluster: 3 },
  { id: '00044_s07', nx: 0.85, ny: 0.91, cluster: 3 },
  { id: '00003_s05', nx: 0.62, ny: 0.86, cluster: 3 },
  { id: '00004_s09', nx: 0.93, ny: 0.71, cluster: 3 },
  { id: '00006_s13', nx: 0.11, ny: 0.72, cluster: 4 },
  { id: '00008_s02', nx: 0.23, ny: 0.70, cluster: 4 },
  { id: '00009_s10', nx: 0.15, ny: 0.84, cluster: 4 },
  { id: '00011_s07', nx: 0.28, ny: 0.86, cluster: 4 },
  { id: '00013_s03', nx: 0.08, ny: 0.89, cluster: 4 },
  { id: '00016_s08', nx: 0.34, ny: 0.79, cluster: 4 },
  { id: '00020_s06', nx: 0.39, ny: 0.48, cluster: 0 },
  { id: '00022_s01', nx: 0.56, ny: 0.56, cluster: 2 },
  { id: '00024_s08', nx: 0.47, ny: 0.72, cluster: 4 },
];
