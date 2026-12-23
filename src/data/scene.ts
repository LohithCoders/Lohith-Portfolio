import {navigation} from '@/data/profile';

/**
 * 8 Radial Panels matching the exact layout of the AI Intelligence Core reference image:
 * Proportioned to fit cleanly within the 680x680 viewport on the right side of the homepage,
 * with zero overlap onto hero text or navigation.
 *
 * - Upper-Left:  Brain / Neural Network (skills)
 * - Upper-Right: Mechanical Gear (projects)
 * - Mid-Left:    Microchip / Processor (about)
 * - Mid-Right:   Layered Architecture (experience)
 * - Low-Left:    Lightning Bolt (contact)
 * - Low-Right:   Infinity Symbol (achievements)
 * - Bottom-Left: Code Brackets </> (research)
 * - Bottom-Right:Analytics / Growth Chart (leadership)
 */
const sceneContent = {
  skills: {
    description: 'Artificial Intelligence: Exploring intelligent systems and neural computation.',
    shortLabel: 'SKILLS',
    position: [-3.1, 1.9, 0.08] as const,
    mobilePosition: [-0.95, 2.15, 0.05] as const,
    hitDesktop: [27, 13] as const,
    hitMobile: [24, 13] as const,
  },
  projects: {
    description: 'Automation: Engineering automated workflows and intelligent processes.',
    shortLabel: 'PROJECTS',
    position: [3.1, 1.9, 0.08] as const,
    mobilePosition: [0.9, 2.3, 0.05] as const,
    hitDesktop: [73, 13] as const,
    hitMobile: [72, 10] as const,
  },
  about: {
    description: 'Computing Systems: Building efficient computational architectures.',
    shortLabel: 'ABOUT',
    position: [-4.8, 0.8, 0.05] as const,
    mobilePosition: [-1.35, 0.85, 0.03] as const,
    hitDesktop: [14, 26] as const,
    hitMobile: [15, 27] as const,
  },
  experience: {
    description: 'System Architecture: Designing scalable and interconnected systems.',
    shortLabel: 'EXPERIENCE',
    position: [4.8, 0.8, 0.05] as const,
    mobilePosition: [1.35, 1, 0.03] as const,
    hitDesktop: [86, 26] as const,
    hitMobile: [84, 25] as const,
  },
  contact: {
    description: 'Innovation: Accelerating ideas into practical solutions.',
    shortLabel: 'CONTACT',
    position: [-4.8, -0.7, 0.05] as const,
    mobilePosition: [-1.35, -0.55, 0.03] as const,
    hitDesktop: [14, 44] as const,
    hitMobile: [16, 45] as const,
  },
  achievements: {
    description: 'Continuous Intelligence: Connecting ideas, systems and possibilities.',
    shortLabel: 'AWARDS',
    position: [4.8, -0.7, 0.05] as const,
    mobilePosition: [1.35, -0.35, 0.03] as const,
    hitDesktop: [86, 44] as const,
    hitMobile: [85, 42] as const,
  },
  research: {
    description: 'Development: Building interactive software and digital products.',
    shortLabel: 'RESEARCH',
    position: [-3.1, -1.7, 0.1] as const,
    mobilePosition: [-0.95, -2.1, 0.06] as const,
    hitDesktop: [27, 56] as const,
    hitMobile: [27, 62] as const,
  },
  leadership: {
    description: 'Data Intelligence: Transforming data into meaningful insights.',
    shortLabel: 'LEADERSHIP',
    position: [3.1, -1.7, 0.1] as const,
    mobilePosition: [0.95, -1.85, 0.06] as const,
    hitDesktop: [73, 56] as const,
    hitMobile: [76, 59] as const,
  },
} satisfies Record<string, {
  description: string;
  shortLabel: string;
  position: readonly [number, number, number];
  mobilePosition: readonly [number, number, number];
  hitDesktop: readonly [number, number];
  hitMobile: readonly [number, number];
}>;

export const sceneNodes = navigation.map(item => ({
  ...item,
  ...sceneContent[item.id as keyof typeof sceneContent],
}));

export type SceneNode = typeof sceneNodes[number];
export type ScenePosition = readonly [number, number, number];

// Keep the full portrait and orbiting nodes centered across the homepage at every viewport.
export const sceneCenter = (mobile:boolean): ScenePosition => [0, mobile?3.1:.5, 0];

export const scenePosition = (node: SceneNode, mobile: boolean): ScenePosition => {
  const [x, y, z] = mobile ? node.mobilePosition : node.position;
  const [centerX, centerY, centerZ] = sceneCenter(mobile);
  // Widen the mobile orbit so each node sits clear of the face and rope plaques.
  return [x * (mobile ? 2.7 : 0.84) + centerX, y + centerY, z + centerZ];
};
