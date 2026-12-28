import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { EASE_BACK, EASE_OUT } from './CoastalMotion';

interface ManifestoToken {
  type: 'word' | 'muted' | 'sticker' | 'spark';
  text?: string;
  bg?: string;
  rot?: number;
}

const DEFAULT_TOKENS: ManifestoToken[] = [
  { type: 'muted', text: 'Curating' },
  { type: 'word', text: 'residences' },
  { type: 'sticker', text: 'Since 2014', bg: '#EFCEBE', rot: -6 },
  { type: 'muted', text: 'that move' },
  { type: 'word', text: 'families.' },
  { type: 'spark' },
  { type: 'muted', text: 'From' },
  { type: 'sticker', text: 'Worli · Goa', bg: '#BAD9E6', rot: 5 },
  { type: 'word', text: 'sea-facing villas' },
  { type: 'muted', text: 'to' },
  { type: 'word', text: 'Grade-A floors' },
  { type: 'sticker', text: '₹5,000 Cr+', bg: '#EBC9AE', rot: -5 },
  { type: 'spark' },
  { type: 'word', text: 'verified' },
  { type: 'muted', text: 'with' },
  { type: 'sticker', text: 'MahaRERA', bg: '#D8A853', rot: 4 },
  { type: 'word', text: 'title diligence' },
  { type: 'muted', text: 'and' },
  { type: 'sticker', text: 'Dubai NRI Desk', bg: '#B0AEC6', rot: -7 },
  { type: 'word', text: 'global advisory.' },
];

interface HorizontalManifestoProps {
  tokens?: ManifestoToken[];
  eyebrow?: string;
  heightClass?: string;
}

/**
 * Exact coastal-cards `#manifesto` dark pinned horizontal scrub track:
 * words swing up with char-rise feel, stickers pop in with eBack overshoot.
 */
export const HorizontalManifesto: React.FC<HorizontalManifestoProps> = ({
  tokens = DEFAULT_TOKENS,
  eyebrow = 'THE HORIZON STANDARD',
  heightClass = 'h-[260vh] md:h-[320vh]',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 26,
    restDelta: 0.0005,
  });
  const x = useTransform(smooth, [0, 1], ['8vw', '-68%']);
  const progressBar = useTransform(smooth, [0, 1], [0, 1]);

  if (reducedMotion) {
    return (
      <section className="bg-[#0b1329] text-white py-20 px-4 sm:px-8 border-y border-slate-800">
        <div className="max-w-5xl mx-auto text-center">
          <div className="text-[11px] font-bold tracking-[0.24em] text-amber-400 uppercase mb-4">
            {eyebrow}
          </div>
          <p className="text-3xl sm:text-4xl font-bold font-serif-luxury leading-snug">
            Curating residences that move families — from Worli sea-facing villas to Grade-A floors, verified with MahaRERA diligence since 2014.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={ref}
      aria-label="Horizon Estates Manifesto"
      className={`relative ${heightClass} bg-[#0b1329] text-white border-y border-slate-800`}
    >
      <div className="sticky top-0 h-screen overflow-hidden flex flex-col justify-center">
        {/* Ambient radial glow */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(216,168,83,0.12),transparent_65%)] pointer-events-none"
        />

        {/* Subtle eyebrow */}
        <div className="absolute top-12 sm:top-16 left-6 sm:left-12 flex items-center gap-3 z-10">
          <span className="w-2 h-2 rounded-full bg-amber-400 ring-4 ring-amber-400/20" />
          <span className="text-[11px] font-bold tracking-[0.26em] text-amber-400 uppercase">
            {eyebrow}
          </span>
        </div>

        {/* Horizontal Scrubbed Track */}
        <motion.div
          style={{ x }}
          className="relative flex items-center gap-6 sm:gap-10 whitespace-nowrap w-max pr-[24vw] will-change-transform"
        >
          {tokens.map((tok, i) => {
            if (tok.type === 'spark') {
              return (
                <motion.span
                  key={`spark-${i}`}
                  initial={{ scale: 0, rotate: -45 }}
                  whileInView={{ scale: 1, rotate: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, ease: EASE_BACK }}
                  className="inline-block w-8 h-8 sm:w-12 sm:h-12 text-[#f4e3d3] shrink-0"
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 20 20" className="w-full h-full">
                    <path
                      d="M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10 6.4-1.4 9.2-4.4 10-10z"
                      fill="currentColor"
                    />
                  </svg>
                </motion.span>
              );
            }

            if (tok.type === 'sticker') {
              return (
                <motion.span
                  key={`st-${i}`}
                  initial={{ scale: 0, rotate: -14 }}
                  whileInView={{ scale: 1, rotate: tok.rot ?? -5 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, delay: 0.08, ease: EASE_BACK }}
                  style={{ background: tok.bg || '#d8a853' }}
                  className="relative inline-flex items-center px-5 py-2.5 sm:px-7 sm:py-3 rounded-xl text-slate-950 font-sans font-bold text-lg sm:text-2xl tracking-tight shadow-[0_14px_30px_rgba(0,0,0,0.4)] shrink-0"
                >
                  {tok.text}
                  <i className="w-2 h-2 rounded-full bg-slate-950 ml-2.5 opacity-80" />
                </motion.span>
              );
            }

            return (
              <motion.span
                key={`w-${i}`}
                initial={{ opacity: 0, y: '0.45em', rotate: 8 }}
                whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, ease: EASE_OUT }}
                className={`inline-block font-serif-luxury font-bold tracking-tight text-4xl sm:text-6xl lg:text-7xl origin-bottom-left ${
                  tok.type === 'muted' ? 'text-slate-500 font-normal italic' : 'text-white'
                }`}
              >
                {tok.text}
              </motion.span>
            );
          })}
        </motion.div>

        {/* Bottom Scrub Progress Line */}
        <div className="absolute bottom-10 sm:bottom-14 left-6 sm:left-12 right-6 sm:right-12 flex items-center gap-4">
          <span className="text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase shrink-0">
            Scroll
          </span>
          <div className="h-[2px] flex-1 bg-slate-800 rounded-full overflow-hidden">
            <motion.div
              style={{ scaleX: progressBar, transformOrigin: '0% 50%' }}
              className="h-full bg-gradient-to-r from-amber-600 to-amber-300"
            />
          </div>
          <span className="text-[10px] font-bold tracking-[0.2em] text-amber-400 uppercase shrink-0">
            2014 → 2026
          </span>
        </div>
      </div>
    </section>
  );
};
