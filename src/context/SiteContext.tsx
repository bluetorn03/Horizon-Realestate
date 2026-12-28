import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type {
  AdvisorItem,
  FaqItem,
  InsightItem,
  MediaLimits,
  Property,
  PropertyFilterState,
  SiteSettings,
  TestimonialItem,
} from '../types';
import { deleteProperty, fetchAllProperties, fetchMyProperties } from '../lib/api';
import { MAX_PRICE_FILTER } from '../lib/format';
import { useAuth } from './AuthContext';
import { AGENTS, FAQS, INSIGHTS, SITE, STATS, TESTIMONIALS } from '../data/site';
import { BookViewingModal } from '../components/BookViewingModal';
import { AddEditPropertyModal } from '../components/AddEditPropertyModal';
import { UserDashboardModal } from '../components/UserDashboardModal';
import { AuthModal } from '../components/AuthModal';
import { CheckCircle2, X } from 'lucide-react';

export type DashboardTab = 'listings' | 'viewings' | 'inquiries' | 'favorites';

const DEFAULT_FILTERS: PropertyFilterState = {
  searchQuery: '',
  category: 'All',
  listingType: 'All',
  location: '',
  minPrice: 0,
  maxPrice: MAX_PRICE_FILTER,
  minBedrooms: 0,
  sortBy: 'recommended',
};

const DEFAULT_MEDIA_LIMITS: MediaLimits = {
  maxImagesPerProperty: 10,
  maxImageSizeMb: 5,
  maxImageBytes: 5 * 1024 * 1024,
  webpQuality: 82,
  maxImageDimension: 1920,
  maxVideosPerProperty: 3,
  maxUploadedVideosPerProperty: 2,
  maxVideoSizeMb: 25,
  maxVideoBytes: 25 * 1024 * 1024,
  serverUploadLimitMb: 32,
};

const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: SITE.name,
  tagline: SITE.tagline,
  headquarters: SITE.headquarters,
  phone: SITE.phone,
  tollFree: SITE.tollFree,
  email: SITE.email,
  hours: SITE.hours,
  rera: SITE.rera,
  founded: SITE.founded,
  stats: STATS,
};

interface SiteContextValue {
  properties: Property[];
  myProperties: Property[];
  loading: boolean;
  favorites: string[];
  filters: PropertyFilterState;
  filteredProperties: Property[];
  locationsList: string[];
  siteSettings: SiteSettings;
  mediaLimits: MediaLimits;
  testimonials: TestimonialItem[];
  advisors: AdvisorItem[];
  insights: InsightItem[];
  faqs: FaqItem[];
  refreshProperties: () => Promise<void>;
  isFavorite: (propertyId: string) => boolean;
  toggleFavorite: (propertyId: string) => void;
  handleFilterChange: (filters: Partial<PropertyFilterState>) => void;
  resetFilters: () => void;
  openBookViewing: (property: Property) => void;
  openAddProperty: () => void;
  openEditProperty: (property: Property) => void;
  removeProperty: (property: Property) => void;
  openAuth: () => void;
  openDashboard: (tab?: DashboardTab) => void;
  viewProperty: (property: Property) => void;
}

const SiteContext = createContext<SiteContextValue | undefined>(undefined);

