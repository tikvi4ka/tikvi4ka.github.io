export type VisualMode = 'overview' | 'video-retrieval' | 'smart-book' | 'esdr';

export interface Project {
  slug: 'video-retrieval' | 'smart-book' | 'esdr';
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
    domain: 'Computer Vision · Deep Learning',
    stack: ['Python 3.12', 'PyTorch', 'Torchvision', 'FFmpeg'],
    visibility: 'private-soon',
    repoUrl: 'https://github.com/tikvi4ka/ivadl-video-retrieval',
    summary:
      'Content-based video retrieval system that transcodes streams via FFmpeg, extracts deep visual embeddings with PyTorch/Torchvision (CUDA & Apple MPS), and ranks temporal matches by similarity.',
    highlights: [
      'FFmpeg-powered transcoding and keyframe sampling pipeline for heterogeneous video streams.',
      'Hardware-accelerated PyTorch & Torchvision visual embedding extraction across CUDA and Apple MPS.',
      'Cosine-similarity ranking engine returning top matching temporal segments.',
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
