import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Home,
  Calendar,
  Layers,
  Heart,
  Plus,
  CheckCircle2,
  MapPin,
  Eye,
  Building,
  Lock,
  Clock,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import type { Property, Viewing } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  deleteViewing,
  fetchUserAndOwnerViewings,
  hasAdminAccess,
  updateViewingStatus,
} from '../lib/api';
import { formatPropertyPrice } from '../lib/format';

interface UserDashboardModalProps {
  initialTab?: 'listings' | 'viewings' | 'inquiries' | 'favorites';
  properties: Property[];
  myProperties: Property[];
  favorites: string[];
  onClose: () => void;
  onSelectProperty: (property: Property) => void;
  onEditProperty: (property: Property) => void;
  onDeleteProperty: (property: Property) => void;
  onOpenAddProperty: () => void;
  onToggleFavorite: (propertyId: string) => void;
}

export const UserDashboardModal: React.FC<UserDashboardModalProps> = ({
  initialTab = 'listings',
  properties,
  myProperties,
  favorites,
  onClose,
  onSelectProperty,
  onEditProperty,
  onDeleteProperty,
  onOpenAddProperty,
  onToggleFavorite,
}) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'listings' | 'viewings' | 'inquiries' | 'favorites'>(initialTab);
  const [myViewings, setMyViewings] = useState<Viewing[]>([]);
  const [ownerInquiries, setOwnerInquiries] = useState<Viewing[]>([]);
  const [loadingViewings, setLoadingViewings] = useState(false);

  const favoriteProperties = properties.filter((p) => favorites.includes(p.id));
  const isApprover =
    user?.role === 'super_admin' || Boolean(user?.permissions?.can_approve_properties);

  useEffect(() => {
    if (!user) return;
    setLoadingViewings(true);
    fetchUserAndOwnerViewings()
      .then((res) => {
        setMyViewings(res.userViewings || []);
        setOwnerInquiries(res.ownerInquiries || []);
      })
      .catch((err) => console.error('Error fetching viewings:', err))
      .finally(() => setLoadingViewings(false));
  }, [user]);

  const handleUpdateStatus = async (viewingId: string, newStatus: Viewing['status']) => {
    try {
      await updateViewingStatus(viewingId, newStatus);
      setOwnerInquiries((prev) =>
        prev.map((v) => (v.id === viewingId ? { ...v, status: newStatus } : v))
      );
      setMyViewings((prev) =>
        prev.map((v) => (v.id === viewingId ? { ...v, status: newStatus } : v))
      );
    } catch (err) {
      console.error('Error updating viewing status:', err);
    }
  };

  const handleCancelBooking = async (viewingId: string) => {
    if (window.confirm('Are you sure you want to cancel this viewing appointment?')) {
      try {
        await deleteViewing(viewingId);
        setMyViewings((prev) => prev.filter((v) => v.id !== viewingId));
      } catch (err) {
        console.error('Error cancelling viewing:', err);
      }
    }
  };

  if (!user) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div
        id="user-dashboard-modal-container"
        className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col border border-stone-200 animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-sm">
              {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 font-serif-luxury">
                  Member Portal
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                  {user.role.replace('_', ' ')}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasAdminAccess(user) && (
              <Link
                to="/admin"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b1329] text-amber-400 text-xs font-bold hover:bg-slate-800"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Panel</span>
              </Link>
            )}
            <button
              id="dashboard-close-btn"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-stone-200 text-slate-500 hover:text-slate-900 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-stone-200 bg-stone-100/60 px-4 sm:px-6 overflow-x-auto">
          <button
            id="tab-my-listings"
            onClick={() => setActiveTab('listings')}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-bold whitespace-nowrap border-b-2 transition-all ${
              activeTab === 'listings'
                ? 'border-amber-600 text-amber-800 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Home className="w-4 h-4 text-amber-600" />
            <span>My Listed Properties ({myProperties.length})</span>
          </button>

          <button
            id="tab-my-viewings"
            onClick={() => setActiveTab('viewings')}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-bold whitespace-nowrap border-b-2 transition-all ${
              activeTab === 'viewings'
                ? 'border-amber-600 text-amber-800 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4 text-amber-600" />
            <span>My Booked Viewings ({myViewings.length})</span>
          </button>

          <button
            id="tab-my-inquiries"
            onClick={() => setActiveTab('inquiries')}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-bold whitespace-nowrap border-b-2 transition-all ${
              activeTab === 'inquiries'
                ? 'border-amber-600 text-amber-800 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4 text-amber-600" />
            <span>Received Inquiries ({ownerInquiries.length})</span>
          </button>

          <button
            id="tab-my-favorites"
            onClick={() => setActiveTab('favorites')}
            className={`flex items-center gap-2 py-3 px-4 text-xs font-bold whitespace-nowrap border-b-2 transition-all ${
              activeTab === 'favorites'
                ? 'border-amber-600 text-amber-800 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Heart className="w-4 h-4 text-rose-500" />
            <span>Saved Favorites ({favoriteProperties.length})</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto p-4 sm:p-6 flex-1 bg-stone-50/40">
          {activeTab === 'listings' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Your Submitted Properties</h4>
                  <p className="text-xs text-slate-500">
                    New submissions require Admin Approval before going live &amp; unlocking editing.
                  </p>
                </div>
                <button
                  onClick={() => {
                    onClose();
                    onOpenAddProperty();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-xs shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>List Another Property</span>
                </button>
              </div>

              {myProperties.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-stone-200 p-6">
                  <Building className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">You have not listed any properties yet.</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Submit your luxury villa, penthouse, or land parcel for verification.
                  </p>
                  <button
                    onClick={() => {
                      onClose();
                      onOpenAddProperty();
                    }}
                    className="mt-4 px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800"
                  >
                    List Your First Property
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {myProperties.map((prop) => {
                    const canEdit = isApprover || prop.status === 'approved';
                    return (
                      <div
                        key={prop.id}
                        className="bg-white rounded-xl p-4 border border-stone-200 shadow-xs flex flex-col justify-between space-y-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                              {prop.category} &bull; {prop.listingType}
                            </span>

                            {prop.status === 'approved' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3" />
                                Live Approved
                              </span>
                            ) : prop.status === 'rejected' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                                <AlertTriangle className="w-3 h-3" />
                                Rejected
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                <Clock className="w-3 h-3" />
                                Pending Admin Review
                              </span>
                            )}
                          </div>

                          <div className="flex gap-3">
                            <img
                              src={
                                prop.images?.[0] ||
                                'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&q=80&fm=webp'
                              }
                              alt={prop.title}
                              className="w-20 h-20 rounded-lg object-cover border shrink-0"
                              referrerPolicy="no-referrer"
                            />
                            <div className="min-w-0 flex-1">
                              <h5 className="text-xs font-bold text-slate-900 truncate">{prop.title}</h5>
                              <p className="text-[11px] text-slate-500 truncate">{prop.location}</p>
                              <p className="text-xs font-bold text-amber-800 mt-1">
                                {formatPropertyPrice(prop.price, prop.listingType)}
                              </p>
                              {prop.status === 'approved' && prop.slug && (
                                <p className="text-[10px] font-mono text-slate-500 truncate mt-0.5">
                                  /{prop.slug}
                                </p>
                              )}
                            </div>
                          </div>

                          {prop.status === 'pending_approval' && !isApprover && (
                            <div className="mt-2.5 p-2 rounded-lg bg-amber-50/70 border border-amber-200/70 text-[11px] text-amber-900 flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                              <span>Editing unlocks automatically after admin approval.</span>
                            </div>
                          )}

                          {prop.status === 'rejected' && prop.rejectionReason && (
                            <div className="mt-2.5 p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-800">
                              <strong>Admin Note:</strong> {prop.rejectionReason}
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                          <button
                            onClick={() => {
                              onClose();
                              onSelectProperty(prop);
                            }}
                            className="text-xs font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{prop.status === 'approved' ? 'View Live' : 'Preview'}</span>
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                if (!canEdit) return;
                                onClose();
                                onEditProperty(prop);
                              }}
                              disabled={!canEdit}
                              title={
                                canEdit
                                  ? 'Edit approved listing (notifies Admin)'
                                  : 'Locked until Admin approves your listing'
                              }
                              className={`text-xs font-semibold px-2.5 py-1 rounded flex items-center gap-1 ${
                                canEdit
                                  ? 'text-amber-800 hover:text-amber-900 bg-amber-50 cursor-pointer'
                                  : 'text-slate-400 bg-stone-100 cursor-not-allowed'
                              }`}
                            >
                              {!canEdit && <Lock className="w-3 h-3" />}
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => onDeleteProperty(prop)}
                              className="text-xs font-semibold text-rose-700 hover:text-rose-800 bg-rose-50 px-2.5 py-1 rounded"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'viewings' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Your Scheduled Private Viewings</h4>
                <p className="text-xs text-slate-500">Appointments you requested on available properties.</p>
              </div>

              {loadingViewings ? (
                <div className="text-center py-10 text-xs text-slate-500">Loading your viewings...</div>
              ) : myViewings.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-stone-200 p-6">
                  <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">No scheduled viewing appointments.</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Browse properties and click &quot;Book Viewing&quot; on any details page.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myViewings.map((viewing) => (
                    <div
                      key={viewing.id}
                      className="bg-white rounded-xl p-4 border border-stone-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5">
                        <img
                          src={viewing.propertyImage}
                          alt={viewing.propertyTitle}
                          className="w-16 h-16 rounded-lg object-cover border shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <h5 className="text-xs font-bold text-slate-900">{viewing.propertyTitle}</h5>
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                            <MapPin className="w-3 h-3 text-amber-600" />
                            <span>{viewing.propertyLocation}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs">
                            <span className="font-semibold text-slate-800">{viewing.date}</span>
                            <span className="font-semibold text-slate-800">{viewing.timeSlot}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded ${
                            viewing.status === 'confirmed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : viewing.status === 'completed'
                              ? 'bg-blue-100 text-blue-800'
                              : viewing.status === 'cancelled'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {viewing.status}
                        </span>

                        {viewing.status !== 'cancelled' && (
                          <button
                            onClick={() => handleCancelBooking(viewing.id)}
                            className="text-xs text-rose-600 hover:text-rose-800 font-semibold px-2 py-1 hover:bg-rose-50 rounded"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'inquiries' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Viewing Inquiries on Your Listings</h4>
                <p className="text-xs text-slate-500">Prospective buyers requesting walkthroughs on properties you listed.</p>
              </div>

              {loadingViewings ? (
                <div className="text-center py-10 text-xs text-slate-500">Loading inquiries...</div>
              ) : ownerInquiries.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-stone-200 p-6">
                  <Layers className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">No viewing requests received yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {ownerInquiries.map((inquiry) => (
                    <div
                      key={inquiry.id}
                      className="bg-white rounded-xl p-4 border border-stone-200 shadow-xs space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2 border-b border-stone-100">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-amber-700">Property:</span>
                          <h5 className="text-xs font-bold text-slate-900">{inquiry.propertyTitle}</h5>
                        </div>
                        <span className="text-xs font-bold text-slate-700">
                          Appointment: {inquiry.date} at {inquiry.timeSlot}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 bg-stone-50 p-3 rounded-lg">
                        <div>
                          <span className="font-semibold text-slate-900">Client:</span> {inquiry.userName}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-900">Email:</span> {inquiry.userEmail}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-900">Phone:</span> {inquiry.userPhone}
                        </div>
                        {inquiry.notes && (
                          <div className="sm:col-span-2">
                            <span className="font-semibold text-slate-900">Notes:</span> {inquiry.notes}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded ${
                            inquiry.status === 'confirmed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : inquiry.status === 'completed'
                              ? 'bg-blue-100 text-blue-800'
                              : inquiry.status === 'cancelled'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          Status: {inquiry.status}
                        </span>

                        <div className="flex items-center gap-2">
                          {inquiry.status === 'pending' && (
                            <button
                              onClick={() => handleUpdateStatus(inquiry.id, 'confirmed')}
                              className="text-xs font-semibold px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Confirm Appointment</span>
                            </button>
                          )}
                          {inquiry.status === 'confirmed' && (
                            <button
                              onClick={() => handleUpdateStatus(inquiry.id, 'completed')}
                              className="text-xs font-semibold px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md"
                            >
                              Mark Completed
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'favorites' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Your Saved Properties</h4>
                <p className="text-xs text-slate-500">Shortlisted homes and plots for quick reference.</p>
              </div>

              {favoriteProperties.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-stone-200 p-6">
                  <Heart className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">No properties in your favorites list.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {favoriteProperties.map((prop) => (
                    <div
                      key={prop.id}
                      className="bg-white rounded-xl p-4 border border-stone-200 shadow-xs flex flex-col justify-between"
                    >
                      <div className="flex gap-3">
                        <img
                          src={prop.images?.[0]}
                          alt={prop.title}
                          className="w-20 h-20 rounded-lg object-cover border shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0 flex-1">
                          <h5 className="text-xs font-bold text-slate-900 truncate">{prop.title}</h5>
                          <p className="text-[11px] text-slate-500 truncate">{prop.location}</p>
                          <p className="text-xs font-bold text-amber-800 mt-1">
                            {formatPropertyPrice(prop.price, prop.listingType)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                        <button
                          onClick={() => {
                            onClose();
                            onSelectProperty(prop);
                          }}
                          className="text-xs font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                        <button
                          onClick={() => onToggleFavorite(prop.id)}
                          className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
