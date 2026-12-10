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
  bio: "I study Robotics & Artificial Intelligence at AAU Klagenfurt and work on engineering workflow automation at Infineon. I'm interested in machine learning, embedded systems and pretty much anything that connects software with hardware. Outside of tech, you'll usually find me in the mountains or behind a camera.",
  links: {
    github: 'https://github.com/tikvi4ka',
    email: 'eknedeva@edu.aau.at',
    linkedin: 'https://www.linkedin.com/in/ekaterina-nedeva-23073a336/',
  },
};
