import { useCallback, useEffect, useMemo, useState } from 'react';
import { BRAIN_HUBS, PORTFOLIO_PROFILE, PORTFOLIO_PROJECTS } from '../data/portfolio';
import type { HubId, ProjectItem, ThemeMode } from '../types/portfolio';
import { AnimatedRays } from '../components/AnimatedRays';
import {
  ImageScatter,
  type ScatterCardItem,
  type ScatterChapter,
  type ScatterVisualId,
} from '../components/ImageScatter';
import { IconArrowLeft, IconCheck, IconCopy } from '../components/Icons';
import { foley } from '../audio/foley';

interface BrainCanvasProps {
  theme: ThemeMode;
  isMobile?: boolean;
  initialHub: HubId | null;
  hubSeq?: number;
  reducedMotion: boolean;
  onExitToRoom: () => void;
  onSelectProject: (project: ProjectItem, sourceEl: HTMLElement | null) => void;
  onOpenSkills: () => void;
  onOpenArsenal: (tab: 'about' | 'contact') => void;
}

/**
 * Spatial Archive view powered by VengeanceUI ImageScatter over AnimatedRays.
 * Presents all 11 live deployed projects cleanly across Flagship Products & Web Systems Archive
 * plus Philosophy, Skills (linking to full interactive Skills section), About & Contact.
 */
