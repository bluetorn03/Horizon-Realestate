import React, { useRef } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Award, BadgePercent, Compass, type LucideIcon } from 'lucide-react';
import { PageHero } from '../components/layout/PageHero';
import { StatsCounter } from '../components/StatsCounter';
import { TestimonialsSection } from '../components/TestimonialsSection';
import {
  EASE_BACK,
  EASE_OUT,
  ParallaxDepthFrame,
  TiltCard3D,
  WordBlurReveal,
} from '../components/motion/CoastalMotion';
import { HorizontalManifesto } from '../components/motion/HorizontalManifesto';
import { SITE, VALUES, MILESTONES } from '../data/site';

const VALUE_ICONS: Record<string, LucideIcon> = { ShieldCheck, Award, BadgePercent, Compass };

export const AboutPage: React.FC = () => {
  const timelineRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start 75%', 'end 65%'],
  });
  const spineScale = useSpring(scrollYProgress, { stiffness: 90, damping: 24, restDelta: 0.001 });

  return (
    <>
      <PageHero
        crumb="About Us"
        eyebrow="ABOUT HORIZON ESTATES"
        title="Building Trust, Delivering Value"
        description="A RERA-registered advisory firm helping families and investors buy, sell and manage exceptional property across India since 2014."
        image="https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=2000&q=85&fm=webp"
      />

      {/* Story with 3D Scroll Yaw Frame */}
      <section className="py-20 sm:py-24 bg-white px-4 sm:px-8 overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <ParallaxDepthFrame yawFrom={-9} yawTo={6} tiltFrom={4} tiltTo={-2}>
            <div className="relative rounded-2xl overflow-hidden shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80&fm=webp"
                alt="Horizon Estates advisory team"
                className="w-full h-[380px] sm:h-[460px] object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
            </div>
          </ParallaxDepthFrame>

          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.6, ease: EASE_OUT }}
          >
            <div className="text-[11px] font-bold tracking-[0.2em] text-amber-700 uppercase mb-2">
              OUR STORY
            </div>
            <WordBlurReveal
              as="h2"
              text="A decade of getting the details right"
              className="text-3xl sm:text-4xl font-bold text-slate-950 font-serif-luxury tracking-tight leading-tight mb-6"
            />
            <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
              <p>
                Horizon Estates was founded in {SITE.founded} with a simple conviction: buying property in India
                should feel as considered as the homes themselves. We began as a small advisory desk in Lower
                Parel, working with a handful of families in South Mumbai.
              </p>
              <p>
                A decade later, we advise clients across eight cities from offices in Mumbai, Bengaluru,
                Gurugram and Dubai. Our approach has not changed — every listing is verified before it is
                shown, every cost is disclosed before it is incurred, and a single senior advisor stays with
                you from the first conversation to registration.
              </p>
              <p>
                We are a {SITE.rera} registered firm, and our legal and escrow team reviews title,
                encumbrance and RERA documentation on every transaction.
              </p>
            </div>

            <div className="mt-8">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 bg-[#0b1329] hover:bg-slate-900 text-white font-bold text-xs uppercase tracking-wider px-6 py-3.5 rounded-md shadow-md transition-all transform hover:-translate-y-0.5"
              >
                <span>SPEAK TO AN ADVISOR</span>
                <ArrowRight className="w-4 h-4 text-amber-400" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20 bg-stone-50 border-y border-stone-200 px-4 sm:px-8 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="text-[11px] font-bold tracking-[0.2em] text-amber-700 uppercase mb-2">
              WHAT WE STAND FOR
            </div>
            <WordBlurReveal
              as="h2"
              text="Our Values"
              className="text-3xl sm:text-4xl font-bold text-slate-950 font-serif-luxury tracking-tight"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((value, idx) => {
              const Icon = VALUE_ICONS[value.icon] ?? ShieldCheck;
              return (
                <motion.div
                  key={value.title}
                  initial={{ opacity: 0, y: 28, rotate: idx % 2 === 0 ? -2.5 : 2.5 }}
                  whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.58, delay: idx * 0.08, ease: EASE_BACK }}
                  className="h-full"
                >
                  <TiltCard3D maxTilt={6}>
                    <div className="bg-white border border-stone-200 rounded-xl p-6 hover:shadow-xl transition-shadow duration-300 h-full">
                      <div className="w-12 h-12 rounded-lg bg-[#0b1329] text-white flex items-center justify-center mb-5">
                        <Icon className="w-6 h-6 stroke-[1.5]" />
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mb-2.5">{value.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{value.desc}</p>
                    </div>
                  </TiltCard3D>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <StatsCounter />

      {/* Milestones with Scroll-Linked Growing Golden Spine */}
      <section className="py-20 bg-white px-4 sm:px-8 overflow-hidden">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="text-[11px] font-bold tracking-[0.2em] text-amber-700 uppercase mb-2">
              OUR JOURNEY
            </div>
            <WordBlurReveal
              as="h2"
              text="Milestones"
              className="text-3xl sm:text-4xl font-bold text-slate-950 font-serif-luxury tracking-tight"
            />
          </div>

          <div ref={timelineRef} className="relative ml-4 sm:ml-6">
            {/* Background track */}
            <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-stone-200" />
            {/* Animated golden spine */}
            <motion.div
              style={{ scaleY: spineScale, transformOrigin: '50% 0%' }}
              className="absolute left-0 top-0 bottom-0 w-[2px] bg-gradient-to-b from-amber-500 via-[#d8a853] to-amber-700"
            />

            <ol className="space-y-12">
              {MILESTONES.map((m, idx) => (
                <motion.li
                  key={m.year}
                  initial={{ opacity: 0, x: idx % 2 === 0 ? 32 : 48, rotateY: -6 }}
                  whileInView={{ opacity: 1, x: 0, rotateY: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.6, delay: 0.06, ease: EASE_OUT }}
                  className="pl-9 relative"
                >
                  <motion.span
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{ duration: 0.5, ease: EASE_BACK }}
                    className="absolute -left-[7px] top-1 w-4 h-4 rounded-full bg-amber-500 ring-4 ring-amber-500/25 shadow-sm"
                  />
                  <div className="text-xs font-bold tracking-widest text-amber-700 uppercase">{m.year}</div>
                  <h3 className="text-base font-bold text-slate-900 mt-1">{m.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1 max-w-2xl">{m.desc}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <HorizontalManifesto
        eyebrow="BUILT ON DILIGENCE"
        heightClass="h-[220vh] md:h-[260vh]"
        tokens={[
          { type: 'muted', text: 'One' },
          { type: 'word', text: 'dedicated advisor' },
          { type: 'sticker', text: 'No Handoffs', bg: '#EFCEBE', rot: -5 },
          { type: 'muted', text: 'from' },
          { type: 'word', text: 'first call' },
          { type: 'spark' },
          { type: 'muted', text: 'to' },
          { type: 'sticker', text: 'Clean Title', bg: '#BAD9E6', rot: 4 },
          { type: 'word', text: 'registration.' },
          { type: 'sticker', text: '1,200+ Families', bg: '#D8A853', rot: -6 },
          { type: 'muted', text: 'across' },
          { type: 'word', text: 'eight Indian cities.' },
        ]}
      />

      <TestimonialsSection />

      {/* CTA */}
      <section className="py-16 bg-[#0b1329] px-4 sm:px-8">
        <div className="max-w-5xl mx-auto text-center">
          <WordBlurReveal
            as="h2"
            text="Ready to find your new horizon?"
            className="text-2xl sm:text-3xl font-bold text-white font-serif-luxury"
          />
          <p className="text-sm text-slate-300 mt-3 max-w-xl mx-auto">
            Tell us what you are looking for and a senior advisor will shortlist verified options within 24 hours.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/properties"
              className="inline-flex items-center gap-2 bg-[#d8a853] hover:bg-[#c9973e] text-slate-950 font-bold text-xs uppercase tracking-wider px-6 py-3.5 rounded-md shadow-lg"
            >
              <span>BROWSE PROPERTIES</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 bg-transparent hover:bg-white/10 text-white font-bold text-xs uppercase tracking-wider px-6 py-3.5 rounded-md border border-white/40"
            >
              <span>CONTACT US</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
};
