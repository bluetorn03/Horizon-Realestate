import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

/**
 * Exact easing curves reverse-engineered from coastal-cards (Tidewell):
 * - EASE_OUT: cubic ease-out (1 - (1 - t)^3)
 * - EASE_GLIDE: cubic-bezier(0.25, 0.75, 0.2, 1)
 * - EASE_BACK: overshoot back-out (c = 1.15)
 * - EASE_IN_OUT: cubic ease-in-out
 */
export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_GLIDE: [number, number, number, number] = [0.25, 0.75, 0.2, 1];
export const EASE_BACK: [number, number, number, number] = [0.34, 1.35, 0.64, 1];
export const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

/**
 * Hairline scroll progress bar along top edge, damped smoothly like
 * coastal-cards' exponential scroll smoothing.
 */
export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.0005,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-amber-500 via-[#d8a853] to-amber-300 z-[60] pointer-events-none shadow-[0_0_8px_rgba(216,168,83,0.65)]"
    />
  );
};

/**
 * Subtle luxury route transition wrapper.
 */
export const PageTransition: React.FC<{ children: React.ReactNode; routeKey: string }> = ({
  children,
  routeKey,
}) => {
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
};

/**
 * Coastal-cards `.proc h2 .w` word blur-stagger reveal:
 * each word lifts from 0.35em and unblurs from 6px -> 0px.
 */
interface WordBlurRevealProps {
  text: string;
  className?: string;
  wordClassName?: string;
  mutedWords?: string[];
  mutedClassName?: string;
  delay?: number;
  stagger?: number;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div';
  once?: boolean;
  immediate?: boolean;
}

export const WordBlurReveal: React.FC<WordBlurRevealProps> = ({
  text,
  className = '',
  wordClassName = '',
  mutedWords = [],
  mutedClassName = 'text-amber-700',
  delay = 0,
  stagger = 0.075,
  as = 'h2',
  once = true,
  immediate = false,
}) => {
  const words = text.split(' ');
  const Tag = motion[as];

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: delay,
        staggerChildren: stagger,
      },
    },
  };

  const wordVariants = {
    hidden: { opacity: 0, y: '0.35em', filter: 'blur(6px)' },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: { duration: 0.58, ease: EASE_OUT },
    },
  };

  const motionProps = immediate
    ? { initial: 'hidden', animate: 'visible' }
    : { initial: 'hidden', whileInView: 'visible', viewport: { once, amount: 'some' as const } };

  return (
    <Tag className={className} variants={containerVariants} {...motionProps}>
      {words.map((word, idx) => {
        const clean = word.replace(/[^a-zA-Z0-9₹]/g, '').toLowerCase();
        const isMuted = mutedWords.some((m) => m.toLowerCase() === clean);
        return (
          <motion.span
            key={`${word}-${idx}`}
            variants={wordVariants}
            className={`inline-block mr-[0.26em] last:mr-0 ${isMuted ? mutedClassName : ''} ${wordClassName}`}
          >
            {word}
          </motion.span>
        );
      })}
    </Tag>
  );
};

/**
 * Coastal-cards manifesto `.track .ch` character rise reveal:
 * each character swings up from translateY(0.55em) rotate(14deg).
 */
interface CharRiseRevealProps {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  as?: 'h1' | 'h2' | 'h3' | 'span' | 'div';
  immediate?: boolean;
}

export const CharRiseReveal: React.FC<CharRiseRevealProps> = ({
  text,
  className = '',
  delay = 0,
  stagger = 0.022,
  as = 'span',
  immediate = false,
}) => {
  const Tag = motion[as];
  const words = text.split(' ');
  let charCounter = 0;

  const motionProps = immediate
    ? { initial: 'hidden', animate: 'visible' }
    : { initial: 'hidden', whileInView: 'visible', viewport: { once: true, amount: 'some' as const } };

  return (
    <Tag className={className} {...motionProps} aria-label={text}>
      {words.map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-block whitespace-nowrap mr-[0.24em] last:mr-0" aria-hidden="true">
          {[...word].map((ch, cIdx) => {
            const idx = charCounter++;
            return (
              <motion.span
                key={`${ch}-${cIdx}`}
                className="inline-block origin-bottom-left"
                variants={{
                  hidden: { opacity: 0, y: '0.5em', rotate: 12 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    rotate: 0,
                    transition: {
                      duration: 0.48,
                      delay: delay + idx * stagger,
                      ease: EASE_OUT,
                    },
                  },
                }}
              >
                {ch}
              </motion.span>
            );
          })}
        </span>
      ))}
    </Tag>
  );
};

/**
 * Coastal-cards `.sky` rounded inset clip-path portal reveal with counter-zoom parallax.
 */
interface ClipPathPortalProps {
  children: React.ReactNode;
  className?: string;
  insetX?: number;
  insetY?: number;
  radius?: number;
}

