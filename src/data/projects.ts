export type VisualMode = 'overview' | 'video-retrieval' | 'smart-book' | 'esdr' | 'mountaincar';

export interface Project {
  slug: 'video-retrieval' | 'smart-book' | 'esdr' | 'mountaincar';
  aliases: string[];
  title: string;
  repoName: string;
  domain: string;
  stack: string[];
  visibility: 'public' | 'private-soon';
  repoUrl: string;
  demoUrl?: string;
  summary: string;
  highlights: string[];
  visualMode: Exclude<VisualMode, 'overview'>;
  telemetryLabel: string;
}

export const projects: Project[] = [
  {
    slug: 'video-retrieval',
    aliases: ['ivadl', 'video', 'ivadl-video-retrieval'],
    title: 'IVADL Video Retrieval',
    repoName: 'tikvi4ka/ivadl-video-retrieval',
    domain: 'Computer Vision · Multimodal Retrieval',
    stack: ['Python', 'PyTorch', 'SigLIP', 'MiniLM', 'Qdrant', 'Flask', 'Ollama (LLaVA)', 'FFmpeg'],
    visibility: 'public',
    repoUrl: 'https://github.com/tikvi4ka/ivadl-video-retrieval',
    summary:
      'A natural-language video search tool built on ~25 hours of V3C1 footage. It pairs visual keyframe matching (SigLIP) with text search over LLaVA-generated shot descriptions (MiniLM) in Qdrant, letting you jump straight to matching moments in the browser.',
    highlights: [
      'Samples 3 keyframes per shot (1/6, 1/2, 5/6) across ~200 videos, transcodes clips to 480p with FFmpeg for smooth playback, and maps frames to exact millisecond timestamps via OpenCV.',
      'Runs two parallel Qdrant searches side by side: SigLIP handles direct visual queries while MiniLM searches structured LLaVA shot captions for longer, more detailed descriptions.',
      'Serves an interactive web UI via Flask for video scrubbing, DRES Known-Item Search submissions, and a VQA flow that passes top retrieved frames to a vision model.',
    ],
    visualMode: 'video-retrieval',
    telemetryLabel: 'EMBEDDING_MATCH · COSINE_SIM',
  },
  {
    slug: 'smart-book',
    aliases: ['smartbook', 'book'],
    title: 'SmartBook',
    repoName: 'DianaKaiukova/smart-book',
    domain: 'Full-Stack · AI & Live Occupancy',
    stack: [
      'Next.js 16',
      'TypeScript',
      'Tailwind v4',
      'Prisma 7',
      'PostgreSQL',
      'Auth.js v5',
      'OpenAI SDK',
    ],
    visibility: 'public',
    repoUrl: 'https://github.com/DianaKaiukova/smart-book',
    demoUrl: 'https://smart-book-bxu8.vercel.app',
    summary:
      'Campus room booking for AAU Klagenfurt Nordtrakt (Building N) with live occupancy ingestion (simulator + hardware board), ghost-booking reclamation, teacher/student timetables, an AI study planner, and SmartBookBot.',
    highlights: [
      'Live occupancy pipeline (simulator & hardware board via POST /api/occupancy) driving auto check-in and ghost-booking reclamation.',
      'Role-based workflows for students, teachers, facilities admins, and public door kiosk displays.',
      'Integrated AI study planner and confirmation-gated SmartBookBot assistant.',
    ],
    visualMode: 'smart-book',
    telemetryLabel: 'NORDTRAKT_N · LIVE_OCCUPANCY',
  },
  {
    slug: 'esdr',
    aliases: ['vhdl', 'i2c', 'hardware'],
    title: 'ESDR — BU/TC Hardware Link',
    repoName: 'tikvi4ka/esdr',
    domain: 'Digital Hardware · VHDL',
    stack: ['VHDL-2008', 'GHDL', 'GTKWave', 'I2C'],
    visibility: 'public',
    repoUrl: 'https://github.com/tikvi4ka/esdr',
    summary:
      'VHDL-2008 RTL modules and self-checking testbenches verified with GHDL and GTKWave, implementing a bidirectional Base Unit ↔ Tool Controller I2C link over open-drain SDA buses, an 8-bit ADC, and a frame decoder.',
    highlights: [
      'Verified bidirectional Base Unit ↔ Tool Controller I2C TX/RX across open-drain SDA buses (4-byte write & 2-byte read).',
      'Modular RTL design including an 8-bit ADC interface and deterministic frame decoder.',
      'Reproducible GHDL simulation and VCD waveform inspection workflow in GTKWave.',
    ],
    visualMode: 'esdr',
    telemetryLabel: 'BU <-> TC I2C · GHDL PASS',
  },
  {
    slug: 'mountaincar',
    aliases: ['mountaincar-dqn', 'dqn', 'rl', 'car'],
    title: 'MountainCar DQN',
    repoName: 'tikvi4ka/mountaincar-dqn',
    domain: 'Reinforcement Learning · Deep Q-Networks',
    stack: ['Python', 'TensorFlow', 'Keras', 'Gymnasium', 'NumPy', 'Matplotlib'],
    visibility: 'public',
    repoUrl: 'https://github.com/tikvi4ka/mountaincar-dqn',
    summary:
      'A Deep Q-Network agent that solves Gymnasium MountainCar-v0 from raw 2D state. Because sparse -1 rewards stall naive training, it combines energy-based potential reward shaping with Prioritized Experience Replay so the car learns the back-and-forth momentum swing up the hill.',
    highlights: [
      'Potential-based reward shaping (Ng et al., 1999) scores mechanical energy (height + kinetic energy) to guide exploration without changing the optimal policy.',
      'Custom SumTree-backed Prioritized Experience Replay (O(log n) sampling, importance-sampling weights) focuses updates on rare high-TD-error transitions.',
      '256×256 Keras Q-network with Huber loss, gradient clipping, Polyak target updates (τ = 0.005), and save-best checkpointing over a 100-episode rolling average.',
    ],
    visualMode: 'mountaincar',
    telemetryLabel: 'GYM MOUNTAINCAR-V0 · DQN + PER',
  },
];

export function findProject(query: string): Project | undefined {
  const normalized = query.trim().toLowerCase();
  return projects.find(
    (p) =>
      p.slug === normalized ||
      p.aliases.includes(normalized) ||
      p.title.toLowerCase() === normalized
  );
}
