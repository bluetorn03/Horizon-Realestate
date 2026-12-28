import React from 'react';
import { motion } from 'motion/react';
import { MapPin, BadgePercent, Users, ShieldCheck, type LucideIcon } from 'lucide-react';
import { TRUST_BADGES } from '../data/site';
import { EASE_BACK, EASE_OUT } from './motion/CoastalMotion';

const ICONS: Record<string, LucideIcon> = {
  MapPin,
  BadgePercent,
  Users,
  ShieldCheck,
};

export const TrustBadges: React.FC = () => {
  return (
    <section className="bg-white border-b border-stone-200 py-10 px-4 sm:px-8 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          {TRUST_BADGES.map((item, idx) => {
            const Icon = ICONS[item.icon] ?? MapPin;
            return (
              <motion.div
                key={item.id}
                id={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE_OUT }}
                className="flex items-start gap-4 p-4 rounded-xl hover:bg-stone-50 transition-colors group"
              >
                <motion.div
                  initial={{ scale: 0.5, rotate: -14 }}
                  whileInView={{ scale: 1, rotate: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.55, delay: idx * 0.08 + 0.06, ease: EASE_BACK }}
                  className="w-12 h-12 rounded-full bg-[#0b1329] text-white flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-amber-600 transition-all shadow-md"
                >
                  <Icon className="w-5 h-5 text-white" />
                </motion.div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
