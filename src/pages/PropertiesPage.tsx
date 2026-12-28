import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { useSearchParams } from 'react-router-dom';
import { PageHero } from '../components/layout/PageHero';
import { FeaturedProperties } from '../components/FeaturedProperties';
import { useSite } from '../context/SiteContext';
import { formatPropertyPrice } from '../lib/format';
import { EASE_BACK, EASE_OUT } from '../components/motion/CoastalMotion';
import type { PropertyFilterState } from '../types';

const FAN_ANGLES = [-10, -5, 0, 5, 10];
const FAN_Y_OFFSETS = [28, 8, 0, 8, 28];

export const PropertiesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const {
    properties,
    loading,
    favorites,
    filters,
    filteredProperties,
    handleFilterChange,
    resetFilters,
    viewProperty,
    openBookViewing,
    openEditProperty,
    removeProperty,
    openAddProperty,
    toggleFavorite,
  } = useSite();

  // Apply deep-link filters (e.g. /properties?category=Villa)
  useEffect(() => {
    const category = searchParams.get('category');
    const listingType = searchParams.get('listingType');
    const q = searchParams.get('q');
    const next: Partial<PropertyFilterState> = {};
    if (category) next.category = category;
    if (listingType) next.listingType = listingType;
    if (q) next.searchQuery = q;
    if (Object.keys(next).length > 0) handleFilterChange(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const fanCards = properties.slice(0, 5);

  return (
    <>
      <PageHero
        crumb="Properties"
        eyebrow="OUR PORTFOLIO"
        title="Find Your Next Address"
        description="Browse our curated collection of luxury residences, land parcels and commercial assets across India — every listing title-verified and RERA-checked."
        image="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=2000&q=85&fm=webp"
      />

      {/* Coastal-cards inspired Interactive 3D Fan Deck */}
      {!loading && fanCards.length >= 5 && (
        <section className="hidden md:block bg-[#f5f2ed] border-b border-stone-200 pt-12 pb-16 px-4 overflow-hidden">
          <div className="max-w-6xl mx-auto text-center">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
              className="text-[11px] font-bold tracking-[0.24em] text-amber-800 uppercase mb-10"
            >
              Hover to lift · Click to inspect
            </motion.p>
            <div
              className="flex items-center justify-center gap-2.5 lg:gap-4 py-4 px-2"
              style={{ perspective: '1200px' }}
            >
              {fanCards.map((p, i) => (
                <motion.button
                  key={p.id}
                  type="button"
                  onClick={() => viewProperty(p)}
                  initial={{ opacity: 0, y: 90, rotate: FAN_ANGLES[i] * 1.8, scale: 0.9 }}
                  whileInView={{ opacity: 1, y: FAN_Y_OFFSETS[i], rotate: FAN_ANGLES[i], scale: 1 }}
                  whileHover={{ y: -26, rotate: 0, scale: 1.09, zIndex: 30 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.62, delay: i * 0.06, ease: EASE_BACK }}
                  className="relative w-44 lg:w-52 aspect-[3/4] rounded-2xl overflow-hidden shadow-[0_20px_45px_rgba(11,19,41,0.22)] ring-2 ring-white/80 bg-slate-900 text-left cursor-pointer shrink-0 focus:outline-none"
                  style={{ zIndex: i === 2 ? 12 : 10 - Math.abs(i - 2) }}
                >
                  <img
                    src={p.images?.[0]}
                    alt={p.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">
                      {p.category}
                    </div>
                    <div className="text-xs font-bold font-serif-luxury line-clamp-1 mt-0.5">
                      {p.title}
                    </div>
                    <div className="text-[11px] text-white/90 font-semibold mt-0.5">
                      {formatPropertyPrice(p.price, p.listingType)}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>
      )}

      <FeaturedProperties
        eyebrow="ALL LISTINGS"
        title="Explore Our Exclusive Properties"
        properties={filteredProperties}
        loading={loading}
        filters={filters}
        onFilterChange={handleFilterChange}
        onSelectProperty={viewProperty}
        onBookViewing={openBookViewing}
        onEditProperty={openEditProperty}
        onDeleteProperty={removeProperty}
        onOpenAddProperty={openAddProperty}
        favorites={favorites}
        onToggleFavorite={toggleFavorite}
        onResetFilters={resetFilters}
      />
    </>
  );
};
