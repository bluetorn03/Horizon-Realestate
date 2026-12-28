import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  MotionValue,
  useMotionTemplate,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowRight, MapPin, ShieldCheck } from 'lucide-react';
import type { Property } from '../../types';
import { formatPropertyPrice } from '../../lib/format';
import { EASE_OUT } from './CoastalMotion';

interface HomeStoryShowcaseProps {
  properties: Property[];
  onSelectProperty: (property: Property) => void;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const inv = (a: number, b: number, v: number) => clamp((v - a) / (b - a), 0, 1);
const eInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eGlide = (t: number) => 1 - Math.pow(1 - t, 3);

// Scatter coordinates reverse-engineered from coastal-cards (fractions of W, H, deg)
const SCAT: [number, number, number][] = [
  [0.10, 0.42, -18],
  [0.22, 0.80, -11],
  [0.78, 0.80, 13],
  [0.37, 0.90, -7],
  [0.90, 0.40, 16],
  [0.63, 0.90, 8],
  [0.94, 0.19, 21],
  [0.06, 0.19, -22],
  [0.84, 0.82, 11],
  [0.18, 0.88, -9],
  [0.50, 0.95, 4],
  [0.80, 0.92, 9],
];

const CARD_GAP = 1.05;

interface StoryCardProps {
  property: Property;
  index: number;
  total: number;
  progress: MotionValue<number>;
  vw: number;
  vh: number;
  cw: number;
  mob: boolean;
  onSelect: (p: Property) => void;
}

const StoryCard: React.FC<StoryCardProps> = ({
  property,
  index,
  total,
  progress,
  vw,
  vh,
  cw,
  mob,
  onSelect,
}) => {
  const ch = cw * 1.32;
  const springCfg = {
    stiffness: 68 + (index % 4) * 10,
    damping: 19,
    mass: 0.9 + (index % 3) * 0.12,
  };

  const gapStep = (R: number) => (2 * Math.asin(Math.min(1, (cw * CARD_GAP) / (2 * R))) * 180) / Math.PI;

  const computePose = (p: number): [number, number, number, number, number] => {
    const pScat = eInOut(inv(0.03, 0.22, p));
    const pPile = eInOut(inv(0.32, 0.46, p));
    const pArc = eGlide(inv(0.46, 0.58, p));
    const pRot = eInOut(inv(0.58, 0.74, p));
    const pOut = inv(0.75, 0.82, p);

    const isHero = index < 6;
    const fanR = mob ? vw * 1.3 : 1220 * (vw / 1440);
    const fanAng = isHero ? (index - 2.5) * gapStep(fanR) : 0;
    const fanRad = (fanAng * Math.PI) / 180;
    const fanPose: [number, number, number, number, number] = isHero
      ? [
          vw * 0.5 + fanR * Math.sin(fanRad),
          vh * (mob ? 0.84 : 0.86) + fanR - fanR * Math.cos(fanRad),
          fanAng,
          1,
          1,
        ]
      : [vw * 0.5, vh * 1.25, 0, 0.85, 0];

    const sc = SCAT[index % SCAT.length];
    const scatPose: [number, number, number, number, number] = [
      sc[0] * vw,
      sc[1] * vh,
      sc[2],
      mob ? 0.9 : 0.95,
      isHero ? 1 : 0,
    ];

    const pilePose: [number, number, number, number, number] = [
      vw * 0.5 + ((index % 3) - 1) * cw * 0.1,
      vh * (mob ? 0.71 : 0.73) + (((index * 7) % 5) - 2) * cw * 0.035,
      (index % 2 ? 1 : -1) * (4 + index * 1.1),
      0.84,
      1,
    ];

    const rotSteps = -pRot * Math.min(3, Math.max(2, total - 6));
    const slot = (((index + rotSteps) % total) + total) % total - (total - 1) / 2;
    const arcR = mob ? vw * 1.15 : 880 * (vw / 1440);
    const arcAng = slot * gapStep(arcR);
    const arcRad = (arcAng * Math.PI) / 180;
    const arcVis = Math.abs(arcAng) < (mob ? 56 : 64) ? 1 : 0;
    const arcPose: [number, number, number, number, number] = [
      vw * 0.5 + arcR * Math.sin(arcRad),
      vh * (mob ? 0.82 : 0.90) + arcR - arcR * Math.cos(arcRad),
      arcAng,
      0.92,
      arcVis,
    ];

    let pose: [number, number, number, number, number] = [
      lerp(fanPose[0], scatPose[0], pScat),
      lerp(fanPose[1], scatPose[1], pScat),
      lerp(fanPose[2], scatPose[2], pScat),
      lerp(fanPose[3], scatPose[3], pScat),
      lerp(fanPose[4], scatPose[4], pScat),
    ];

    if (pPile > 0) {
      pose = [
        lerp(pose[0], pilePose[0], pPile),
        lerp(pose[1], pilePose[1], pPile),
        lerp(pose[2], pilePose[2], pPile),
        lerp(pose[3], pilePose[3], pPile),
        index >= 6 ? Math.max(pose[4], pPile) : lerp(pose[4], pilePose[4], pPile),
      ];
    }

    if (pArc > 0) {
      pose = [
        lerp(pose[0], arcPose[0], pArc),
        lerp(pose[1], arcPose[1], pArc),
        lerp(pose[2], arcPose[2], pArc),
        lerp(pose[3], arcPose[3], pArc),
        pArc >= 0.99 ? arcPose[4] : lerp(pose[4], arcPose[4], pArc),
      ];
    }

    if (pOut > 0) {
      pose[4] = pose[4] * (1 - pOut);
      pose[3] = pose[3] * (1 - pOut * 0.08);
    }

    return pose;
  };

  const x = useSpring(useTransform(progress, (p: number) => computePose(p)[0] - cw / 2), springCfg);
  const y = useSpring(useTransform(progress, (p: number) => computePose(p)[1] - ch / 2), springCfg);
  const rotate = useSpring(useTransform(progress, (p: number) => computePose(p)[2]), springCfg);
  const scale = useSpring(useTransform(progress, (p: number) => computePose(p)[3]), springCfg);
  const opacity = useTransform(progress, (p: number) => computePose(p)[4]);
  const rotateY = useTransform(rotate, [-45, 45], [14, -14]);

  const img =
    property.images?.[0] ||
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80&fm=webp';

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(property)}
      style={{
        width: cw,
        height: ch,
        x,
        y,
        rotate,
        rotateY,
        scale,
        opacity,
        transformPerspective: 1000,
      }}
      className="group absolute left-0 top-0 rounded-2xl overflow-hidden shadow-[0_18px_40px_rgba(11,19,41,0.22)] ring-1 ring-white/40 bg-slate-900 text-left cursor-pointer will-change-transform focus:outline-none focus:ring-2 focus:ring-amber-400"
      aria-label={`View ${property.title}`}
    >
      <img
        src={img}
        alt={property.title}
        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        loading="lazy"
        referrerPolicy="no-referrer"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/15 to-transparent" />
      <div className="absolute top-2.5 left-2.5">
        <span className="inline-block px-2 py-0.5 rounded bg-white/90 backdrop-blur-xs text-[9px] font-bold uppercase tracking-wider text-slate-900">
          {property.category}
        </span>
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
        <p className="text-[11px] font-bold leading-tight line-clamp-1 font-serif-luxury">
          {property.title}
        </p>
        <p className="text-[10px] text-amber-400 font-bold mt-0.5">
          {formatPropertyPrice(property.price, property.listingType)}
        </p>
      </div>
    </motion.button>
  );
};

