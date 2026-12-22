import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { foley } from '../audio/foley';
import type { CoffeeQuoteItem } from '../types/portfolio';

gsap.registerPlugin(useGSAP);

interface CoffeeQuoteModalProps {
  isOpen: boolean;
  brewCount: number;
  brewSeq: number;
  quoteItem: CoffeeQuoteItem;
  reducedMotion: boolean;
  onNextBrew: () => void;
  onClose: () => void;
}

export function CoffeeQuoteModal({
  isOpen,
  brewCount,
  brewSeq,
  quoteItem,
  reducedMotion,
  onNextBrew,
  onClose,
}: CoffeeQuoteModalProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const badgeRef = useRef<HTMLDivElement | null>(null);
  const topbarRef = useRef<HTMLDivElement | null>(null);
  const authorRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setCopied(false);
  }, [brewSeq]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        foley.playMechanicalClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useGSAP(
    () => {
      if (!isOpen || !cardRef.current) return;
      if (reducedMotion) {
        gsap.set(cardRef.current, { opacity: 1, y: 0, scale: 1 });
        return;
      }
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 22, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, duration: 0.34, ease: 'back.out(1.2)', clearProps: 'transform' }
      );
      if (topbarRef.current) {
        gsap.fromTo(
          topbarRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.44, ease: 'power3.out' }
        );
      }
    },
    { scope: cardRef, dependencies: [isOpen, reducedMotion], revertOnUpdate: true }
  );

  useGSAP(
    () => {
      if (!isOpen || !cardRef.current) return;
      const words = cardRef.current.querySelectorAll('.coffee-quote-word');

      if (reducedMotion) {
        if (words.length) gsap.set(words, { yPercent: 0, opacity: 1 });
        if (authorRef.current) gsap.set(authorRef.current, { y: 0, opacity: 1 });
        return;
      }

      if (badgeRef.current) {
        gsap.fromTo(
          badgeRef.current,
          { rotation: -12, y: -6, scale: 0.9 },
          { rotation: 0, y: 0, scale: 1, duration: 0.72, ease: 'elastic.out(1, 0.5)' }
        );
      }

      if (words.length) {
        gsap.fromTo(
          words,
          { yPercent: 112, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.34,
            stagger: 0.018,
            ease: 'power3.out',
            clearProps: 'transform',
          }
        );
      }

      if (authorRef.current) {
        gsap.fromTo(
          authorRef.current,
          { y: 8, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.34, delay: 0.1, ease: 'power2.out', clearProps: 'transform' }
        );
      }
    },
    { scope: cardRef, dependencies: [isOpen, brewSeq, reducedMotion], revertOnUpdate: true }
  );

  if (!isOpen) return null;

  const words = quoteItem.quote.split(' ');
  const brewNumber = String(Math.max(1, brewCount)).padStart(2, '0');

  const handleCopy = async () => {
    foley.playMechanicalClick();
    try {
      await navigator.clipboard.writeText(`"${quoteItem.quote}" — ${quoteItem.author}`);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="coffee-quote-backdrop"
      onClick={() => {
        foley.playMechanicalClick();
        onClose();
      }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-label="Studio Espresso Quote"
        className="coffee-quote-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div ref={topbarRef} className="coffee-quote-topbar" aria-hidden="true" />

        {/* Header: Rising Steam Cup + Brew Counter + Dismiss */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
            <div ref={badgeRef} className="coffee-quote-cup-badge" aria-hidden="true">
              <div className="coffee-quote-cup-glow" />
              <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
                <path
                  className="coffee-steam-path-1"
                  d="M12 13 C10.5 9.5 14 7.5 12.2 4"
                  stroke="var(--accent-cyan)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <path
                  className="coffee-steam-path-2"
                  d="M18 12.5 C16.5 9 20 6.5 18.2 3"
                  stroke="var(--accent-vermilion)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <path
                  className="coffee-steam-path-3"
                  d="M24 13 C22.5 9.5 26 7.5 24.2 4"
                  stroke="var(--ink-muted)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <path
                  d="M9 17H25V24C25 27.866 21.866 31 18 31H16C12.134 31 9 27.866 9 24V17Z"
                  stroke="var(--ink)"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M25 18.5H27C28.657 18.5 30 19.843 30 21.5C30 23.157 28.657 24.5 27 24.5H25"
                  stroke="var(--ink)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <line x1="7" y1="33" x2="27" y2="33" stroke="var(--ink-muted)" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </div>

            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'var(--accent-vermilion)',
                }}
              >
                BREW #{brewNumber} · POUR-OVER
              </div>
              <div
                style={{
                  marginTop: '3px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  lineHeight: 1.35,
                  color: 'var(--ink-muted)',
                }}
              >
                {quoteItem.note}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              foley.playMechanicalClick();
              onClose();
            }}
            aria-label="Close espresso quote popup"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '999px',
              border: '1px solid var(--panel-stroke)',
              background: 'transparent',
              color: 'var(--ink-muted)',
              fontSize: '0.95rem',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {/* Staggered Masked Quote Typography */}
        <blockquote
          style={{
            margin: 0,
            padding: '6px 0 4px',
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(1.32rem, 3.2vw, 1.82rem)',
            fontWeight: 700,
            lineHeight: 1.24,
            letterSpacing: '-0.025em',
            color: 'var(--ink)',
          }}
        >
          <span style={{ color: 'var(--accent-vermilion)', marginRight: '0.12em' }} aria-hidden="true">
            “
          </span>
          {words.map((word, idx) => (
            <span key={`${brewSeq}-${idx}`}>
              <span className="coffee-quote-word-wrap">
                <span className="coffee-quote-word">{word}</span>
              </span>
              {idx < words.length - 1 ? ' ' : null}
            </span>
          ))}
          <span style={{ color: 'var(--accent-vermilion)' }} aria-hidden="true">
            ”
          </span>
        </blockquote>

        {/* Attribution + Hairline Divider */}
        <div ref={authorRef}>
          <div style={{ height: '1px', backgroundColor: 'var(--panel-stroke)', opacity: 0.8, marginBottom: '14px' }} />

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color: 'var(--ink)',
                  letterSpacing: '0.04em',
                }}
              >
                — {quoteItem.author}
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.66rem',
                  color: 'var(--ink-muted)',
                }}
              >
                Click Next Brew to pour another cup
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleCopy}
                className="coffee-quote-btn coffee-quote-btn-secondary"
                aria-label="Copy quote to clipboard"
              >
                {copied ? 'COPIED ✓' : 'COPY QUOTE'}
              </button>
              <button
                type="button"
                onClick={onNextBrew}
                className="coffee-quote-btn coffee-quote-btn-primary"
                aria-label="Pour next espresso brew"
              >
                NEXT BREW ↻
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
