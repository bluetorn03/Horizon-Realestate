import type {
  AdminOverviewData,
  AdvisorItem,
  AuditLogItem,
  BootstrapPayload,
  ContactInquiryItem,
  FaqItem,
  InsightItem,
  NewsletterSubscriberItem,
  PermissionKey,
  PermissionsMap,
  Property,
  SiteSettings,
  TestimonialItem,
  UserProfile,
  UserRole,
  Viewing,
  ViewingStatus,
} from '../types';

let currentCsrfToken = '';

export function setCsrfToken(token: string) {
  if (token) {
    currentCsrfToken = token;
  }
}

export function getCsrfToken(): string {
  return currentCsrfToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function ensureCsrfToken() {
  if (currentCsrfToken) return;
  const boot = await fetch('/api/bootstrap.php', { credentials: 'include' });
  const data = await boot.json().catch(() => ({}));
  if (data?.csrfToken) {
    currentCsrfToken = data.csrfToken;
  }
}

async function apiRequest<T>(url: string, options: RequestInit = {}, retryCsrf = true): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isMutating = method !== 'GET' && method !== 'HEAD';

  if (isMutating && !currentCsrfToken) {
    await ensureCsrfToken();
  }

  const headers = new Headers(options.headers || {});
  if (isMutating && currentCsrfToken) {
    headers.set('X-CSRF-Token', currentCsrfToken);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (res.status === 419 && retryCsrf && isMutating) {
    currentCsrfToken = '';
    await ensureCsrfToken();
    return apiRequest<T>(url, options, false);
  }

  const payload = await res.json().catch(() => ({ ok: false, error: 'Unexpected server response.' }));
  if (payload?.csrfToken) {
    currentCsrfToken = payload.csrfToken;
  }

  if (!res.ok || payload?.ok === false) {
    throw new ApiError(payload?.error || `Request failed (${res.status})`, res.status);
  }

  return payload as T;
}

// ---------- Permissions helpers ----------

export function hasPermission(user: UserProfile | null, permission: PermissionKey): boolean {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  return Boolean(user.permissions?.[permission]);
}

export function hasAdminAccess(user: UserProfile | null): boolean {
  if (!user) return false;
  if (['super_admin', 'admin', 'moderator'].includes(user.role)) return true;
  const adminPerms: PermissionKey[] = [
    'can_approve_properties',
    'can_manage_leads',
    'can_manage_content',
    'can_manage_users',
    'can_manage_settings',
    'can_view_audit_logs',
  ];
  return adminPerms.some((p) => Boolean(user.permissions?.[p]));
}

// ---------- Bootstrap & Auth ----------

export async function fetchBootstrap(): Promise<BootstrapPayload> {
  const data = await apiRequest<BootstrapPayload & { ok: boolean }>('/api/bootstrap.php');
  if (data.csrfToken) {
    currentCsrfToken = data.csrfToken;
  }
  return data;
}

export async function apiLoginWithEmail(email: string, password: string): Promise<UserProfile> {
  const res = await apiRequest<{ user: UserProfile; csrfToken: string }>('/api/auth/login.php', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return res.user;
}

export async function apiRegisterWithEmail(
  email: string,
  password: string,
  displayName: string,
  phone?: string
): Promise<UserProfile> {
  const res = await apiRequest<{ user: UserProfile; csrfToken: string }>('/api/auth/register.php', {
    method: 'POST',
    body: JSON.stringify({ email, password, displayName, phone }),
  });
  return res.user;
}

export async function apiLoginWithGoogle(credential: string): Promise<UserProfile> {
  const res = await apiRequest<{ user: UserProfile; csrfToken: string }>('/api/auth/google.php', {
    method: 'POST',
    body: JSON.stringify({ credential }),
  });
  return res.user;
}

export async function apiSetupInitialAdmin(payload: {
  setupKey: string;
  email: string;
  password: string;
  displayName: string;
}): Promise<UserProfile> {
  const res = await apiRequest<{ user: UserProfile; csrfToken: string }>('/api/auth/setup-admin.php', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function apiLogout(): Promise<void> {
  await apiRequest('/api/auth/logout.php', { method: 'POST', body: JSON.stringify({}) });
}

export async function apiRequestPasswordReset(email: string): Promise<string> {
  const res = await apiRequest<{ message: string }>('/api/auth/forgot-password.php', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return res.message;
}

export async function apiConfirmPasswordReset(token: string, password: string): Promise<UserProfile> {
  const res = await apiRequest<{ user: UserProfile; message: string }>('/api/auth/reset-password.php', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  });
  return res.user;
}

export async function apiUpdateProfile(payload: {
  displayName: string;
  phone?: string;
  photoURL?: string;
  currentPassword?: string;
  newPassword?: string;
}): Promise<UserProfile> {
  const res = await apiRequest<{ user: UserProfile }>('/api/auth/update-profile.php', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.user;
}

// ---------- Properties & Media ----------

export async function fetchAllProperties(): Promise<Property[]> {
  const res = await apiRequest<{ properties: Property[] }>('/api/properties/list.php');
  return res.properties || [];
}

export async function fetchMyProperties(): Promise<Property[]> {
  const res = await apiRequest<{ properties: Property[] }>('/api/properties/my-listings.php');
  return res.properties || [];
}

export async function fetchPropertyByKey(key: string): Promise<Property | null> {
  try {
    const res = await apiRequest<{ property: Property }>(
      `/api/properties/detail.php?key=${encodeURIComponent(key)}`
    );
    return res.property || null;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function createProperty(payload: {
  title: string;
  description: string;
  price: number;
  listingType: Property['listingType'];
  category: Property['category'];
  location: string;
  address: string;
  city: string;
  state?: string;
  zipCode?: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  lotSize?: string;
  yearBuilt?: number;
  garage?: number;
  images: string[];
  videos: string[];
  amenities: string[];
  ownerPhone?: string;
  featured?: boolean;
  autoApprove?: boolean;
}): Promise<{ property: Property; pendingApproval: boolean; emailNotified: boolean; message: string }> {
  return await apiRequest('/api/properties/create.php', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateProperty(
  id: string,
  payload: Partial<Property> & { slug?: string }
): Promise<{ property: Property; emailNotified: boolean }> {
  return await apiRequest('/api/properties/update.php', {
    method: 'POST',
    body: JSON.stringify({ id, ...payload }),
  });
}

export async function deleteProperty(id: string): Promise<void> {
  await apiRequest('/api/properties/delete.php', {
    method: 'POST',
    body: JSON.stringify({ id }),
  });
}

export async function uploadPropertyImages(files: File[]): Promise<string[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append('files[]', file));
  const res = await apiRequest<{ urls: string[] }>('/api/media/upload-image.php', {
    method: 'POST',
    body: formData,
  });
  return res.urls || [];
}

export async function uploadPropertyVideo(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiRequest<{ url: string }>('/api/media/upload-video.php', {
    method: 'POST',
    body: formData,
  });
  return res.url;
}

// ---------- Viewings & Public Inquiries ----------

export async function bookViewing(payload: {
  propertyId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  date: string;
  timeSlot: string;
  notes?: string;
}): Promise<Viewing> {
  const res = await apiRequest<{ viewing: Viewing }>('/api/viewings/book.php', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.viewing;
}

export async function fetchUserAndOwnerViewings(): Promise<{
  userViewings: Viewing[];
  ownerInquiries: Viewing[];
}> {
  return await apiRequest('/api/viewings/list.php');
}

export async function updateViewingStatus(id: string, status: ViewingStatus): Promise<void> {
  await apiRequest('/api/viewings/update-status.php', {
    method: 'POST',
    body: JSON.stringify({ id, status }),
  });
}

export async function deleteViewing(id: string): Promise<void> {
  await apiRequest('/api/viewings/delete.php', {
    method: 'POST',
    body: JSON.stringify({ id }),
  });
}

export async function submitContactInquiry(payload: {
  name: string;
  email: string;
  phone?: string;
  interest: string;
  message?: string;
  sourcePage?: string;
}): Promise<string> {
  const res = await apiRequest<{ message: string }>('/api/inquiries/contact.php', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.message;
}

export async function subscribeNewsletter(email: string): Promise<string> {
  const res = await apiRequest<{ message: string }>('/api/inquiries/newsletter.php', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return res.message;
}

// ---------- Admin APIs ----------

export async function fetchAdminOverview(): Promise<AdminOverviewData> {
  return await apiRequest<AdminOverviewData>('/api/admin/overview.php');
}

export async function fetchAdminProperties(status = 'all'): Promise<Property[]> {
  const res = await apiRequest<{ properties: Property[] }>(
    `/api/admin/properties.php?status=${encodeURIComponent(status)}`
  );
  return res.properties || [];
}

export async function adminPropertyAction(
  id: string,
  action: 'approve' | 'reject' | 'archive' | 'toggle_featured',
  reason?: string
): Promise<{ property: Property; liveUrl?: string; emailSent?: boolean; emailError?: string | null }> {
  return await apiRequest('/api/admin/approve-property.php', {
    method: 'POST',
    body: JSON.stringify({ id, action, reason }),
  });
}

export async function fetchAdminLeads(): Promise<{
  viewings: Viewing[];
  inquiries: ContactInquiryItem[];
  subscribers: NewsletterSubscriberItem[];
}> {
  return await apiRequest('/api/admin/leads.php');
}

export async function adminUpdateInquiry(id: number, status: ContactInquiryItem['status'], adminNotes: string): Promise<void> {
  await apiRequest('/api/admin/leads.php', {
    method: 'POST',
    body: JSON.stringify({ type: 'update_inquiry', id, status, adminNotes }),
  });
}

export async function adminDeleteInquiry(id: number): Promise<void> {
  await apiRequest('/api/admin/leads.php', {
    method: 'POST',
    body: JSON.stringify({ type: 'delete_inquiry', id }),
  });
}

export async function adminDeleteSubscriber(id: number): Promise<void> {
  await apiRequest('/api/admin/leads.php', {
    method: 'POST',
    body: JSON.stringify({ type: 'delete_subscriber', id }),
  });
}

export async function fetchAdminCms(): Promise<{
  testimonials: TestimonialItem[];
  advisors: AdvisorItem[];
  insights: InsightItem[];
  faqs: FaqItem[];
}> {
  return await apiRequest('/api/admin/cms.php');
}

export async function adminSaveCms(
  entity: 'testimonial' | 'advisor' | 'insight' | 'faq',
  data: Record<string, unknown>
): Promise<{ id: number }> {
  return await apiRequest('/api/admin/cms.php', {
    method: 'POST',
    body: JSON.stringify({ entity, action: 'save', data }),
  });
}

export async function adminDeleteCms(
  entity: 'testimonial' | 'advisor' | 'insight' | 'faq',
  id: number
): Promise<void> {
  await apiRequest('/api/admin/cms.php', {
    method: 'POST',
    body: JSON.stringify({ entity, action: 'delete', data: { id } }),
  });
}

export async function fetchAdminUsers(): Promise<UserProfile[]> {
  const res = await apiRequest<{ users: UserProfile[] }>('/api/admin/users.php');
  return res.users || [];
}

export async function adminUpdateUser(payload: {
  uid: string;
  role: UserRole;
  permissions: PermissionsMap;
  isActive: boolean;
}): Promise<UserProfile> {
  const res = await apiRequest<{ user: UserProfile }>('/api/admin/users.php', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function fetchAdminAuditLogs(event = 'all'): Promise<AuditLogItem[]> {
  const res = await apiRequest<{ logs: AuditLogItem[] }>(
    `/api/admin/audit-logs.php?event=${encodeURIComponent(event)}`
  );
  return res.logs || [];
}

export async function markAdminAuditLogsRead(): Promise<void> {
  await apiRequest('/api/admin/audit-logs.php', {
    method: 'POST',
    body: JSON.stringify({ action: 'mark_all_read' }),
  });
}

export async function fetchAdminSettings(): Promise<{
  settings: SiteSettings;
  privateConfigSummary: {
    smtpEnabled: boolean;
    smtpHost: string;
    smtpPort: number;
    smtpFrom: string;
    adminNotifyEmail: string;
    googleClientConfigured: boolean;
  };
}> {
  return await apiRequest('/api/admin/settings.php');
}

export async function saveAdminSettings(settings: SiteSettings): Promise<string> {
  const res = await apiRequest<{ message: string }>('/api/admin/settings.php', {
    method: 'POST',
    body: JSON.stringify({ action: 'save', ...settings }),
  });
  return res.message;
}

export async function sendAdminTestEmail(toEmail: string): Promise<string> {
  const res = await apiRequest<{ message: string }>('/api/admin/settings.php', {
    method: 'POST',
    body: JSON.stringify({ action: 'send_test_email', toEmail }),
  });
  return res.message;
}
