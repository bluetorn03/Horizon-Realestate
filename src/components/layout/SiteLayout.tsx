import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../Navbar';
import { Footer } from '../Footer';
import { PageTransition, ScrollProgressBar } from '../motion/CoastalMotion';

export const SiteLayout: React.FC = () => {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-slate-900 font-sans">
      <ScrollProgressBar />
      <Navbar />
      <main className="flex-grow">
        <PageTransition routeKey={pathname}>
          <Outlet />
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
};
