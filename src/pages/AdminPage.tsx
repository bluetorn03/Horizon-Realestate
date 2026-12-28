import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  Building2,
  CalendarCheck,
  Mail,
  FileEdit,
  Users,
  ShieldAlert,
  Settings,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Star,
  Edit,
  Trash2,
  ExternalLink,
  Download,
  Send,
  Menu,
  X,
  Plus,
  KeyRound,
  AlertCircle,
  Check,
  Copy,
  UserCheck,
  Video,
  Activity,
} from 'lucide-react';
import type {
  AdminOverviewData,
  AuditLogItem,
  ContactInquiryItem,
  NewsletterSubscriberItem,
  Property,
  SiteSettings,
  Viewing,
  ViewingStatus,
} from '../types';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import {
  adminDeleteInquiry,
  adminDeleteSubscriber,
  adminPropertyAction,
  adminUpdateInquiry,
  fetchAdminAuditLogs,
  fetchAdminLeads,
  fetchAdminOverview,
  fetchAdminProperties,
  fetchAdminSettings,
  hasAdminAccess,
  hasPermission,
  markAdminAuditLogsRead,
  saveAdminSettings,
  sendAdminTestEmail,
  updateViewingStatus,
} from '../lib/api';
import { formatPropertyPrice } from '../lib/format';
import { AdminCmsPanel } from '../components/admin/AdminCmsPanel';
import { AdminUsersPanel } from '../components/admin/AdminUsersPanel';

type AdminTab =
  | 'overview'
  | 'approvals'
  | 'properties'
  | 'leads'
  | 'contacts'
  | 'cms'
  | 'users'
  | 'audit'
  | 'settings';