export function BrainCanvas({
  theme,
  isMobile = false,
  initialHub,
  hubSeq = 0,
  reducedMotion,
  onExitToRoom,
  onSelectProject,
  onOpenSkills,
  onOpenArsenal,
}: BrainCanvasProps) {
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    if (!initialHub) return 0;
    const idx = BRAIN_HUBS.findIndex((h) => h.id === initialHub);
    return idx >= 0 ? idx : 0;
  });
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (!initialHub) return;
    const idx = BRAIN_HUBS.findIndex((h) => h.id === initialHub);
    if (idx >= 0) setActiveIndex(idx);
  }, [initialHub, hubSeq]);

  const handleCopyEmail = useCallback(() => {
    foley.playComicPop();
    void navigator.clipboard?.writeText(PORTFOLIO_PROFILE.email);
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2200);
  }, []);

  const chapters: ScatterChapter[] = useMemo(() => {
    return BRAIN_HUBS.map((hub) => {
      if (hub.id === 'projects' || hub.id === 'projects-ii') {
        const subset = PORTFOLIO_PROJECTS.filter((p) => p.hub === hub.id);
        const offset = hub.id === 'projects-ii' ? 5 : 0;
        const cards: ScatterCardItem[] = subset.map((proj, idx) => ({
          id: proj.id,
          title: proj.title,
          subtitle: proj.subtitle,
          badge: `${String(offset + idx + 1).padStart(2, '0')} · ${proj.year} · ${proj.techStack[0]}`,
          accent: proj.accentToken,
          imageUrl: proj.imageUrl,
          onActivate: (el) => onSelectProject(proj, el),
        }));

        return {
          id: hub.id,
          code: hub.code,
          heading: hub.title,
          subline: hub.subtitle,
          cards,
        };
      }

      if (hub.id === 'philosophy') {
        const serviceVisuals: ScatterVisualId[] = ['web-design', 'web-dev', 'app-design'];
        const philosophyCards: ScatterCardItem[] = [
          {
            id: 'phil-design-develop',
            title: 'Every Pixel Serves a Purpose',
            subtitle: 'Dedicated problem-solving & drive for excellence',
            badge: 'PHILOSOPHY',
            accent: 'vermilion',
            visualId: 'pixel-purpose',
            onActivate: () => onOpenArsenal('about'),
          },
          ...PORTFOLIO_PROFILE.services.map((srv, idx) => ({
            id: `srv-${srv.numeral}`,
            title: `${srv.numeral}. ${srv.title}`,
            subtitle: srv.description,
            badge: 'WHAT I DO',
            accent: (idx % 2 === 0 ? 'cyan' : 'vermilion') as 'cyan' | 'vermilion',
            visualId: serviceVisuals[idx] ?? 'web-design',
            onActivate: () => onOpenArsenal('about'),
          })),
        ];

        return {
          id: hub.id,
          code: hub.code,
          heading: hub.title,
          subline: hub.subtitle,
          cards: philosophyCards,
        };
      }

      if (hub.id === 'skills') {
        const skillCards: ScatterCardItem[] = [
          {
            id: 'skill-ai',
            title: 'AI & LLM Workflows',
            subtitle: 'Gemini & OpenAI APIs · Prompt Eng · JSON · RAG',
            badge: 'AI SYSTEMS',
            accent: 'vermilion',
            visualId: 'skills-matrix',
            onActivate: () => onOpenSkills(),
          },
          {
            id: 'skill-frontend',
            title: 'Frontend Architecture',
            subtitle: 'React.js · TypeScript · Vite · Tailwind · Motion',
            badge: 'UI & WEB',
            accent: 'cyan',
            visualId: 'web-design',
            onActivate: () => onOpenSkills(),
          },
          {
            id: 'skill-backend',
            title: 'Backend & Storage',
            subtitle: 'Python · Node.js · MongoDB · PostgreSQL · REST',
            badge: 'DATA & APIs',
            accent: 'cyan',
            visualId: 'web-dev',
            onActivate: () => onOpenSkills(),
          },
          {
            id: 'skill-cloud',
            title: 'Cloud, Git & Security',
            subtitle: 'Vercel · GitHub · CI/CD · Postman · Web Security',
            badge: 'OPS & SEC',
            accent: 'vermilion',
            visualId: 'freelance-deploy',
            onActivate: () => onOpenSkills(),
          },
        ];

        return {
          id: hub.id,
          code: hub.code,
          heading: hub.title,
          subline: hub.subtitle,
          cards: skillCards,
          actionLabel: 'Open Skills Section ->',
          onAction: onOpenSkills,
        };
      }

      if (hub.id === 'about') {
        const aboutCards: ScatterCardItem[] = [
          {
            id: 'about-skills',
            title: 'Technical Skills Stack',
            subtitle: 'Prompt Eng · React · TypeScript · Python · MongoDB',
            badge: 'CORE TECH',
            accent: 'cyan',
            visualId: 'skills-matrix',
            onActivate: () => onOpenSkills(),
          },
          {
            id: 'about-freelance',
            title: 'Freelance Web Developer',
            subtitle: '2023 – Present · Remote · React, TypeScript & Vercel',
            badge: 'EXPERIENCE',
            accent: 'vermilion',
            visualId: 'freelance-deploy',
            onActivate: () => onOpenArsenal('about'),
          },
          {
            id: 'about-edu',
            title: 'B.E. CSE · 7.9 CGPA',
            subtitle: 'PSNA College (2019–2023) · Udemy & SSI Certified',
            badge: 'EDUCATION',
            accent: 'cyan',
            visualId: 'education-degree',
            onActivate: () => onOpenArsenal('about'),
          },
          {
            id: 'about-quote',
            title: 'Web Developer Resume',
            subtitle: 'Summary, Projects, Education & Certifications',
            badge: 'RESUME PDF',
            accent: 'vermilion',
            visualId: 'quote-code',
            onActivate: () => onOpenArsenal('about'),
          },
        ];

        return {
          id: hub.id,
          code: hub.code,
          heading: hub.title,
          subline: hub.subtitle,
          cards: aboutCards,
        };
      }

      const contactCards: ScatterCardItem[] = [
        {
          id: 'contact-email',
          title: copiedEmail ? 'Email Copied' : PORTFOLIO_PROFILE.email,
          subtitle: 'Write me anytime · Open to Work',
          badge: 'SAY HELLO',
          accent: 'vermilion',
          visualId: 'contact-email',
          onActivate: handleCopyEmail,
        },
        {
          id: 'contact-github',
          title: 'GitHub @nagarjunashiva',
          subtitle: 'Production repositories & builds',
          badge: 'CONNECT',
          accent: 'cyan',
          visualId: 'contact-github',
          onActivate: () => window.open('https://github.com/nagarjunashiva', '_blank', 'noreferrer'),
        },
        {
          id: 'contact-linkedin',
          title: 'LinkedIn',
          subtitle: 'Nagarjuna Shiva A',
          badge: 'NETWORK',
          accent: 'vermilion',
          visualId: 'contact-linkedin',
          onActivate: () =>
            window.open('https://www.linkedin.com/in/nagarjuna-shiva-a-34b35a217/', '_blank', 'noreferrer'),
        },
        {
          id: 'contact-instagram',
          title: 'Instagram @nagarjuna_shiva_',
          subtitle: 'Motion reel · Madurai · Visuals',
          badge: 'SOCIAL',
          accent: 'cyan',
          visualId: 'contact-instagram',
          onActivate: () =>
            window.open('https://www.instagram.com/nagarjuna_shiva_?igsh=YWRrcXQweDBhcmhw', '_blank', 'noreferrer'),
        },
      ];

      return {
        id: hub.id,
        code: hub.code,
        heading: hub.title,
        subline: hub.subtitle,
        cards: contactCards,
      };
    });
  }, [copiedEmail, handleCopyEmail, onOpenArsenal, onOpenSkills, onSelectProject]);

  const activeChapter = chapters[activeIndex] ?? chapters[0];

  return (
    <section
      data-blueprint="ARCHIVE::IMAGE_SCATTER"
      aria-label="Project Archive Scatter Stage"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 35,
        backgroundColor: 'var(--bg-void)',
        overflow: 'hidden',
      }}
    >
      <AnimatedRays theme={theme} opacity={0.44} />

      <ImageScatter
        chapters={chapters}
        activeChapterIndex={activeIndex}
        onChangeChapter={setActiveIndex}
        reducedMotion={reducedMotion}
      />

      {/* Quiet Editorial Footer Strip */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 42,
          padding: isMobile
            ? '8px max(12px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left))'
            : '12px max(20px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left))',
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          flexWrap: isMobile ? 'nowrap' : 'wrap',
          alignItems: isMobile ? 'stretch' : 'center',
          justifyContent: 'space-between',
          gap: isMobile ? '6px' : '10px',
          background:
            theme === 'daylight'
              ? 'linear-gradient(to top, rgba(243, 240, 232, 0.96), transparent)'
              : 'linear-gradient(to top, rgba(7, 8, 11, 0.94), transparent)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: isMobile ? 'nowrap' : 'wrap',
            overflowX: isMobile ? 'auto' : 'visible',
            gap: '4px',
            alignItems: 'center',
            touchAction: isMobile ? 'pan-x' : 'auto',
            scrollbarWidth: 'none',
          }}
        >
          {chapters.map((chapter, idx) => (
            <button
              key={chapter.id}
              type="button"
              onClick={() => {
                foley.playPaperFlick();
                setActiveIndex(idx);
              }}
              className="hud-link"
              aria-pressed={activeIndex === idx}
              style={{
                fontSize: isMobile ? '0.74rem' : '0.8rem',
                padding: isMobile ? '4px 8px' : '4px 9px',
                minHeight: '32px',
                flexShrink: 0,
              }}
            >
              {chapter.heading}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifyContent: isMobile ? 'space-between' : 'flex-end', minWidth: 0 }}>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: isMobile ? '0.64rem' : '0.68rem',
              color: 'var(--ink-muted)',
              marginRight: '4px',
              whiteSpace: 'nowrap',
            }}
          >
            {isMobile
              ? `${activeChapter.cards.length} cards · Swipe`
              : `${activeChapter.cards.length} cards · Scroll or click to inspect`}
          </span>

          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexShrink: 0 }}>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="hud-pill"
              style={{ fontSize: '0.7rem', padding: '0 10px', minHeight: '32px', whiteSpace: 'nowrap' }}
            >
              {copiedEmail ? <IconCheck width={12} height={12} /> : <IconCopy width={12} height={12} />}
              <span>{copiedEmail ? 'Copied' : 'Copy email'}</span>
            </button>

            <button
              type="button"
              onClick={onExitToRoom}
              className="comic-btn comic-btn-accent"
              style={{ padding: '4px 12px', minHeight: '32px', fontSize: '0.72rem', whiteSpace: 'nowrap' }}
            >
              <IconArrowLeft width={13} height={13} />
              <span>{isMobile ? 'Room' : 'Back to room'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
