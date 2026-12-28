import React, { useState } from 'react';
import {
  X,
  Plus,
  Building,
  Check,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import type { Property, PropertyCategory, ListingType } from '../types';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { createProperty, updateProperty } from '../lib/api';
import { MediaUploadZone } from './MediaUploadZone';

interface AddEditPropertyModalProps {
  propertyToEdit?: Property | null;
  onClose: () => void;
  onOpenAuth: () => void;
  onSuccess: (property: Property, isEdit: boolean, pendingApproval?: boolean, message?: string) => void;
}

export const AddEditPropertyModal: React.FC<AddEditPropertyModalProps> = ({
  propertyToEdit,
  onClose,
  onOpenAuth,
  onSuccess,
}) => {
  const { user } = useAuth();
  const { mediaLimits } = useSite();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isApprover = Boolean(
    user && (user.role === 'super_admin' || user.permissions?.can_approve_properties)
  );

  const [title, setTitle] = useState(propertyToEdit?.title || '');
  const [description, setDescription] = useState(propertyToEdit?.description || '');
  const [price, setPrice] = useState<number | string>(propertyToEdit?.price || '');
  const [listingType, setListingType] = useState<ListingType>(propertyToEdit?.listingType || 'sale');
  const [category, setCategory] = useState<PropertyCategory>(propertyToEdit?.category || 'House');
  const [location, setLocation] = useState(propertyToEdit?.location || '');
  const [address, setAddress] = useState(propertyToEdit?.address || '');
  const [city, setCity] = useState(propertyToEdit?.city || '');
  const [state, setState] = useState(propertyToEdit?.state || '');
  const [zipCode, setZipCode] = useState(propertyToEdit?.zipCode || '');
  const [ownerPhone, setOwnerPhone] = useState(propertyToEdit?.ownerPhone || user?.phone || '+91 98200 41122');
  const [bedrooms, setBedrooms] = useState<number | string>(propertyToEdit?.bedrooms ?? 3);
  const [bathrooms, setBathrooms] = useState<number | string>(propertyToEdit?.bathrooms ?? 2);
  const [sqft, setSqft] = useState<number | string>(propertyToEdit?.sqft ?? 2400);
  const [lotSize, setLotSize] = useState(propertyToEdit?.lotSize || '');
  const [yearBuilt, setYearBuilt] = useState<number | string>(propertyToEdit?.yearBuilt ?? 2024);
  const [images, setImages] = useState<string[]>(propertyToEdit?.images || []);
  const [videos, setVideos] = useState<string[]>(propertyToEdit?.videos || []);
  const [autoApprove, setAutoApprove] = useState<boolean>(isApprover);
  const [featured, setFeatured] = useState<boolean>(Boolean(propertyToEdit?.featured));

  const availableAmenities = [
    'Private Pool',
    'Smart Home System',
    'Chef Kitchen',
    'Wine Cellar',
    'Garage / Reserved Parking',
    'Central AC & Heating',
    'Security System',
    'Balcony / Terrace',
    'Ocean View',
    'Mountain Views',
    '24/7 Concierge',
    'Fitness Studio',
    'Zen Garden',
    'High-Speed Fiber',
  ];

  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    propertyToEdit?.amenities || ['Smart Home System', 'Central AC & Heating', 'Garage / Reserved Parking']
  );

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }

    if (!title.trim() || !price || !location.trim() || !city.trim()) {
      setError('Please provide property title, price in INR, location, and city.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payloadImages =
        images.length > 0
          ? images
          : ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80&fm=webp'];

      if (propertyToEdit) {
        const res = await updateProperty(propertyToEdit.id, {
          title: title.trim(),
          description: description.trim(),
          price: Number(price),
          listingType,
          category,
          location: location.trim(),
          address: address.trim() || location.trim(),
          city: city.trim(),
          state: state.trim(),
          zipCode: zipCode.trim(),
          ownerPhone: ownerPhone.trim(),
          bedrooms: Number(bedrooms) || 0,
          bathrooms: Number(bathrooms) || 0,
          sqft: Number(sqft) || 0,
          lotSize: lotSize.trim(),
          yearBuilt: Number(yearBuilt) || undefined,
          images: payloadImages,
          videos,
          amenities: selectedAmenities,
          ...(isApprover ? { featured } : {}),
        });
        onSuccess(res.property, true, false);
      } else {
        const res = await createProperty({
          title: title.trim(),
          description:
            description.trim() ||
            'Spectacular property in prime location with premium finishes and luxury appointments.',
          price: Number(price),
          listingType,
          category,
          location: location.trim(),
          address: address.trim() || location.trim(),
          city: city.trim(),
          state: state.trim() || 'Maharashtra',
          zipCode: zipCode.trim() || '400001',
          ownerPhone: ownerPhone.trim(),
          bedrooms: Number(bedrooms) || 0,
          bathrooms: Number(bathrooms) || 0,
          sqft: Number(sqft) || 0,
          lotSize: lotSize.trim(),
          yearBuilt: Number(yearBuilt) || 2024,
          images: payloadImages,
          videos,
          amenities: selectedAmenities,
          ...(isApprover ? { autoApprove, featured } : {}),
        });

        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#d8a853', '#0b1329', '#10b981'],
        });

        onSuccess(res.property, false, res.pendingApproval, res.message);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save property listing. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div
        id="add-edit-property-modal-container"
        className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col border border-stone-200 animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-amber-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900 font-serif-luxury">
                {propertyToEdit ? 'Edit Property Listing' : 'Submit Property For Sale / Rent'}
              </h3>
              {!propertyToEdit && !isApprover && (
                <p className="text-[11px] text-amber-800">
                  Submissions are reviewed by Admin before publishing live &amp; unlocking editing.
                </p>
              )}
            </div>
          </div>
          <button
            id="close-add-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-stone-200 text-slate-500 hover:text-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {!user ? (
          <div className="p-8 text-center bg-stone-50">
            <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto mb-4">
              <Lock className="w-7 h-7" />
            </div>
            <h4 className="text-lg font-bold font-serif-luxury text-slate-900">
              Sign In to List Your Property
            </h4>
            <p className="text-xs text-slate-600 mt-2 max-w-md mx-auto">
              You must be an authenticated member to submit properties, receive instant approval emails, and manage viewing requests.
            </p>
            <div className="mt-6">
              <button
                id="add-modal-signin-btn"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="px-6 py-2.5 bg-[#0b1329] hover:bg-slate-900 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-md"
              >
                Sign In / Sign Up Now
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto p-6 sm:p-8 space-y-6">
            {error && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            {/* 1. Core Property Information */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 border-b border-stone-100 pb-2">
                1. Core Property Information
              </h4>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                  Property Title / Name *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Modern Sunset Villa Worli"
                  className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3.5 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    Listing Type *
                  </label>
                  <select
                    value={listingType}
                    onChange={(e) => setListingType(e.target.value as ListingType)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="sale">For Sale</option>
                    <option value="rent">For Rent</option>
                    <option value="commercial">Commercial</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PropertyCategory)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="House">House</option>
                    <option value="Apartment">Apartment</option>
                    <option value="Plot">Plot / Land</option>
                    <option value="Villa">Luxury Villa</option>
                    <option value="Commercial">Commercial Office</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    Price (INR ₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="e.g. 32500000"
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3.5 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* 2. Location & Contact */}
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 border-b border-stone-100 pb-2">
                2. Location &amp; Submitter Contact
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    Display Location (Area, City, State) *
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Worli, Mumbai, Maharashtra"
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3.5 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Dr Annie Besant Road"
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3.5 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Mumbai"
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3.5 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                      State
                    </label>
                    <input
                      type="text"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="Maharashtra"
                      className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                      Contact Phone
                    </label>
                    <input
                      type="tel"
                      value={ownerPhone}
                      onChange={(e) => setOwnerPhone(e.target.value)}
                      placeholder="+91 98200 00000"
                      className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Specifications */}
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 border-b border-stone-100 pb-2">
                3. Dimensions &amp; Specifications
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    Bedrooms
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    Bathrooms
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    Sq Ft Area
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={sqft}
                    onChange={(e) => setSqft(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    Plot / Lot Size
                  </label>
                  <input
                    type="text"
                    value={lotSize}
                    onChange={(e) => setLotSize(e.target.value)}
                    placeholder="e.g. 0.5 Acres"
                    className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* 4. Photos (.webp) & Videos */}
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 border-b border-stone-100 pb-2">
                4. Property Photos (.WebP) &amp; Video Walkthroughs
              </h4>

              <MediaUploadZone
                images={images}
                videos={videos}
                limits={mediaLimits}
                onChangeImages={setImages}
                onChangeVideos={setVideos}
              />
            </div>

            {/* 5. Description & Amenities */}
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 border-b border-stone-100 pb-2">
                5. Description &amp; Key Amenities
              </h4>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                  Full Property Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe architectural features, view orientation, designer appliances, and lifestyle amenities..."
                  className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3.5 py-2.5 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
                ></textarea>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-700 mb-2">
                  Select Included Amenities
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {availableAmenities.map((amenity) => {
                    const isSelected = selectedAmenities.includes(amenity);
                    return (
                      <button
                        key={amenity}
                        type="button"
                        onClick={() => toggleAmenity(amenity)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-left border transition-all ${
                          isSelected
                            ? 'bg-amber-50 border-amber-400 text-amber-900 font-bold'
                            : 'bg-stone-50 border-stone-200 text-slate-600 hover:bg-stone-100'
                        }`}
                      >
                        <div
                          className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                            isSelected ? 'bg-amber-600 border-amber-600 text-white' : 'border-stone-300'
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </div>
                        <span className="truncate">{amenity}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {isApprover && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <ShieldCheck className="w-4 h-4 text-amber-700" />
                  <span>Admin Publishing Controls:</span>
                </div>
                {!propertyToEdit && (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoApprove}
                      onChange={(e) => setAutoApprove(e.target.checked)}
                      className="rounded border-stone-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span>Approve &amp; publish immediately</span>
                  </label>
                )}
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="rounded border-stone-300 text-amber-600 focus:ring-amber-500"
                  />
                  <span>Feature on homepage</span>
                </label>
              </div>
            )}

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-stone-100 hover:bg-stone-200 text-slate-700 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                id="submit-property-form-btn"
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 bg-[#0b1329] hover:bg-slate-900 text-white rounded-lg text-xs font-bold uppercase tracking-wider shadow-md disabled:opacity-50 flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-amber-400" />
                <span>
                  {loading
                    ? 'Saving Listing...'
                    : propertyToEdit
                    ? 'Save Changes'
                    : isApprover && autoApprove
                    ? 'Publish Listing Live'
                    : 'Submit For Approval'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