export const SiteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, bootstrap } = useAuth();
  const navigate = useNavigate();

  const [properties, setProperties] = useState<Property[]>([]);
  const [myProperties, setMyProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PropertyFilterState>(DEFAULT_FILTERS);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('horizon_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modals & submission notification state
  const [bookingProperty, setBookingProperty] = useState<Property | null>(null);
  const [propertyToEdit, setPropertyToEdit] = useState<Property | null>(null);
  const [showAddEditModal, setShowAddEditModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showDashboardModal, setShowDashboardModal] = useState(false);
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('listings');
  const [submissionNotice, setSubmissionNotice] = useState<{ title: string; message: string } | null>(null);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAllProperties();
      setProperties(data);
    } catch (err) {
      console.error('Failed to load properties:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMyProperties = useCallback(async () => {
    if (!user) {
      setMyProperties([]);
      return;
    }
    try {
      const mine = await fetchMyProperties();
      setMyProperties(mine);
    } catch (err) {
      console.error('Failed to load owner listings:', err);
    }
  }, [user]);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  useEffect(() => {
    loadMyProperties();
  }, [loadMyProperties]);

  useEffect(() => {
    try {
      localStorage.setItem('horizon_favorites', JSON.stringify(favorites));
    } catch (e) {
      console.error('Failed saving favorites to localStorage:', e);
    }
  }, [favorites]);

  const refreshProperties = useCallback(async () => {
    await Promise.all([loadProperties(), loadMyProperties()]);
  }, [loadProperties, loadMyProperties]);

  const siteSettings = bootstrap?.settings || DEFAULT_SITE_SETTINGS;
  const mediaLimits = bootstrap?.mediaLimits || DEFAULT_MEDIA_LIMITS;
  const testimonials =
    bootstrap?.cms?.testimonials && bootstrap.cms.testimonials.length > 0
      ? bootstrap.cms.testimonials
      : TESTIMONIALS;
  const advisors =
    bootstrap?.cms?.advisors && bootstrap.cms.advisors.length > 0 ? bootstrap.cms.advisors : AGENTS;
  const insights =
    bootstrap?.cms?.insights && bootstrap.cms.insights.length > 0 ? bootstrap.cms.insights : INSIGHTS;
  const faqs = bootstrap?.cms?.faqs && bootstrap.cms.faqs.length > 0 ? bootstrap.cms.faqs : FAQS;

  const locationsList = useMemo(() => {
    const locSet = new Set<string>();
    properties.forEach((p) => {
      if (p.location) locSet.add(p.location);
      else if (p.city) locSet.add(p.city);
    });
    return Array.from(locSet).sort();
  }, [properties]);

  const filteredProperties = useMemo(() => {
    return properties
      .filter((p) => {
        if (filters.searchQuery.trim()) {
          const query = filters.searchQuery.toLowerCase();
          const matches = [
            p.title,
            p.description,
            p.location || '',
            p.city || '',
            p.address || '',
            p.category,
            ...(p.amenities || []),
          ].some((field) => field.toLowerCase().includes(query));
          if (!matches) return false;
        }

        if (filters.category !== 'All') {
          const cat = filters.category.toLowerCase();
          if (p.category.toLowerCase() !== cat) {
            if (!(filters.category === 'House' && p.category === 'Villa')) return false;
          }
        }

        if (filters.listingType !== 'All' && p.listingType.toLowerCase() !== filters.listingType.toLowerCase()) {
          return false;
        }

        if (filters.location) {
          const propLoc = (p.location || p.city || '').toLowerCase();
          if (!propLoc.includes(filters.location.toLowerCase())) return false;
        }

        if (filters.minPrice > 0 && p.price < filters.minPrice) return false;
        if (filters.maxPrice < MAX_PRICE_FILTER && p.price > filters.maxPrice) return false;
        if (filters.minBedrooms > 0 && p.bedrooms < filters.minBedrooms) return false;

        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === 'price-asc') return a.price - b.price;
        if (filters.sortBy === 'price-desc') return b.price - a.price;
        if (filters.sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [properties, filters]);

  const handleFilterChange = (newFilters: Partial<PropertyFilterState>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const toggleFavorite = (propertyId: string) => {
    setFavorites((prev) =>
      prev.includes(propertyId) ? prev.filter((id) => id !== propertyId) : [...prev, propertyId]
    );
  };

  const isFavorite = (propertyId: string) => favorites.includes(propertyId);

  const viewProperty = (property: Property) => {
    setShowDashboardModal(false);
    navigate(property.slug ? `/${property.slug}` : `/properties/${property.id}`);
  };

  const openBookViewing = (property: Property) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    setBookingProperty(property);
  };

  const openAddProperty = () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!user.permissions?.can_list_properties) {
      alert('Your account currently does not have property listing permissions. Please contact support.');
      return;
    }
    setPropertyToEdit(null);
    setShowAddEditModal(true);
  };

  const openEditProperty = (property: Property) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    const isApprover = user.role === 'super_admin' || Boolean(user.permissions?.can_approve_properties);
    if (!isApprover && property.status !== 'approved') {
      alert('Editing is locked until an administrator approves your listing.');
      return;
    }
    setPropertyToEdit(property);
    setShowAddEditModal(true);
  };

  const removeProperty = async (property: Property) => {
    const isApprover = user?.role === 'super_admin' || Boolean(user?.permissions?.can_approve_properties);
    if (!user || (property.ownerId !== user.uid && !isApprover)) return;
    if (!window.confirm(`Are you sure you want to delete "${property.title}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await deleteProperty(property.id);
      setProperties((prev) => prev.filter((p) => p.id !== property.id));
      setMyProperties((prev) => prev.filter((p) => p.id !== property.id));
      if (
        window.location.pathname === `/${property.slug}` ||
        window.location.pathname === `/properties/${property.id}`
      ) {
        navigate('/properties');
      }
    } catch (err: any) {
      console.error('Error deleting property:', err);
      alert(err?.message || 'Failed to delete property listing. Please try again.');
    }
  };

  const handlePropertySaved = (savedProp: Property, isEdit: boolean, pendingApproval?: boolean, message?: string) => {
    setShowAddEditModal(false);
    setPropertyToEdit(null);

    if (pendingApproval) {
      setMyProperties((prev) => [savedProp, ...prev.filter((p) => p.id !== savedProp.id)]);
      setSubmissionNotice({
        title: 'Submitted for Admin Approval',
        message:
          message ||
          'Aapki property admin ke paas approval ke liye pahuch gayi hai. Admin approval ke baad yeh website par live publish ho jayegi aur aapko email confirmation milega.',
      });
      return;
    }

    if (isEdit) {
      setProperties((prev) => prev.map((p) => (p.id === savedProp.id ? savedProp : p)));
      setMyProperties((prev) => prev.map((p) => (p.id === savedProp.id ? savedProp : p)));
      setSubmissionNotice({
        title: 'Property Listing Updated',
        message: 'Changes have been saved and logged in the admin audit trail.',
      });
    } else {
      setProperties((prev) => [savedProp, ...prev]);
      setMyProperties((prev) => [savedProp, ...prev]);
      setSubmissionNotice({
        title: 'Property Published Live',
        message: `Your listing is live at /${savedProp.slug}`,
      });
    }
  };

  const openDashboard = (tab: DashboardTab = 'listings') => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    setDashboardTab(tab);
    setShowDashboardModal(true);
  };

  const value: SiteContextValue = {
    properties,
    myProperties,
    loading,
    favorites,
    filters,
    filteredProperties,
    locationsList,
    siteSettings,
    mediaLimits,
    testimonials,
    advisors,
    insights,
    faqs,
    refreshProperties,
    isFavorite,
    toggleFavorite,
    handleFilterChange,
    resetFilters,
    openBookViewing,
    openAddProperty,
    openEditProperty,
    removeProperty,
    openAuth: () => setShowAuthModal(true),
    openDashboard,
    viewProperty,
  };

  return (
    <SiteContext.Provider value={value}>
      {children}

      {bookingProperty && (
        <BookViewingModal
          property={bookingProperty}
          onClose={() => setBookingProperty(null)}
          onOpenAuth={() => setShowAuthModal(true)}
          onViewingBooked={() => {}}
        />
      )}

      {showAddEditModal && (
        <AddEditPropertyModal
          propertyToEdit={propertyToEdit}
          onClose={() => {
            setShowAddEditModal(false);
            setPropertyToEdit(null);
          }}
          onOpenAuth={() => setShowAuthModal(true)}
          onSuccess={handlePropertySaved}
        />
      )}

      {showDashboardModal && user && (
        <UserDashboardModal
          initialTab={dashboardTab}
          properties={properties}
          myProperties={myProperties}
          favorites={favorites}
          onClose={() => setShowDashboardModal(false)}
          onSelectProperty={viewProperty}
          onEditProperty={(prop) => {
            setShowDashboardModal(false);
            openEditProperty(prop);
          }}
          onDeleteProperty={removeProperty}
          onOpenAddProperty={() => {
            setShowDashboardModal(false);
            openAddProperty();
          }}
          onToggleFavorite={toggleFavorite}
        />
      )}

      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}

      {submissionNotice && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-2xl border border-stone-200 shadow-2xl p-6 text-center space-y-4 relative">
            <button
              onClick={() => setSubmissionNotice(null)}
              className="absolute top-3.5 right-3.5 p-1.5 rounded-full hover:bg-stone-100 text-slate-500"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto ring-8 ring-emerald-50/70">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold font-serif-luxury text-slate-900">{submissionNotice.title}</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{submissionNotice.message}</p>
            <div className="pt-2 flex justify-center gap-2">
              <button
                onClick={() => {
                  setSubmissionNotice(null);
                  openDashboard('listings');
                }}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-slate-800 rounded-lg text-xs font-bold"
              >
                My Listings
              </button>
              <button
                onClick={() => setSubmissionNotice(null)}
                className="px-5 py-2 bg-[#0b1329] hover:bg-slate-900 text-white rounded-lg text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </SiteContext.Provider>
  );
};

export const useSite = () => {
  const context = useContext(SiteContext);
  if (!context) {
    throw new Error('useSite must be used within a SiteProvider');
  }
  return context;
};
