import { useEffect, useRef, useState } from 'react';
import { PORTFOLIO_PROFILE, PORTFOLIO_PROJECTS } from '../../data/portfolio';
import { foley } from '../../audio/foley';

const NOTES_STORAGE_KEY = 'ns_win11_notepad_v1';

const DEFAULT_NOTE_TEXT = `NAGARJUNA SHIVA A — PORTFOLIO WORKSTATION NOTES
================================================
Location: ${PORTFOLIO_PROFILE.location}
Role:     ${PORTFOLIO_PROFILE.role}
Degree:   ${PORTFOLIO_PROFILE.education.degree} (${PORTFOLIO_PROFILE.education.score})
Email:    ${PORTFOLIO_PROFILE.email}
GitHub:   https://github.com/nagarjunashiva

Deployed Live Projects (${PORTFOLIO_PROJECTS.length}):
${PORTFOLIO_PROJECTS.map((p, idx) => `${String(idx + 1).padStart(2, '0')}. ${p.title} (${p.year}) — ${p.links[0]?.href ?? ''}`).join('\n')}

Tip: Type your own notes below — automatically saved in localStorage.`;

/**
 * Editable Windows 11 Notepad app with automatic localStorage persistence.
 */
export function NotepadApp({
  isDaylight,
  initialText,
}: {
  isDaylight: boolean;
  initialText?: string;
}) {
  const [content, setContent] = useState<string>(() => {
    if (initialText) return initialText;
    try {
      return localStorage.getItem(NOTES_STORAGE_KEY) || DEFAULT_NOTE_TEXT;
    } catch {
      return DEFAULT_NOTE_TEXT;
    }
  });
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (initialText) setContent(initialText);
  }, [initialText]);

  const handleSave = () => {
    foley.playMechanicalClick();
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, content);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1600);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', height: '100%' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          fontSize: '0.76rem',
          color: isDaylight ? '#475569' : '#94A3B8',
        }}
      >
        <span>notes.txt · {content.length} chars</span>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            onClick={() => {
              foley.playMechanicalClick();
              setContent(DEFAULT_NOTE_TEXT);
            }}
            style={{
              padding: '4px 10px',
              borderRadius: '4px',
              border: `1px solid ${isDaylight ? '#CBD5E1' : '#3F3F46'}`,
              background: 'transparent',
              color: isDaylight ? '#0F172A' : '#E2E8F0',
              fontSize: '0.74rem',
              cursor: 'pointer',
            }}
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            style={{
              padding: '4px 12px',
              borderRadius: '4px',
              border: 'none',
              backgroundColor: '#0078D4',
              color: '#FFFFFF',
              fontSize: '0.74rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {savedNotice ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>

      <textarea
        aria-label="Windows Notepad text editor"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        style={{
          width: '100%',
          minHeight: '240px',
          flex: 1,
          padding: '12px',
          borderRadius: '6px',
          border: `1px solid ${isDaylight ? '#CBD5E1' : '#334155'}`,
          backgroundColor: isDaylight ? '#FFFFFF' : '#141519',
          color: isDaylight ? '#0F172A' : '#F1F5F9',
          fontFamily: "'Cascadia Mono', 'JetBrains Mono', monospace",
          fontSize: '16px',
          lineHeight: 1.5,
          resize: 'none',
        }}
      />
    </div>
  );
}

/**
 * Interactive Windows Command Prompt / Terminal running real portfolio commands & app launchers.
 */
