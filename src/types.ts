export type ListingType = 'sale' | 'rent' | 'commercial';

export type PropertyCategory = 'House' | 'Apartment' | 'Plot' | 'Villa' | 'Commercial';

export type PropertyStatus = 'pending_approval' | 'approved' | 'rejected' | 'archived';

export type UserRole = 'user' | 'agent' | 'moderator' | 'admin' | 'super_admin';

export type PermissionKey =
  | 'can_list_properties'
  | 'can_approve_properties'
  | 'can_manage_leads'
  | 'can_manage_content'
  | 'can_manage_users'
  | 'can_manage_settings'
  | 'can_view_audit_logs';

export type PermissionsMap = Record<PermissionKey, boolean>;

export interface PropertySubmitterInfo {
  name: string;
  email: string;
  phone?: string;
  role?: string;
  joinedAt?: string | null;
}

export interface Property {
  id: string;
  dbId?: number;
  slug: string;
  title: string;
  description: string;
  price: number;
  listingType: ListingType;
  category: PropertyCategory;
  location: string;
  address: string;
  city: string;
  state?: string;
  zipCode?: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  lotSize?: string | null;
  yearBuilt?: number | null;
  garage?: number;
  images: string[];
  videos: string[];
  featured?: boolean;
  amenities: string[];
  status: PropertyStatus;
  rejectionReason?: string | null;
  ownerId: string;
  ownerDbId?: number;
  ownerName: string;
  ownerEmail: string;
  ownerPhone?: string;
  ownerPhoto?: string;
  approvedAt?: string | null;
  viewsCount?: number;
  createdAt: string;
  updatedAt?: string;
  submitter?: PropertySubmitterInfo;
  /** Optional catalog marker for offline seed fallbacks */
  catalogVersion?: number;
}

export type ViewingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export interface Viewing {
  id: string;
  dbId?: number;
  propertyId: string;
  propertySlug?: string;
  propertyTitle: string;
  propertyLocation: string;
  propertyImage: string;
  propertyPrice: number;
  propertyOwnerId: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  date: string;
  timeSlot: string;
  notes?: string;
  status: ViewingStatus;
  createdAt: string;
}

export interface UserProfile {
  id?: number;
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  phone?: string;
  authProvider?: 'email' | 'google' | 'both' | 'system';
  role: UserRole;
  permissions: PermissionsMap;
  isActive?: boolean;
  listingCount?: number;
  createdAt?: string | null;
  lastLoginAt?: string | null;
}

export interface PropertyFilterState {
  searchQuery: string;
  category: string; // 'All' | PropertyCategory
  listingType: string; // 'All' | ListingType
  location: string;
  minPrice: number;
  maxPrice: number;
  minBedrooms: number;
  sortBy: 'recommended' | 'price-asc' | 'price-desc' | 'newest';
}

export interface StatItem {
  id: string;
  icon: string;
  value: string;
  label: string;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  headquarters: string;
  phone: string;
  tollFree: string;
  email: string;
  hours: string;
  rera: string;
  founded: number;
  stats: StatItem[];
}

export interface MediaLimits {
  maxImagesPerProperty: number;
  maxImageSizeMb: number;
  maxImageBytes: number;
  webpQuality: number;
  maxImageDimension: number;
  maxVideosPerProperty: number;
  maxUploadedVideosPerProperty: number;
  maxVideoSizeMb: number;
  maxVideoBytes: number;
  serverUploadLimitMb: number;
}

export interface TestimonialItem {
  id: number | string;
  author: string;
  role: string;
  quote: string;
  rating: number;
  avatar: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface AdvisorItem {
  id?: number;
  name: string;
  role: string;
  focus: string;
  experience: string;
  rera: string;
  phone: string;
  email: string;
  photo: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface InsightItem {
  id?: number;
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  content?: string;
  date: string;
  readTime: string;
  image: string;
  sortOrder?: number;
  isPublished?: boolean;
}

export interface FaqItem {
  id?: number;
  q: string;
  a: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface CmsContentBundle {
  testimonials: TestimonialItem[];
  advisors: AdvisorItem[];
  insights: InsightItem[];
  faqs: FaqItem[];
}

export interface BootstrapPayload {
  user: UserProfile | null;
  csrfToken: string;
  googleClientId: string;
  hasSuperAdmin: boolean;
  enableDemoLogin: boolean;
  siteUrl: string;
  mediaLimits: MediaLimits;
  settings: SiteSettings;
  cms: CmsContentBundle;
}

export interface ContactInquiryItem {
  id: number;
  name: string;
  email: string;
  phone: string;
  interest: string;
  message: string;
  sourcePage: string;
  status: 'new' | 'contacted' | 'resolved';
  adminNotes: string;
  createdAt: string;
}

export interface NewsletterSubscriberItem {
  id: number;
  email: string;
  subscribedAt: string;
}

export interface AuditLogItem {
  id: number;
  eventType: string;
  entityType: string;
  entityId: string;
  actorName: string | null;
  actorEmail: string | null;
  summary: string;
  details?: Record<string, unknown> | null;
  emailStatus: 'not_applicable' | 'sent' | 'failed';
  emailRecipient?: string | null;
  emailError?: string | null;
  isRead: boolean;
  ipAddress?: string | null;
  createdAt: string;
}

export interface AdminOverviewData {
  counts: {
    totalProperties: number;
    pendingApprovals: number;
    approvedProperties: number;
    rejectedProperties: number;
    totalPropertyViews: number;
    totalViewings: number;
    pendingViewings: number;
    totalInquiries: number;
    newInquiries: number;
    totalUsers: number;
    subscribers: number;
    unreadAudit: number;
  };
  recentAudit: AuditLogItem[];
  health: {
    phpVersion: string;
    pdoMysql: boolean;
    gdWebp: boolean;
    fileinfo: boolean;
    privateConfigOutsideWebroot: boolean;
    uploadsWritable: boolean;
    googleOAuthConfigured: boolean;
    smtpConfigured: boolean;
    adminNotifyEmail: string;
    mediaLimits: MediaLimits;
  };
}
