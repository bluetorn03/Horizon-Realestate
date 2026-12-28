import React, { useCallback, useEffect, useState } from 'react';
import { Shield, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import type { PermissionKey, PermissionsMap, UserProfile, UserRole } from '../../types';
import { adminUpdateUser, fetchAdminUsers } from '../../lib/api';

const PERMISSION_LABELS: { key: PermissionKey; label: string }[] = [
  { key: 'can_list_properties', label: 'Can List Properties' },
  { key: 'can_approve_properties', label: 'Can Approve Listings' },
  { key: 'can_manage_leads', label: 'Manage Leads & Viewings' },
  { key: 'can_manage_content', label: 'Edit CMS Content' },
  { key: 'can_manage_users', label: 'Manage Users & RBAC' },
  { key: 'can_manage_settings', label: 'Manage Site Settings' },
  { key: 'can_view_audit_logs', label: 'View Audit Trail' },
];

const ROLE_PRESETS: Record<UserRole, PermissionsMap> = {
  user: {
    can_list_properties: true,
    can_approve_properties: false,
    can_manage_leads: false,
    can_manage_content: false,
    can_manage_users: false,
    can_manage_settings: false,
    can_view_audit_logs: false,
  },
  agent: {
    can_list_properties: true,
    can_approve_properties: false,
    can_manage_leads: true,
    can_manage_content: false,
    can_manage_users: false,
    can_manage_settings: false,
    can_view_audit_logs: false,
  },
  moderator: {
    can_list_properties: true,
    can_approve_properties: true,
    can_manage_leads: true,
    can_manage_content: false,
    can_manage_users: false,
    can_manage_settings: false,
    can_view_audit_logs: false,
  },
  admin: {
    can_list_properties: true,
    can_approve_properties: true,
    can_manage_leads: true,
    can_manage_content: true,
    can_manage_users: false,
    can_manage_settings: false,
    can_view_audit_logs: true,
  },
  super_admin: {
    can_list_properties: true,
    can_approve_properties: true,
    can_manage_leads: true,
    can_manage_content: true,
    can_manage_users: true,
    can_manage_settings: true,
    can_view_audit_logs: true,
  },
};

export const AdminUsersPanel: React.FC<{ currentUserUid: string }> = ({ currentUserUid }) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAdminUsers();
      setUsers(list);
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Failed loading user accounts.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = (uid: string, role: UserRole) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.uid === uid ? { ...u, role, permissions: { ...ROLE_PRESETS[role] } } : u
      )
    );
  };

  const handlePermToggle = (uid: string, key: PermissionKey) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.uid !== uid || u.role === 'super_admin') return u;
        return {
          ...u,
          permissions: { ...u.permissions, [key]: !u.permissions?.[key] },
        };
      })
    );
  };

  const handleActiveToggle = (uid: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, isActive: !u.isActive } : u))
    );
  };

  const saveUser = async (target: UserProfile) => {
    setSavingUid(target.uid);
    setNotice(null);
    try {
      const updated = await adminUpdateUser({
        uid: target.uid,
        role: target.role,
        permissions: target.permissions,
        isActive: target.isActive !== false,
      });
      setUsers((prev) => prev.map((u) => (u.uid === updated.uid ? { ...u, ...updated } : u)));
      setNotice({ type: 'ok', text: `Permissions updated for ${updated.email}.` });
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Failed updating user permissions.' });
    } finally {
      setSavingUid(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900 font-serif-luxury">Users &amp; Granular RBAC Permissions</h2>
        <p className="text-xs text-slate-500">
          Assign roles or fine-grained capability flags to specific team members or restrict user accounts.
        </p>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 border ${
            notice.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {notice.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-xs text-slate-500 bg-white rounded-xl border border-stone-200">Loading users...</div>
      ) : (
        <div className="space-y-4">
          {users.map((u) => (
            <div key={u.uid} className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-slate-900 text-amber-400 font-bold flex items-center justify-center shrink-0">
                    {u.displayName?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{u.displayName}</span>
                      {u.uid === currentUserUid && (
                        <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded">YOU</span>
                      )}
                      <span className="text-[10px] uppercase font-bold bg-stone-100 text-slate-600 px-2 py-0.5 rounded">
                        {u.authProvider || 'email'}
                      </span>
                      <span className="text-[11px] text-slate-500">{u.listingCount || 0} listings</span>
                    </div>
                    <div className="text-xs text-slate-500 truncate">{u.email}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.uid, e.target.value as UserRole)}
                    className="bg-stone-50 border border-stone-300 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800"
                  >
                    <option value="user">User</option>
                    <option value="agent">Agent</option>
                    <option value="moderator">Moderator</option>
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super Admin</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => handleActiveToggle(u.uid)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                      u.isActive !== false
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {u.isActive !== false ? 'Active' : 'Suspended'}
                  </button>

                  <button
                    type="button"
                    disabled={savingUid === u.uid}
                    onClick={() => saveUser(u)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0b1329] hover:bg-slate-900 text-white text-xs font-bold disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5 text-amber-400" />
                    <span>{savingUid === u.uid ? 'Saving...' : 'Save'}</span>
                  </button>
                </div>
              </div>

              {/* Permission checkboxes */}
              <div className="pt-3 border-t border-stone-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {PERMISSION_LABELS.map((perm) => {
                  const checked = u.role === 'super_admin' || Boolean(u.permissions?.[perm.key]);
                  return (
                    <label
                      key={perm.key}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        checked ? 'bg-amber-50/70 border-amber-300 text-slate-900 font-semibold' : 'bg-stone-50 border-stone-200 text-slate-500'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={u.role === 'super_admin'}
                        onChange={() => handlePermToggle(u.uid, perm.key)}
                        className="rounded border-stone-300 text-amber-600 focus:ring-amber-500"
                      />
                      <span className="truncate">{perm.label}</span>
                    </label>
                  );
                })}
              </div>

              {u.role === 'super_admin' && (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-800">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Super Admins retain full platform permissions across all modules.</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