export const ClipPathPortal: React.FC<ClipPathPortalProps> = ({
  children,
  className = '',
  insetX = 8,
  insetY = 10,
  radius = 22,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'center center'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 110, damping: 24, restDelta: 0.001 });
  const ix = useTransform(smooth, [0, 1], [insetX, 0]);
  const iy = useTransform(smooth, [0, 1], [insetY, 0]);
  const r = useTransform(smooth, [0, 1], [radius, 0]);
  const scale = useTransform(smooth, [0, 1], [1.14, 1]);
  const clipPath = useMotionTemplate`inset(${iy}% ${ix}% ${iy}% ${ix}% round ${r}px)`;

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div style={{ clipPath }} className="w-full h-full overflow-hidden">
        <motion.div style={{ scale }} className="w-full h-full">
          {children}
        </motion.div>
      </motion.div>
    </div>
  );
};

/**
 * Scroll-driven 3D perspective depth & yaw frame (echoing coastal-cards'
 * `perspective(900px) rotateY(-10deg -> +10deg)` object motion).
 */
interface ParallaxDepthFrameProps {
  children: React.ReactNode;
  className?: string;
  yawFrom?: number;
  yawTo?: number;
  tiltFrom?: number;
  tiltTo?: number;
  yFrom?: number;
  yTo?: number;
  scaleFrom?: number;
  scaleTo?: number;
}

export const ParallaxDepthFrame: React.FC<ParallaxDepthFrameProps> = ({
  children,
  className = '',
  yawFrom = -7,
  yawTo = 5,
  tiltFrom = 4,
  tiltTo = -2,
  yFrom = 28,
  yTo = -20,
  scaleFrom = 0.96,
  scaleTo = 1.02,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 22, restDelta: 0.001 });
  const rotateY = useTransform(smooth, [0, 1], [yawFrom, yawTo]);
  const rotateX = useTransform(smooth, [0, 1], [tiltFrom, tiltTo]);
  const y = useTransform(smooth, [0, 1], [yFrom, yTo]);
  const scale = useTransform(smooth, [0, 0.5, 1], [scaleFrom, 1, scaleTo]);

  return (
    <div ref={ref} style={{ perspective: '1100px' }} className={className}>
      <motion.div style={{ rotateY, rotateX, y, scale, transformStyle: 'preserve-3d' }}>
        {children}
      </motion.div>
    </div>
  );
};

/**
 * Interactive 3D tilt card with subtle luxury specular sheen on pointer devices.
 */
interface TiltCard3DProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
}

export const TiltCard3D: React.FC<TiltCard3DProps> = ({
  children,
  className = '',
  maxTilt = 6,
  glare = true,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const [hovered, setHovered] = useState(false);

  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [maxTilt, -maxTilt]), {
    stiffness: 240,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-maxTilt, maxTilt]), {
    stiffness: 240,
    damping: 22,
  });
  const glareBg = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgba(216,168,83,0.18), transparent 62%)`;

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mx.set(px - 0.5);
    my.set(py - 0.5);
    gx.set(px * 100);
    gy.set(py * 100);
  };

  const handleLeave = () => {
    setHovered(false);
    mx.set(0);
    my.set(0);
  };

  return (
    <div style={{ perspective: '1000px' }} className={`h-full ${className}`}>
      <motion.div
        ref={ref}
        onPointerEnter={() => setHovered(true)}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative h-full will-change-transform"
      >
        {children}
        {glare && (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg }}
            animate={{ opacity: hovered ? 1 : 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-0 rounded-[inherit] z-20"
          />
        )}
      </motion.div>
    </div>
  );
};

/**
 * Coastal-cards `.st` sticker overshoot pop (`scale: 0 -> 1`, rotating from `-14deg` into `rotate`).
 */
interface StickerBadgePopProps {
  children: React.ReactNode;
  className?: string;
  rotate?: number;
  delay?: number;
}

export const StickerBadgePop: React.FC<StickerBadgePopProps> = ({
  children,
  className = '',
  rotate = -4,
  delay = 0.08,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5, rotate: -14 }}
      whileInView={{ opacity: 1, scale: 1, rotate }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.55, delay, ease: EASE_BACK }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Smooth count-up animation for stat strings like "150+", "1200+", "₹5,000 Cr+".
 */
export const AnimatedCounter: React.FC<{ value: string; className?: string }> = ({
  value,
  className = '',
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 'some' });
  const match = value.match(/^([^0-9]*)([0-9,]+)(.*)$/);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!inView || !match) return;
    const prefix = match[1] || '';
    const target = parseInt(match[2].replace(/,/g, ''), 10);
    const suffix = match[3] || '';
    const duration = 1200;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const current = Math.round(target * eased);
      setDisplay(`${prefix}${current.toLocaleString('en-IN')}${suffix}`);
      if (p < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
};
