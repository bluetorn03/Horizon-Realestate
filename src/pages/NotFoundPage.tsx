import React from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Home, Search, ArrowLeft } from 'lucide-react';
import { EASE_BACK, EASE_OUT, TiltCard3D } from '../components/motion/CoastalMotion';

export const NotFoundPage: React.FC = () => {
  return (
    <section className="min-h-[65vh] flex items-center justify-center px-4 sm:px-8 py-24 bg-stone-50 overflow-hidden">
      <TiltCard3D maxTilt={6} className="w-full max-w-lg">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_BACK }}
          className="text-center bg-white border border-stone-200 rounded-3xl p-10 sm:p-12 shadow-xl"
        >
          <motion.div
            animate={{ y: [-7, 7, -7] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
            className="text-7xl font-bold text-amber-500/40 font-serif-luxury mb-4 select-none"
          >
            404
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: EASE_OUT }}
            className="text-2xl sm:text-3xl font-bold text-slate-950 font-serif-luxury"
          >
            This page has moved on
          </motion.h1>
          <p className="text-sm text-slate-600 mt-3">
            The page you are looking for could not be found. It may have been sold, withdrawn or renamed.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#0b1329] text-white text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-slate-900"
            >
              <Home className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>
            <Link
              to="/properties"
              className="inline-flex items-center gap-2 px-5 py-3 border border-stone-300 text-slate-800 text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-stone-50"
            >
              <Search className="w-4 h-4" />
              <span>Browse Properties</span>
            </Link>
          </div>
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-amber-700 mt-8">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to the homepage</span>
          </Link>
        </motion.div>
      </TiltCard3D>
    </section>
  );
};