export function TerminalApp({
  onLaunchApp,
  onOpenSkills,
  onOpenArchive,
  onExitPC,
  onShutdownPC,
}: {
  onLaunchApp: (view: 'projects' | 'dino' | 'breaker' | 'notepad' | 'desktop') => void;
  onOpenSkills: () => void;
  onOpenArchive: () => void;
  onExitPC: () => void;
  onShutdownPC?: () => void;
}) {
  const [lines, setLines] = useState<string[]>([
    'Microsoft Windows [Version 11.0.22631]',
    `C:\\Users\\Nagarjuna\\Desktop> help`,
    'Commands: help | whoami | dir | books | projects | skills | dino | breaker | notepad | explorer | shutdown | clear | exit',
  ]);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [lines]);

  const execute = (rawCmd: string) => {
    const cmd = rawCmd.trim().toLowerCase();
    if (!cmd) return;
    foley.playMechanicalClick();

    const nextOut: string[] = [`C:\\Users\\Nagarjuna\\Desktop> ${rawCmd.trim()}`];

    switch (cmd) {
      case 'help':
        nextOut.push(
          '  whoami    - Engineer bio & Madurai studio status',
          '  dir       - List Desktop, Projects 3D & Arcade folders',
          '  books     - Launch 3D Bookshelf Projects Showcase',
          '  projects  - List live Vercel builds',
          '  skills    - Open interactive Skills section',
          '  dino      - Launch Chrome Offline Dino Runner',
          '  breaker   - Launch Block Breaker Pro 2D',
          '  notepad   - Open Notepad text editor',
          '  explorer  - Return to File Explorer folder view',
          '  clear/cls - Clear console output',
          '  exit      - Exit Windows PC back to 3D Studio'
        );
        break;
      case 'books':
      case 'showcase':
        onLaunchApp('projects');
        return;
      case 'whoami':
        nextOut.push(
          `${PORTFOLIO_PROFILE.name} — ${PORTFOLIO_PROFILE.role}`,
          `${PORTFOLIO_PROFILE.education.degree} (${PORTFOLIO_PROFILE.education.score}) · ${PORTFOLIO_PROFILE.location}`
        );
        break;
      case 'dir':
      case 'ls':
        nextOut.push(
          ' Directory of C:\\Users\\Nagarjuna\\Desktop\\Games',
          ' <DIR>   Dino Runner       (chrome://dino)',
          ' <DIR>   Block Breaker 2D  (breaker.exe)',
          ' <FILE>  notes.txt         (notepad.exe)',
          ' <LNK>   Projects Archive  (11 live deployments)'
        );
        break;
      case 'projects':
        PORTFOLIO_PROJECTS.forEach((p, idx) => {
          nextOut.push(` ${String(idx + 1).padStart(2, '0')}. ${p.title} [${p.durationOrStack}]`);
        });
        nextOut.push(' Tip: Click "Projects Archive" in File Explorer or type "archive".');
        break;
      case 'archive':
        onExitPC();
        onOpenArchive();
        return;
      case 'skills':
        onExitPC();
        onOpenSkills();
        return;
      case 'dino':
        onLaunchApp('dino');
        return;
      case 'breaker':
        onLaunchApp('breaker');
        return;
      case 'notepad':
        onLaunchApp('notepad');
        return;
      case 'explorer':
        onLaunchApp('desktop');
        return;
      case 'exit':
        onExitPC();
        return;
      case 'shutdown':
        if (onShutdownPC) onShutdownPC();
        else onExitPC();
        return;
      case 'clear':
      case 'cls':
        setLines(['C:\\Users\\Nambikai>']);
        return;
      default:
        nextOut.push(`'${rawCmd.trim()}' is not recognized. Type 'help' for available commands.`);
    }

    setLines((prev) => [...prev, ...nextOut]);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '12px',
        borderRadius: '6px',
        backgroundColor: '#0C0C0C',
        color: '#E5E7EB',
        border: '1px solid #27272A',
        fontFamily: "'Cascadia Mono', 'JetBrains Mono', monospace",
        fontSize: '0.78rem',
        minHeight: '250px',
        maxHeight: '340px',
      }}
    >
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px', lineHeight: 1.45 }}>
        {lines.map((line, i) => (
          <div key={i} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {line}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          execute(input);
          setInput('');
        }}
        style={{ display: 'flex', alignItems: 'center', gap: '6px', borderTop: '1px solid #27272A', paddingTop: '8px' }}
      >
        <span style={{ color: '#38BDF8', flexShrink: 0 }}>C:\&gt;</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type 'help', 'dino', 'projects', or 'exit'"
          aria-label="Windows Command Prompt input"
          autoComplete="off"
          autoCapitalize="none"
          style={{
            flex: 1,
            minWidth: 0,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#FFFFFF',
            fontFamily: 'inherit',
            fontSize: '16px',
          }}
        />
        <button
          type="submit"
          style={{
            padding: '4px 10px',
            borderRadius: '4px',
            border: 'none',
            backgroundColor: '#0078D4',
            color: '#FFFFFF',
            fontSize: '0.74rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Run
        </button>
      </form>
    </div>
  );
}