export const AdminPage: React.FC = () => {
  const {
    user,
    loading: authLoading,
    hasSuperAdmin,
    refreshBootstrap,
    setupInitialAdmin,
    updateProfile,
    logout,
  } = useAuth();
  const { openAuth, openAddProperty, openEditProperty, removeProperty, refreshProperties } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as AdminTab) || 'overview';
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Initial Super Admin Bootstrap state
  const [setupForm, setSetupForm] = useState({
    displayName: '',
    email: '',
    password: '',
    setupKey: '',
  });
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  // Dashboard state
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [adminProperties, setAdminProperties] = useState<Property[]>([]);
  const [propStatusFilter, setPropStatusFilter] = useState<string>('pending_approval');
  const [rejectTarget, setRejectTarget] = useState<Property | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [viewings, setViewings] = useState<Viewing[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiryItem[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriberItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [auditFilter, setAuditFilter] = useState('all');

  const [settingsForm, setSettingsForm] = useState<SiteSettings | null>(null);
  const [privateSummary, setPrivateSummary] = useState<{
    smtpEnabled: boolean;
    smtpHost: string;
    smtpPort: number;
    smtpFrom: string;
    adminNotifyEmail: string;
    googleClientConfigured: boolean;
  } | null>(null);

  const [profileForm, setProfileForm] = useState({
    displayName: user?.displayName || '',
    phone: user?.phone || '',
    currentPassword: '',
    newPassword: '',
  });
  const [testEmailAddr, setTestEmailAddr] = useState('');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const paramTab = searchParams.get('tab') as AdminTab | null;
    if (paramTab && paramTab !== activeTab) {
      setActiveTab(paramTab);
    }
  }, [searchParams, activeTab]);

  useEffect(() => {
    if (user) {
      setProfileForm((prev) => ({
        ...prev,
        displayName: user.displayName || '',
        phone: user.phone || '',
      }));
    }
  }, [user]);

  const switchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
    setMobileNavOpen(false);
  };

  const loadOverview = useCallback(async () => {
    if (!user || !hasAdminAccess(user)) return;
    try {
      const data = await fetchAdminOverview();
      setOverview(data);
    } catch (err) {
      console.error('Overview load failed:', err);
    }
  }, [user]);

  const loadProperties = useCallback(async (status = propStatusFilter) => {
    if (!user || !hasPermission(user, 'can_approve_properties')) return;
    try {
      const items = await fetchAdminProperties(status);
      setAdminProperties(items);
    } catch (err) {
      console.error('Admin properties load failed:', err);
    }
  }, [user, propStatusFilter]);

  const loadLeads = useCallback(async () => {
    if (!user || !hasPermission(user, 'can_manage_leads')) return;
    try {
      const res = await fetchAdminLeads();
      setViewings(res.viewings || []);
      setInquiries(res.inquiries || []);
      setSubscribers(res.subscribers || []);
    } catch (err) {
      console.error('Leads load failed:', err);
    }
  }, [user]);

  const loadAudit = useCallback(async (filter = auditFilter) => {
    if (!user || !hasPermission(user, 'can_view_audit_logs')) return;
    try {
      const logs = await fetchAdminAuditLogs(filter);
      setAuditLogs(logs);
    } catch (err) {
      console.error('Audit logs load failed:', err);
    }
  }, [user, auditFilter]);

  const loadSettings = useCallback(async () => {
    if (!user || !hasPermission(user, 'can_manage_settings')) return;
    try {
      const res = await fetchAdminSettings();
      setSettingsForm(res.settings);
      setPrivateSummary(res.privateConfigSummary);
      setTestEmailAddr(res.privateConfigSummary.adminNotifyEmail || user.email);
    } catch (err) {
      console.error('Admin settings load failed:', err);
    }
  }, [user]);

  useEffect(() => {
    if (!user || !hasAdminAccess(user)) return;
    loadOverview();
  }, [user, loadOverview]);

  useEffect(() => {
    if (!user || !hasAdminAccess(user)) return;
    if (activeTab === 'approvals') loadProperties(propStatusFilter);
    if (activeTab === 'properties') loadProperties('all');
    if (activeTab === 'leads' || activeTab === 'contacts') loadLeads();
    if (activeTab === 'audit') loadAudit(auditFilter);
    if (activeTab === 'settings') loadSettings();
  }, [activeTab, user, propStatusFilter, auditFilter, loadProperties, loadLeads, loadAudit, loadSettings]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 6500);
  };

  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);
    setSetupLoading(true);
    try {
      await setupInitialAdmin(setupForm);
      showToast('ok', 'Super Admin initialized! Welcome to Horizon Estates Admin Console.');
    } catch (err: any) {
      setSetupError(err?.message || 'Admin setup failed.');
    } finally {
      setSetupLoading(false);
    }
  };

  const handleApproveProperty = async (prop: Property) => {
    setBusyId(prop.id);
    try {
      const res = await adminPropertyAction(prop.id, 'approve');
      await Promise.all([loadOverview(), loadProperties(activeTab === 'properties' ? 'all' : propStatusFilter), refreshProperties()]);
      showToast(
        'ok',
        res.emailSent
          ? `Approved "${prop.title}" live at /${res.property.slug} — Congratulations email sent to ${prop.ownerEmail}!`
          : `Approved "${prop.title}" live at /${res.property.slug} (Email note: ${res.emailError || 'SMTP disabled/unconfigured'}).`
      );
    } catch (err: any) {
      showToast('err', err?.message || 'Failed approving property.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await adminPropertyAction(rejectTarget.id, 'reject', rejectReason);
      setRejectTarget(null);
      setRejectReason('');
      await Promise.all([loadOverview(), loadProperties(activeTab === 'properties' ? 'all' : propStatusFilter), refreshProperties()]);
      showToast('ok', `Listing "${rejectTarget.title}" rejected and owner feedback recorded.`);
    } catch (err: any) {
      showToast('err', err?.message || 'Failed rejecting property.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (prop: Property) => {
    setBusyId(prop.id);
    try {
      await adminPropertyAction(prop.id, 'toggle_featured');
      await Promise.all([loadProperties(activeTab === 'properties' ? 'all' : propStatusFilter), refreshProperties()]);
    } catch (err: any) {
      showToast('err', err?.message || 'Failed toggling featured status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleViewingStatus = async (viewingId: string, status: ViewingStatus) => {
    try {
      await updateViewingStatus(viewingId, status);
      setViewings((prev) => prev.map((v) => (v.id === viewingId ? { ...v, status } : v)));
      showToast('ok', `Viewing updated to "${status}".`);
    } catch (err: any) {
      showToast('err', err?.message || 'Failed updating viewing status.');
    }
  };

  const handleInquiryUpdate = async (inq: ContactInquiryItem, status: ContactInquiryItem['status'], notes: string) => {
    try {
      await adminUpdateInquiry(inq.id, status, notes);
      setInquiries((prev) => prev.map((x) => (x.id === inq.id ? { ...x, status, adminNotes: notes } : x)));
      showToast('ok', `Lead #${inq.id} marked as ${status}.`);
      loadOverview();
    } catch (err: any) {
      showToast('err', err?.message || 'Failed updating inquiry.');
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile(profileForm);
      setProfileForm((p) => ({ ...p, currentPassword: '', newPassword: '' }));
      showToast('ok', 'Your admin profile was updated cleanly.');
    } catch (err: any) {
      showToast('err', err?.message || 'Failed updating profile.');
    }
  };

  const handleSettingsSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    try {
      const msg = await saveAdminSettings(settingsForm);
      await refreshBootstrap();
      showToast('ok', msg);
    } catch (err: any) {
      showToast('err', err?.message || 'Failed saving site settings.');
    }
  };

  const handleSendTestEmail = async () => {
    try {
      const msg = await sendAdminTestEmail(testEmailAddr);
      showToast('ok', msg);
      loadAudit();
    } catch (err: any) {
      showToast('err', err?.message || 'SMTP test email failed.');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#070d1d] flex items-center justify-center text-white text-xs">
        Loading Admin Console...
      </div>
    );
  }

  // 1. Initial First-Time Super Admin Bootstrap Gate
  if (!hasSuperAdmin && (!user || !hasAdminAccess(user))) {
    return (
      <div className="min-h-screen bg-[#070d1d] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl overflow-hidden border border-stone-200">
          <div className="bg-[#0b1329] p-6 text-white border-b-2 border-amber-500">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
              First-Time Installation
            </div>
            <h1 className="text-xl font-bold font-serif-luxury mt-1">
              Initialize Super Admin Account
            </h1>
            <p className="text-xs text-slate-300 mt-1.5">
              Enter your Setup Key from <code className="text-amber-300">horizon-private/config.php</code> (or click Sign In with your Google Admin email).
            </p>
          </div>

          <form onSubmit={handleSetupAdmin} className="p-6 space-y-3.5">
            {setupError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                {setupError}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={setupForm.displayName}
                onChange={(e) => setSetupForm({ ...setupForm, displayName: e.target.value })}
                placeholder="e.g. Rajesh Khanna"
                className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">Admin Email *</label>
              <input
                type="email"
                required
                value={setupForm.email}
                onChange={(e) => setSetupForm({ ...setupForm, email: e.target.value })}
                placeholder="admin@yourdomain.com"
                className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">Admin Password (8+ chars) *</label>
              <input
                type="password"
                required
                minLength={8}
                value={setupForm.password}
                onChange={(e) => setSetupForm({ ...setupForm, password: e.target.value })}
                placeholder="Create a strong password"
                className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">Private Config Setup Key *</label>
              <input
                type="password"
                required
                value={setupForm.setupKey}
                onChange={(e) => setSetupForm({ ...setupForm, setupKey: e.target.value })}
                placeholder="Matches admin.setup_key in config.php"
                className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={setupLoading}
              className="w-full bg-[#0b1329] hover:bg-slate-900 text-white font-bold text-xs uppercase tracking-wider py-2.5 rounded-lg"
            >
              {setupLoading ? 'Initializing...' : 'Create Super Admin Account'}
            </button>

            <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
              <Link to="/" className="text-slate-500 hover:text-slate-900">&larr; Website</Link>
              <button type="button" onClick={openAuth} className="font-semibold text-amber-700 hover:underline">
                Use Google Sign-In Instead
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Sign-In Gate
  if (!user) {
    return (
      <div className="min-h-screen bg-[#070d1d] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 text-center shadow-2xl space-y-4">
          <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <KeyRound className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold font-serif-luxury text-slate-900">Admin Console Sign In</h1>
          <p className="text-xs text-slate-600">
            Sign in with an administrator or authorized moderator account to manage listings, leads, CMS content, and approvals.
          </p>
          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={openAuth}
              className="w-full py-2.5 bg-[#0b1329] hover:bg-slate-900 text-white text-xs font-bold uppercase tracking-wider rounded-lg"
            >
              Sign In Now
            </button>
            <Link to="/" className="text-xs font-semibold text-slate-500 hover:text-slate-900 py-1.5">
              &larr; Return to Main Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Insufficient Permissions Gate
  if (!hasAdminAccess(user)) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 text-center border border-stone-200 shadow-lg space-y-4">
          <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold font-serif-luxury text-slate-900">Admin Permission Required</h1>
          <p className="text-xs text-slate-600">
            Signed in as <strong>{user.email}</strong> (role: <code>{user.role}</code>). Your account does not have admin dashboard access.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/" className="px-5 py-2.5 bg-[#0b1329] text-white text-xs font-bold rounded-lg">
              Go to Homepage
            </Link>
            <button onClick={() => logout()} className="px-4 py-2.5 bg-stone-100 text-slate-700 text-xs font-bold rounded-lg">
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ElementType; visible: boolean; badge?: number }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, visible: true },
    {
      id: 'approvals',
      label: 'Approvals Queue',
      icon: Clock,
      visible: hasPermission(user, 'can_approve_properties'),
      badge: overview?.counts.pendingApprovals || 0,
    },
    {
      id: 'properties',
      label: 'All Properties',
      icon: Building2,
      visible: hasPermission(user, 'can_approve_properties'),
    },
    {
      id: 'leads',
      label: 'Viewing Leads',
      icon: CalendarCheck,
      visible: hasPermission(user, 'can_manage_leads'),
      badge: overview?.counts.pendingViewings || 0,
    },
    {
      id: 'contacts',
      label: 'Contacts & Mailing',
      icon: Mail,
      visible: hasPermission(user, 'can_manage_leads'),
      badge: overview?.counts.newInquiries || 0,
    },
    {
      id: 'cms',
      label: 'Website CMS',
      icon: FileEdit,
      visible: hasPermission(user, 'can_manage_content'),
    },
    {
      id: 'users',
      label: 'Users & Permissions',
      icon: Users,
      visible: hasPermission(user, 'can_manage_users'),
    },
    {
      id: 'audit',
      label: 'Audit & Email Logs',
      icon: Activity,
      visible: hasPermission(user, 'can_view_audit_logs'),
      badge: overview?.counts.unreadAudit || 0,
    },
    {
      id: 'settings',
      label: 'Profile & Settings',
      icon: Settings,
      visible: true,
    },
  ];

  const visibleNav = navItems.filter((n) => n.visible);

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0b1329] text-slate-300 flex flex-col border-r border-slate-800 transform transition-transform lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <span className="font-brand font-bold text-base tracking-wider text-white block">HORIZON</span>
            <span className="text-[10px] tracking-[0.2em] text-amber-400 font-bold uppercase">Admin Control</span>
          </div>
          <button onClick={() => setMobileNavOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => switchTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      active ? 'bg-slate-950 text-amber-400' : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center font-bold text-xs">
              {user.displayName?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{user.displayName}</div>
              <div className="text-[10px] text-amber-400 uppercase font-bold">{user.role.replace('_', ' ')}</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/"
              className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-white"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Site</span>
            </Link>
            <button
              onClick={() => logout()}
              className="py-1.5 rounded bg-rose-950/60 hover:bg-rose-900 text-[11px] font-semibold text-rose-200"
            >
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-stone-200 px-4 sm:px-8 py-4 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-stone-200 text-slate-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 font-serif-luxury capitalize">
                {visibleNav.find((n) => n.id === activeTab)?.label || 'Admin Dashboard'}
              </h1>
              <p className="text-[11px] text-slate-500">Live MySQL &amp; Hostinger Production Console</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasPermission(user, 'can_list_properties') && (
              <button
                onClick={openAddProperty}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0b1329] hover:bg-slate-900 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Add Property</span>
              </button>
            )}
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-slate-700"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View Site</span>
            </Link>
          </div>
        </header>

        <main className="p-4 sm:p-8 flex-1 space-y-6 max-w-7xl w-full mx-auto">
          {toast && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
                toast.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <span className="flex items-center gap-2">
                {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                {toast.text}
              </span>
              <button onClick={() => setToast(null)}><X className="w-4 h-4" /></button>
            </div>
          )}

          {/* 1. OVERVIEW TAB */}
          {activeTab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs">
                  <div className="text-[11px] font-bold uppercase text-amber-700">Pending Approvals</div>
                  <div className="text-3xl font-bold text-slate-900 mt-1 font-serif-luxury">{overview.counts.pendingApprovals}</div>
                  <button onClick={() => switchTab('approvals')} className="text-xs font-semibold text-amber-700 hover:underline mt-2 inline-block">
                    Review Queue &rarr;
                  </button>
                </div>

                <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Live Properties</div>
                  <div className="text-3xl font-bold text-slate-900 mt-1 font-serif-luxury">{overview.counts.approvedProperties}</div>
                  <div className="text-xs text-slate-500 mt-2">{overview.counts.totalPropertyViews} total views</div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Viewing &amp; Contact Leads</div>
                  <div className="text-3xl font-bold text-slate-900 mt-1 font-serif-luxury">
                    {overview.counts.totalViewings + overview.counts.totalInquiries}
                  </div>
                  <div className="text-xs text-emerald-700 font-semibold mt-2">
                    {overview.counts.newInquiries} new contacts &bull; {overview.counts.pendingViewings} pending viewings
                  </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Registered Users</div>
                  <div className="text-3xl font-bold text-slate-900 mt-1 font-serif-luxury">{overview.counts.totalUsers}</div>
                  <div className="text-xs text-slate-500 mt-2">{overview.counts.subscribers} newsletter subscribers</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Server Health Widget */}
                <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-3">
                  <h2 className="text-sm font-bold text-slate-900">Server &amp; Security Health Checks</h2>
                  <div className="space-y-2 text-xs">
                    {[
                      { label: `PHP Runtime (${overview.health.phpVersion}) + MySQL PDO`, ok: overview.health.pdoMysql },
                      { label: 'PHP GD WebP Auto-Conversion Engine', ok: overview.health.gdWebp },
                      { label: 'Private config.php Protected Outside public_html/', ok: overview.health.privateConfigOutsideWebroot },
                      { label: 'Uploads Directories Writable (/uploads/properties & videos)', ok: overview.health.uploadsWritable },
                      { label: 'SMTP Mail Credentials Configured', ok: overview.health.smtpConfigured },
                      { label: 'Google Sign-In Web Client ID Configured', ok: overview.health.googleOAuthConfigured },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between py-1.5 border-b border-stone-100 last:border-b-0">
                        <span className="text-slate-700">{row.label}</span>
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                            row.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {row.ok ? 'Ready' : 'Action Needed'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Audit Trail */}
                <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">Recent Admin Notifications &amp; Events</h2>
                    {hasPermission(user, 'can_view_audit_logs') && (
                      <button onClick={() => switchTab('audit')} className="text-xs font-bold text-amber-700 hover:underline">
                        Full Audit &rarr;
                      </button>
                    )}
                  </div>
                  {overview.recentAudit.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">No recent events logged yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {overview.recentAudit.slice(0, 6).map((evt) => (
                        <div key={evt.id} className="p-2.5 rounded-lg bg-stone-50 border border-stone-100 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 truncate">{evt.summary}</span>
                            {evt.emailStatus !== 'not_applicable' && (
                              <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                evt.emailStatus === 'sent' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                Mail {evt.emailStatus}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {evt.eventType} &bull; {new Date(evt.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. APPROVALS QUEUE */}
          {activeTab === 'approvals' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-stone-200">
                  {[
                    ['pending_approval', 'Pending Approval'],
                    ['approved', 'Approved'],
                    ['rejected', 'Rejected'],
                    ['all', 'All'],
                  ].map(([val, lbl]) => (
                    <button
                      key={val}
                      onClick={() => setPropStatusFilter(val)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        propStatusFilter === val ? 'bg-[#0b1329] text-white' : 'text-slate-600 hover:bg-stone-100'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {adminProperties.length === 0 ? (
                <div className="bg-white rounded-xl border border-stone-200 p-12 text-center text-xs text-slate-500">
                  No properties found in this status queue.
                </div>
              ) : (
                <div className="space-y-4">
                  {adminProperties.map((prop) => (
                    <div key={prop.id} className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-4">
                      <div className="flex flex-col lg:flex-row gap-5">
                        <img
                          src={prop.images?.[0]}
                          alt={prop.title}
                          className="w-full lg:w-52 h-36 rounded-xl object-cover border border-stone-200 shrink-0"
                        />

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                  prop.status === 'approved'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : prop.status === 'rejected'
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {prop.status.replace('_', ' ')}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500">
                                {prop.category} &bull; {prop.listingType} &bull; /{prop.slug}
                              </span>
                            </div>
                            <span className="text-base font-bold text-[#b47c28]">
                              {formatPropertyPrice(prop.price, prop.listingType)}
                            </span>
                          </div>

                          <h3 className="text-base font-bold text-slate-900">{prop.title}</h3>
                          <p className="text-xs text-slate-600">{prop.address}, {prop.location}</p>
                          <p className="text-xs text-slate-600 line-clamp-2">{prop.description}</p>

                          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                            <span>{prop.images?.length || 0} WebP/Images</span>
                            <span className="flex items-center gap-1">
                              <Video className="w-3.5 h-3.5 text-amber-600" />
                              {prop.videos?.length || 0} Videos
                            </span>
                            <span>{prop.bedrooms} Beds / {prop.bathrooms} Baths / {prop.sqft} Sq Ft</span>
                          </div>
                        </div>

                        {/* Submitter User Details Card */}
                        <div className="lg:w-64 bg-amber-50/60 border border-amber-200/80 rounded-xl p-3.5 space-y-1.5 shrink-0 text-xs">
                          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-900">
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Listed By User</span>
                          </div>
                          <div className="font-bold text-slate-900">{prop.submitter?.name || prop.ownerName}</div>
                          <div className="text-slate-600 break-all">{prop.submitter?.email || prop.ownerEmail}</div>
                          <div className="text-slate-600">{prop.submitter?.phone || prop.ownerPhone || 'No phone provided'}</div>
                          <div className="text-[11px] text-slate-500">Role: {prop.submitter?.role || 'user'}</div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/${prop.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-slate-700"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Preview /{prop.slug}</span>
                          </Link>
                          <button
                            onClick={() => openEditProperty(prop)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-slate-700"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {prop.status !== 'approved' && (
                            <button
                              disabled={busyId === prop.id}
                              onClick={() => handleApproveProperty(prop)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{busyId === prop.id ? 'Publishing...' : 'Approve & Send Congrats Email'}</span>
                            </button>
                          )}
                          {prop.status === 'pending_approval' && (
                            <button
                              onClick={() => {
                                setRejectTarget(prop);
                                setRejectReason('');
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Reject</span>
                            </button>
                          )}
                          <button
                            onClick={async () => {
                              await removeProperty(prop);
                              loadProperties(propStatusFilter);
                              loadOverview();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. ALL PROPERTIES MANAGER */}
          {activeTab === 'properties' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-xs text-slate-600">Manage all curated and user-submitted listings.</p>
                <button
                  onClick={openAddProperty}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0b1329] text-white text-xs font-bold"
                >
                  <Plus className="w-4 h-4 text-amber-400" />
                  <span>Add New Listing</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {adminProperties.map((prop) => (
                  <div key={prop.id} className="bg-white rounded-xl border border-stone-200 p-4 flex flex-col justify-between gap-3">
                    <div className="flex gap-3.5">
                      <img src={prop.images?.[0]} alt={prop.title} className="w-24 h-24 rounded-lg object-cover border shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                            prop.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                          }`}>{prop.status}</span>
                          {prop.featured && <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800">Featured</span>}
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 truncate mt-1">{prop.title}</h4>
                        <p className="text-xs text-slate-500 truncate">{prop.location}</p>
                        <p className="text-xs font-bold text-[#b47c28] mt-1">{formatPropertyPrice(prop.price, prop.listingType)}</p>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <button
                        onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/${prop.slug}`)}
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-amber-700 font-semibold"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>/{prop.slug}</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleToggleFeatured(prop)}
                          className={`px-2.5 py-1 rounded font-semibold flex items-center gap-1 ${
                            prop.featured ? 'bg-amber-100 text-amber-900' : 'bg-stone-100 text-slate-600'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>{prop.featured ? 'Featured' : 'Feature'}</span>
                        </button>
                        <button
                          onClick={() => openEditProperty(prop)}
                          className="px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 font-semibold text-slate-800"
                        >
                          Edit
                        </button>
                        {prop.status !== 'approved' && (
                          <button
                            onClick={() => handleApproveProperty(prop)}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                          >
                            Approve
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. VIEWING LEADS */}
          {activeTab === 'leads' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Scheduled Property Viewings ({viewings.length})</h2>
                  <p className="text-xs text-slate-500">Track buyer appointments across all properties.</p>
                </div>
                <a
                  href="/api/admin/leads.php?export=viewings"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0b1329] text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>Export CSV</span>
                </a>
              </div>

              {viewings.length === 0 ? (
                <div className="bg-white rounded-xl border border-stone-200 p-10 text-center text-xs text-slate-500">
                  No viewing bookings yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {viewings.map((v) => (
                    <div key={v.id} className="bg-white rounded-xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-bold text-slate-900">{v.propertyTitle}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Client: <strong>{v.userName}</strong> &bull; {v.userEmail} &bull; {v.userPhone}
                        </div>
                        <div className="text-xs text-amber-800 font-semibold mt-1">
                          {v.date} at {v.timeSlot} {v.notes ? `• Notes: ${v.notes}` : ''}
                        </div>
                      </div>

                      <select
                        value={v.status}
                        onChange={(e) => handleViewingStatus(v.id, e.target.value as ViewingStatus)}
                        className="bg-stone-50 border border-stone-300 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800 w-fit"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. CONTACTS & NEWSLETTER */}
          {activeTab === 'contacts' && (
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-sm font-bold text-slate-900">Contact &amp; Advisory Inquiries ({inquiries.length})</h2>
                  <a
                    href="/api/admin/leads.php?export=inquiries"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0b1329] text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Export Contacts CSV</span>
                  </a>
                </div>

                {inquiries.length === 0 ? (
                  <div className="bg-white rounded-xl border border-stone-200 p-10 text-center text-xs text-slate-500">
                    No contact inquiries received yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {inquiries.map((inq) => (
                      <div key={inq.id} className="bg-white rounded-xl border border-stone-200 p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-sm font-bold text-slate-900">{inq.name}</span>
                            <span className="ml-2 text-xs text-amber-700 font-semibold">{inq.interest}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <select
                              value={inq.status}
                              onChange={(e) => handleInquiryUpdate(inq, e.target.value as ContactInquiryItem['status'], inq.adminNotes)}
                              className="bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1 text-xs font-bold"
                            >
                              <option value="new">New</option>
                              <option value="contacted">Contacted</option>
                              <option value="resolved">Resolved</option>
                            </select>
                            <button
                              onClick={async () => {
                                await adminDeleteInquiry(inq.id);
                                setInquiries((p) => p.filter((x) => x.id !== inq.id));
                              }}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="text-xs text-slate-600">
                          {inq.email} {inq.phone ? `• ${inq.phone}` : ''}
                        </div>
                        {inq.message && <p className="text-xs text-slate-700 bg-stone-50 p-2.5 rounded-lg">{inq.message}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-sm font-bold text-slate-900">Newsletter Subscribers ({subscribers.length})</h2>
                  <a
                    href="/api/admin/leads.php?export=subscribers"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-stone-800 text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Export Subscribers CSV</span>
                  </a>
                </div>
                <div className="bg-white rounded-xl border border-stone-200 divide-y divide-stone-100">
                  {subscribers.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">No subscribers yet.</div>
                  ) : (
                    subscribers.map((sub) => (
                      <div key={sub.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{sub.email}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-slate-400">{new Date(sub.subscribedAt).toLocaleDateString()}</span>
                          <button
                            onClick={async () => {
                              await adminDeleteSubscriber(sub.id);
                              setSubscribers((p) => p.filter((x) => x.id !== sub.id));
                            }}
                            className="text-rose-600 hover:underline font-semibold"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 6. WEBSITE CMS */}
          {activeTab === 'cms' && <AdminCmsPanel onCmsChanged={refreshBootstrap} />}

          {/* 7. USERS & RBAC */}
          {activeTab === 'users' && <AdminUsersPanel currentUserUid={user.uid} />}

          {/* 8. AUDIT & EMAIL LOGS */}
          {activeTab === 'audit' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <select
                  value={auditFilter}
                  onChange={(e) => setAuditFilter(e.target.value)}
                  className="bg-white border border-stone-300 rounded-lg px-3 py-2 text-xs font-bold"
                >
                  <option value="all">All Event Types</option>
                  <option value="property_submitted">Property Submitted (Pending)</option>
                  <option value="property_approved">Property Approved &amp; Emailed</option>
                  <option value="property_updated_by_owner">Owner Property Edits</option>
                  <option value="property_rejected">Property Rejected</option>
                  <option value="user_permissions_updated">Permissions Updates</option>
                  <option value="contact_inquiry_received">Contact Inquiries</option>
                </select>

                <button
                  onClick={async () => {
                    await markAdminAuditLogsRead();
                    setAuditLogs((prev) => prev.map((l) => ({ ...l, isRead: true })));
                    loadOverview();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-stone-300 hover:bg-stone-50 text-xs font-bold"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Mark All Read</span>
                </button>
              </div>

              <div className="bg-white rounded-xl border border-stone-200 divide-y divide-stone-100">
                {auditLogs.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500">No audit records match this filter.</div>
                ) : (
                  auditLogs.map((log) => (
                    <div key={log.id} className={`p-4 text-xs space-y-1 ${log.isRead ? '' : 'bg-amber-50/40'}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-stone-100 text-slate-700">
                            {log.eventType}
                          </span>
                          <span className="font-bold text-slate-900">{log.summary}</span>
                        </div>
                        <span className="text-[11px] text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        {log.actorEmail && <span>Actor: {log.actorName} ({log.actorEmail})</span>}
                        {log.ipAddress && <span>IP: {log.ipAddress}</span>}
                        {log.emailStatus !== 'not_applicable' && (
                          <span
                            className={`font-bold ${
                              log.emailStatus === 'sent' ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            Email ({log.emailRecipient}): {log.emailStatus.toUpperCase()}
                            {log.emailError ? ` — ${log.emailError}` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 9. PROFILE & SETTINGS */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Admin Account Profile */}
              <form onSubmit={handleProfileSave} className="bg-white rounded-xl border border-stone-200 p-6 space-y-4 h-fit">
                <h2 className="text-sm font-bold text-slate-900">Your Admin Profile &amp; Security</h2>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Display Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.displayName}
                    onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div className="pt-2 border-t border-stone-100 space-y-3">
                  <div className="text-[11px] font-bold uppercase text-amber-700">Change Password (Optional)</div>
                  <input
                    type="password"
                    placeholder="Current Password"
                    value={profileForm.currentPassword}
                    onChange={(e) => setProfileForm({ ...profileForm, currentPassword: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
                  />
                  <input
                    type="password"
                    minLength={8}
                    placeholder="New Password (8+ chars)"
                    value={profileForm.newPassword}
                    onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <button type="submit" className="px-5 py-2 bg-[#0b1329] text-white text-xs font-bold rounded-lg">
                  Update My Profile
                </button>
              </form>

              {/* Dynamic Website Brand Settings & SMTP Tester */}
              {hasPermission(user, 'can_manage_settings') && settingsForm && (
                <div className="space-y-6">
                  <form onSubmit={handleSettingsSave} className="bg-white rounded-xl border border-stone-200 p-6 space-y-3.5">
                    <h2 className="text-sm font-bold text-slate-900">Website Identity &amp; Public Contact Settings</h2>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Site Name</label>
                        <input type="text" value={settingsForm.siteName} onChange={(e) => setSettingsForm({ ...settingsForm, siteName: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Tagline</label>
                        <input type="text" value={settingsForm.tagline} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Phone</label>
                        <input type="text" value={settingsForm.phone} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Public Email</label>
                        <input type="email" value={settingsForm.email} onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Headquarters Address</label>
                      <input type="text" value={settingsForm.headquarters} onChange={(e) => setSettingsForm({ ...settingsForm, headquarters: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Hours</label>
                        <input type="text" value={settingsForm.hours} onChange={(e) => setSettingsForm({ ...settingsForm, hours: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">RERA Registration</label>
                        <input type="text" value={settingsForm.rera} onChange={(e) => setSettingsForm({ ...settingsForm, rera: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
                      </div>
                    </div>
                    <button type="submit" className="px-5 py-2 bg-[#0b1329] text-white text-xs font-bold rounded-lg">
                      Save Website Settings
                    </button>
                  </form>

                  {/* SMTP Verification Widget */}
                  <div className="bg-white rounded-xl border border-stone-200 p-6 space-y-3">
                    <h2 className="text-sm font-bold text-slate-900">Private Config &amp; Live SMTP Test</h2>
                    {privateSummary && (
                      <div className="text-xs text-slate-600 bg-stone-50 rounded-lg p-3 space-y-1">
                        <div>SMTP Host: <strong className="font-mono">{privateSummary.smtpHost}:{privateSummary.smtpPort}</strong></div>
                        <div>Admin Notify Email: <strong>{privateSummary.adminNotifyEmail}</strong></div>
                        <div>Google Sign-In: <strong>{privateSummary.googleClientConfigured ? 'Active' : 'Missing client_id in config.php'}</strong></div>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={testEmailAddr}
                        onChange={(e) => setTestEmailAddr(e.target.value)}
                        placeholder="Recipient test email..."
                        className="flex-1 bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleSendTestEmail}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Test Mail</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleRejectSubmit} className="bg-white max-w-md w-full rounded-2xl p-6 space-y-4 shadow-2xl border border-stone-200">
            <h3 className="text-base font-bold text-slate-900">Reject &quot;{rejectTarget.title}&quot;</h3>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain what needs verification or correction (this message will be emailed to the owner)..."
              className="w-full bg-stone-50 border border-stone-300 rounded-lg p-3 text-xs resize-none"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectTarget(null)} className="px-4 py-2 bg-stone-100 rounded-lg text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-bold">
                Confirm Rejection &amp; Notify Owner
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