export const HomeStoryShowcase: React.FC<HomeStoryShowcaseProps> = ({
  properties,
  onSelectProperty,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const [size, setSize] = useState({ w: 1280, h: 800 });
  const [procActive, setProcActive] = useState(false);
  const [skyActive, setSkyActive] = useState(false);

  useEffect(() => {
    const update = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const cards = useMemo(() => properties.slice(0, 12), [properties]);
  const spotlight = cards[0];
  const chipImg =
    cards[2]?.images?.[0] ||
    'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=400&q=80&fm=webp';
  const portalImg =
    cards[0]?.images?.[0] ||
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80&fm=webp';

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    if (p > 0.14 && !procActive) setProcActive(true);
    if (p < 0.10 && procActive) setProcActive(false);
    if (p > 0.84 && !skyActive) setSkyActive(true);
    if (p < 0.72 && skyActive) setSkyActive(false);
  });

  const mob = size.w < 820;
  const cw = mob
    ? Math.min(size.w * 0.34, size.h * 0.21, 148)
    : Math.min((size.w / 1440) * 208, (size.h / 800) * 208, 224);

  // Header intro fades out completely BEFORE process headline enters (zero overlap)
  const introOpacity = useTransform(scrollYProgress, [0, 0.08], [1, 0]);
  const introY = useTransform(scrollYProgress, [0, 0.09], [0, -40]);
  const introVisibility = useTransform(scrollYProgress, (p) => (p < 0.09 ? 'visible' : 'hidden'));

  // Process headline visibility (disjoint from intro and sky portal)
  const procOpacity = useTransform(scrollYProgress, [0.13, 0.20, 0.67, 0.73], [0, 1, 1, 0]);
  const procVisibility = useTransform(scrollYProgress, (p) =>
    p > 0.12 && p < 0.74 ? 'visible' : 'hidden'
  );

  // Sky clip-path portal (reverse-engineered from coastal-cards `.sky`)
  const pSky = useSpring(
    useTransform(scrollYProgress, [0.74, 0.86], [0, 1]),
    { stiffness: 110, damping: 24, restDelta: 0.001 }
  );
  const w0 = mob ? 42 : 20;
  const h0 = mob ? 18 : 24;
  const insX = useTransform(pSky, [0, 1], [(100 - w0) / 2, 0]);
  const insT = useTransform(pSky, [0, 1], [(100 - h0) / 2 - 4, 0]);
  const insB = useTransform(pSky, [0, 1], [(100 - h0) / 2 + 4, 0]);
  const portalRadius = useTransform(pSky, [0, 1], [20, 0]);
  const portalClip = useMotionTemplate`inset(${insT}% ${insX}% ${insB}% ${insX}% round ${portalRadius}px)`;
  const portalScale = useTransform(pSky, [0, 1], [1.18, 1]);
  const portalVisibility = useTransform(scrollYProgress, (p) => (p > 0.72 ? 'visible' : 'hidden'));

  // 3D Yaw floating architectural card inside portal
  const cardYaw = useSpring(
    useTransform(scrollYProgress, [0.85, 0.98], [-11, 11]),
    { stiffness: 90, damping: 20 }
  );
  const cardScale = useTransform(scrollYProgress, [0.76, 0.88, 0.97, 1], [0.68, 1, 1.04, 1.1]);

  if (cards.length === 0) return null;

  // Graceful accessible fallback for reduced motion
  if (reducedMotion) {
    return (
      <section className="py-16 bg-[#f5f2ed] border-b border-stone-200 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto text-center space-y-6">
          <div className="text-[11px] font-bold tracking-[0.22em] text-amber-700 uppercase">
            CURATED COLLECTION
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold font-serif-luxury text-slate-950">
            From Worli Sea Face to Coastal Goa
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
            {cards.slice(0, 4).map((p) => (
              <button
                key={p.id}
                onClick={() => onSelectProperty(p)}
                className="relative aspect-[3/4] rounded-2xl overflow-hidden shadow-md text-left"
              >
                <img src={p.images?.[0]} alt={p.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <div className="text-xs font-bold font-serif-luxury line-clamp-1">{p.title}</div>
                  <div className="text-[11px] text-amber-400 font-bold">{formatPropertyPrice(p.price, p.listingType)}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const procWords = ['From', 'shoreline', 'estates', 'to', 'skyline', 'icons'];

  return (
    <section
      ref={containerRef}
      aria-label="Interactive 3D Portfolio Showcase"
      className="relative h-[320vh] md:h-[420vh] bg-[#f5f2ed] border-b border-stone-200"
    >
      <div className="sticky top-0 h-screen overflow-hidden bg-[#f5f2ed]">
        {/* Phase 0 Intro Title */}
        <motion.div
          style={{ opacity: introOpacity, y: introY, visibility: introVisibility }}
          className="absolute inset-x-0 top-[10%] sm:top-[12%] z-10 text-center px-4 pointer-events-none"
        >
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="w-2 h-2 rounded-full bg-amber-600 ring-4 ring-amber-500/20" />
            <span className="text-[11px] font-bold tracking-[0.25em] text-amber-800 uppercase">
              SIGNATURE PORTFOLIO · SCROLL TO EXPLORE
            </span>
          </div>
          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-bold font-serif-luxury tracking-tight text-slate-950">
            Residences in <span className="text-amber-700 italic">Motion</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-3 max-w-md mx-auto">
            Scroll gently through our curated deck of RERA-verified luxury homes, sea-facing penthouses, and trophy land parcels.
          </p>
        </motion.div>

        {/* Phase 2 Process Word-Blur Reveal (matching coastal-cards `.proc`) */}
        <motion.div
          style={{ opacity: procOpacity, visibility: procVisibility }}
          className="absolute inset-x-0 top-[6%] sm:top-[8%] z-25 text-center px-4 pointer-events-none"
        >
          <h3 className="text-2xl sm:text-4xl lg:text-[2.9rem] font-bold font-serif-luxury leading-[1.16] tracking-tight text-slate-950 max-w-3xl mx-auto">
            {procWords.slice(0, 2).map((w, i) => (
              <motion.span
                key={w}
                initial={false}
                animate={procActive ? { opacity: 1, y: 0, filter: 'blur(0px)' } : { opacity: 0, y: 14, filter: 'blur(6px)' }}
                transition={{ duration: 0.55, delay: i * 0.09, ease: EASE_OUT }}
                className={`inline-block mr-2.5 ${i === 0 ? 'text-slate-400 font-normal' : ''}`}
              >
                {w}
              </motion.span>
            ))}
            <motion.span
              initial={false}
              animate={procActive ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.7 }}
              transition={{ duration: 0.5, delay: 0.2, ease: EASE_OUT }}
              className="inline-block w-[1.15em] h-[0.9em] rounded-lg align-middle mx-1.5 bg-cover bg-center shadow-md ring-1 ring-white/60"
              style={{ backgroundImage: `url("${chipImg}")` }}
            />
            {procWords.slice(2).map((w, i) => (
              <motion.span
                key={w}
                initial={false}
                animate={procActive ? { opacity: 1, y: 0, filter: 'blur(0px)' } : { opacity: 0, y: 14, filter: 'blur(6px)' }}
                transition={{ duration: 0.55, delay: (i + 3) * 0.09, ease: EASE_OUT }}
                className={`inline-block mr-2.5 ${w === 'to' ? 'text-slate-400 font-normal' : w === 'icons' ? 'text-amber-700' : ''}`}
              >
                {w}
              </motion.span>
            ))}
          </h3>
          <motion.p
            initial={false}
            animate={procActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.55, delay: 0.55, ease: EASE_OUT }}
            className="text-xs sm:text-sm text-slate-600 mt-3 max-w-md mx-auto"
          >
            Every address title-verified, benchmarked against real transactions, and privately presented.
          </motion.p>
          <motion.div
            initial={false}
            animate={procActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.5, delay: 0.68, ease: EASE_OUT }}
            className="mt-4 pointer-events-auto"
          >
            <Link
              to="/properties"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0b1329] hover:bg-slate-900 text-white text-xs font-bold uppercase tracking-wider shadow-md transition-transform hover:-translate-y-0.5"
            >
              <span>View All Listings</span>
              <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
            </Link>
          </motion.div>
        </motion.div>

        {/* 12-Card 4-Phase Choreography Layer */}
        <div className="absolute inset-0 z-20 pointer-events-none [&>button]:pointer-events-auto">
          {cards.map((property, index) => (
            <StoryCard
              key={property.id}
              property={property}
              index={index}
              total={cards.length}
              progress={scrollYProgress}
              vw={size.w}
              vh={size.h}
              cw={cw}
              mob={mob}
              onSelect={onSelectProperty}
            />
          ))}
        </div>

        {/* Phase 5 Clip-Path Inset Portal + 3D Architectural Yaw Showcase */}
        <motion.div
          style={{
            clipPath: portalClip,
            visibility: portalVisibility,
          }}
          className="absolute inset-0 z-30 overflow-hidden bg-[#0b1329]"
        >
          <motion.img
            src={portalImg}
            alt={spotlight?.title || 'Horizon Signature Residence'}
            style={{ scale: portalScale }}
            className="w-full h-full object-cover brightness-[0.55]"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b1329]/90 via-[#0b1329]/30 to-[#0b1329]/55" />

          {/* Corner Typography (matching coastal-cards `.sky .t1 / .t2`) */}
          <div className="absolute top-20 sm:top-24 left-6 sm:left-12 z-10 max-w-xs">
            <motion.p
              initial={false}
              animate={skyActive ? { opacity: 1, y: 0, filter: 'blur(0px)' } : { opacity: 0, y: 12, filter: 'blur(6px)' }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
              className="text-xl sm:text-3xl font-bold font-serif-luxury text-white leading-tight"
            >
              <span className="text-slate-300 font-normal">Not just </span>
              listings
            </motion.p>
          </div>

          <div className="absolute bottom-10 sm:bottom-14 right-6 sm:right-12 z-10 text-right max-w-xs">
            <motion.p
              initial={false}
              animate={skyActive ? { opacity: 1, y: 0, filter: 'blur(0px)' } : { opacity: 0, y: 12, filter: 'blur(6px)' }}
              transition={{ duration: 0.6, delay: 0.2, ease: EASE_OUT }}
              className="text-xl sm:text-3xl font-bold font-serif-luxury text-white leading-tight"
            >
              <span className="text-slate-300 font-normal">Signature </span>
              <span className="text-[#d8a853]">addresses</span>
            </motion.p>
          </div>

          {/* Center 3D Yaw + Continuous Ambient Sine-Bob Showcase Card */}
          {spotlight && (
            <div
              style={{ perspective: '950px' }}
              className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none"
            >
              <motion.div
                style={{ rotateY: cardYaw, scale: cardScale, transformStyle: 'preserve-3d' }}
                className="pointer-events-auto"
              >
                <motion.div
                  animate={{ y: [-6, 6, -6] }}
                  transition={{ duration: 3.9, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-[min(86vw,420px)] bg-white/10 backdrop-blur-xl border border-white/25 rounded-3xl p-6 sm:p-7 text-white shadow-[0_30px_80px_rgba(0,0,0,0.45)]"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Flagship Estate</span>
                    </span>
                    <span className="text-[11px] text-slate-300 font-medium">{spotlight.category}</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold font-serif-luxury leading-tight">
                    {spotlight.title}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-200 mt-2">
                    <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{spotlight.location || spotlight.city}</span>
                  </div>
                  <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-300 block">Guide Price</span>
                      <span className="text-xl font-bold text-[#d8a853]">
                        {formatPropertyPrice(spotlight.price, spotlight.listingType)}
                      </span>
                    </div>
                    <button
                      onClick={() => onSelectProperty(spotlight)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#d8a853] hover:bg-[#c9973e] text-slate-950 text-xs font-bold uppercase tracking-wider shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer"
                    >
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
};
