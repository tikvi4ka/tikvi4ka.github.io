export interface Profile {
  name: string;
  handle: string;
  role: string;
  study: string;
  work: string;
  stack: string[];
  shortBio: string;
  bio: string;
  links: {
    github: string;
    email: string;
    linkedin: string;
  };
}

export const profile: Profile = {
  name: 'Ekaterina Nedeva',
  handle: 'tikvi4ka',
  role: 'Robotics & AI at AAU Klagenfurt',
  study: 'Robotics & AI at AAU Klagenfurt',
  work: 'Component Verification Engineering Student at Infineon',
  stack: [
    'Python',
    'C#',
    'TypeScript',
    'VHDL',
    'SQL',
    'GDScript',
    'ASP.NET Core',
    'PyTorch',
    'Transformers',
    'OpenCV',
    'Qdrant',
    'FastAPI',
    'Next.js',
    'Nuxt',
    'React',
    'Astro',
    'Tailwind CSS',
    'Prisma',
    'PostgreSQL',
    'GHDL',
    'FFmpeg',
  ],
  shortBio: 'Exploring the space between AI, full-stack software, and low-level hardware.',
  bio: 'I study Robotics & Artificial Intelligence at AAU Klagenfurt and work in Component Verification at Infineon, where I focus on automating manual engineering workflows. Outside work, my projects span multimodal video retrieval, real-time full-stack web apps, and digital hardware design in VHDL. I enjoy turning complex processes into fast, reliable, end-to-end systems.',
  links: {
    github: 'https://github.com/tikvi4ka',
    email: 'eknedeva@edu.aau.at',
    linkedin: 'https://www.linkedin.com/in/ekaterina-nedeva-23073a336/',
  },
};
