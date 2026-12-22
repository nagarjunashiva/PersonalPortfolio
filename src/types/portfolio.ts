export type ThemeMode = '2am' | 'daylight';

export type AppView = 'cold-open' | 'room' | 'brain' | 'skills' | 'arsenal';

export type HubId = 'projects' | 'projects-ii' | 'philosophy' | 'skills' | 'about' | 'contact';

export type RoomTargetId =
  | 'head'
  | 'body'
  | 'monitor'
  | 'debug-sticker'
  | 'lamp'
  | 'window'
  | 'bookshelf'
  | 'resume-thread'
  | 'mug'
  | null;

export type PreviewVariant =
  | 'shader-grid'
  | 'audio-reactive'
  | 'spatial-essay'
  | 'architecture-flow'
  | 'doc-splice'
  | 'kinetic-titles'
  | 'halftone-lab'
  | 'p2p-board'
  | 'cadence-engine';

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectLink {
  label: string;
  href: string;
  kind: 'live' | 'source';
}

export interface ProjectItem {
  id: string;
  hub: HubId;
  title: string;
  subtitle: string;
  year: string;
  role: string;
  durationOrStack: string;
  tagline: string;
  summary: string;
  challenge: string;
  execution: string;
  techStack: string[];
  deliverables: string[];
  metrics: ProjectMetric[];
  imageUrl?: string;
  previewVariant: PreviewVariant;
  accentToken: 'vermilion' | 'cyan';
  links: ProjectLink[];
  isStarterTemplate: boolean;
}

export interface BrainHubMeta {
  id: HubId;
  code: string;
  title: string;
  subtitle: string;
  accent: 'vermilion' | 'cyan';
  anchorX: number;
  anchorY: number;
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  mode: string;
  points: string[];
}

export interface EducationItem {
  degree: string;
  institution: string;
  period: string;
  score: string;
}

export interface CertificationItem {
  title: string;
  issuer: string;
}

export interface SocialLink {
  label: string;
  handle: string;
  href: string;
}

export interface ServicePillar {
  numeral: string;
  title: string;
  description: string;
}

export interface PortfolioProfile {
  name: string;
  role: string;
  location: string;
  timezone: string;
  birthDate: string;
  email: string;
  phone: string;
  portfolioUrl: string;
  headline: string;
  philosophy: string;
  quote: {
    text: string;
    author: string;
  };
  services: ServicePillar[];
  bio: string[];
  skillGroups: SkillGroup[];
  experience: ExperienceItem[];
  education: EducationItem;
  certifications: CertificationItem[];
  socials: SocialLink[];
}

export interface DebugTelemetry {
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  cursorNdcX: number;
  cursorNdcY: number;
}

export interface RoomHoverInfo {
  target: RoomTargetId;
  label: string;
  hint: string;
  screenX: number;
  screenY: number;
}

export interface CoffeeQuoteItem {
  quote: string;
  author: string;
  note: string;
}
