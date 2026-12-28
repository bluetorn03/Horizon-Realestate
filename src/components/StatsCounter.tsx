import React from 'react';
import { motion } from 'motion/react';
import { Home, Key, Users, Award, type LucideIcon } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { AnimatedCounter, EASE_BACK, EASE_OUT } from './motion/CoastalMotion';

const ICONS: Record<string, LucideIcon> = {
  Home,
  Key,
  Users,
  Award,
};

export const StatsCounter: React.FC = () => {
  const { siteSettings } = useSite();
  const stats = siteSettings.stats || [];

  return (
    <section className="bg-[#0b1329] text-white py-12 px-4 sm:px-8 border-y border-slate-800 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
          {stats.map((stat, idx) => {
            const Icon = ICONS[stat.icon] ?? Home;
            return (
              <motion.div
                key={stat.id}
                id={stat.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE_OUT }}
                className="flex items-center gap-4 group justify-center md:justify-start"
              >
                <motion.div
                  initial={{ scale: 0.6, rotate: -12 }}
                  whileInView={{ scale: 1, rotate: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.55, delay: idx * 0.08 + 0.1, ease: EASE_BACK }}
                  className="w-12 h-12 rounded-full border border-slate-700/80 bg-slate-900/50 flex items-center justify-center shrink-0 group-hover:border-amber-500/80 transition-colors"
                >
                  <Icon className="w-6 h-6 text-slate-300 group-hover:text-amber-400 transition-colors stroke-[1.5]" />
                </motion.div>
                <div>
                  <div className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-serif-luxury">
                    <AnimatedCounter value={stat.value} />
                  </div>
                  <div className="text-xs text-slate-400 font-medium mt-0.5 tracking-wide">
                    {stat.label}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
