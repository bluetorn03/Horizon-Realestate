import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Save, Edit3, CheckCircle2, AlertCircle } from 'lucide-react';
import type { AdvisorItem, FaqItem, InsightItem, TestimonialItem } from '../../types';
import { adminDeleteCms, adminSaveCms, fetchAdminCms } from '../../lib/api';

interface AdminCmsPanelProps {
  onCmsChanged: () => void;
}

type CmsSubTab = 'testimonials' | 'advisors' | 'insights' | 'faqs';

export const AdminCmsPanel: React.FC<AdminCmsPanelProps> = ({ onCmsChanged }) => {
  const [subTab, setSubTab] = useState<CmsSubTab>('testimonials');
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [advisors, setAdvisors] = useState<AdvisorItem[]>([]);
  const [insights, setInsights] = useState<InsightItem[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Forms
  const [tForm, setTForm] = useState<Partial<TestimonialItem>>({ rating: 5, sortOrder: 0, isActive: true });
  const [aForm, setAForm] = useState<Partial<AdvisorItem>>({ sortOrder: 0, isActive: true });
  const [iForm, setIForm] = useState<Partial<InsightItem>>({ category: 'Market Outlook', readTime: '5 min read', sortOrder: 0, isPublished: true });
  const [fForm, setFForm] = useState<Partial<FaqItem>>({ sortOrder: 0, isActive: true });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminCms();
      setTestimonials(data.testimonials || []);
      setAdvisors(data.advisors || []);
      setInsights(data.insights || []);
      setFaqs(data.faqs || []);
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Failed loading CMS items.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSave = async (entity: 'testimonial' | 'advisor' | 'insight' | 'faq', data: Record<string, unknown>, reset: () => void) => {
    setStatusMsg(null);
    try {
      await adminSaveCms(entity, data);
      reset();
      await loadAll();
      onCmsChanged();
      setStatusMsg({ type: 'ok', text: `Saved ${entity} cleanly.` });
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || `Failed saving ${entity}.` });
    }
  };

  const handleDelete = async (entity: 'testimonial' | 'advisor' | 'insight' | 'faq', id?: number | string) => {
    const numericId = Number(id);
    if (!numericId || !window.confirm(`Delete this ${entity}?`)) return;
    setStatusMsg(null);
    try {
      await adminDeleteCms(entity, numericId);
      await loadAll();
      onCmsChanged();
      setStatusMsg({ type: 'ok', text: `Deleted ${entity}.` });
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Failed deleting item.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 font-serif-luxury">No-Code Website Content Manager</h2>
          <p className="text-xs text-slate-500">Edit testimonials, advisors, insights, and FAQs displayed live across the website.</p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-stone-100 p-1 rounded-xl">
          {([
            ['testimonials', `Testimonials (${testimonials.length})`],
            ['advisors', `Advisors (${advisors.length})`],
            ['insights', `Insights (${insights.length})`],
            ['faqs', `FAQs (${faqs.length})`],
          ] as [CmsSubTab, string][]).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSubTab(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                subTab === key ? 'bg-[#0b1329] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 border ${
          statusMsg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'
        }`}>
          {statusMsg.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-xs text-slate-500 bg-white rounded-xl border border-stone-200">Loading CMS data...</div>
      ) : null}

      {/* TESTIMONIALS */}
      {!loading && subTab === 'testimonials' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-3 h-fit">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700">
              {tForm.id ? 'Edit Testimonial' : 'Add Testimonial'}
            </h3>
            <input
              type="text"
              placeholder="Client Author Name *"
              value={tForm.author || ''}
              onChange={(e) => setTForm({ ...tForm, author: e.target.value })}
              className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Role & City (e.g. Buyer, Mumbai) *"
              value={tForm.role || ''}
              onChange={(e) => setTForm({ ...tForm, role: e.target.value })}
              className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
            />
            <textarea
              rows={3}
              placeholder="Client Quote *"
              value={tForm.quote || ''}
              onChange={(e) => setTForm({ ...tForm, quote: e.target.value })}
              className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs resize-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                max={5}
                value={tForm.rating ?? 5}
                onChange={(e) => setTForm({ ...tForm, rating: Number(e.target.value) })}
                className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
                placeholder="Rating (1-5)"
              />
              <input
                type="number"
                value={tForm.sortOrder ?? 0}
                onChange={(e) => setTForm({ ...tForm, sortOrder: Number(e.target.value) })}
                className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
                placeholder="Sort order"
              />
            </div>
            <input
              type="url"
              placeholder="Avatar URL (.webp recommended)"
              value={tForm.avatar || ''}
              onChange={(e) => setTForm({ ...tForm, avatar: e.target.value })}
              className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs"
            />
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => handleSave('testimonial', tForm, () => setTForm({ rating: 5, sortOrder: 0, isActive: true }))}
                className="flex-1 bg-[#0b1329] text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5"
              >
                {tForm.id ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{tForm.id ? 'Update' : 'Add Testimonial'}</span>
              </button>
              {tForm.id && (
                <button
                  onClick={() => setTForm({ rating: 5, sortOrder: 0, isActive: true })}
                  className="px-3 py-2 bg-stone-100 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {testimonials.map((item) => (
              <div key={item.id} className="bg-white rounded-xl border border-stone-200 p-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <img src={item.avatar} alt={item.author} className="w-11 h-11 rounded-full object-cover border shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">{item.author} <span className="text-slate-400 font-normal">&middot; {item.role}</span></div>
                    <p className="text-xs text-slate-600 mt-1">{item.quote}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => setTForm(item)} className="p-1.5 rounded bg-amber-50 text-amber-800 hover:bg-amber-100" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => handleDelete('testimonial', item.id)} className="p-1.5 rounded bg-rose-50 text-rose-700 hover:bg-rose-100" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ADVISORS */}
      {!loading && subTab === 'advisors' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-3 h-fit">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700">
              {aForm.id ? 'Edit Advisor' : 'Add Advisor'}
            </h3>
            <input type="text" placeholder="Advisor Name *" value={aForm.name || ''} onChange={(e) => setAForm({ ...aForm, name: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            <input type="text" placeholder="Title / Role *" value={aForm.role || ''} onChange={(e) => setAForm({ ...aForm, role: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            <input type="text" placeholder="Market Focus (e.g. Mumbai Luxury)" value={aForm.focus || ''} onChange={(e) => setAForm({ ...aForm, focus: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder="Experience (e.g. 12 yrs)" value={aForm.experience || ''} onChange={(e) => setAForm({ ...aForm, experience: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
              <input type="text" placeholder="RERA ID" value={aForm.rera || ''} onChange={(e) => setAForm({ ...aForm, rera: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            </div>
            <input type="tel" placeholder="Phone" value={aForm.phone || ''} onChange={(e) => setAForm({ ...aForm, phone: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            <input type="email" placeholder="Email" value={aForm.email || ''} onChange={(e) => setAForm({ ...aForm, email: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            <input type="url" placeholder="Photo URL" value={aForm.photo || ''} onChange={(e) => setAForm({ ...aForm, photo: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            <div className="flex gap-2">
              <button onClick={() => handleSave('advisor', aForm, () => setAForm({ sortOrder: 0, isActive: true }))} className="flex-1 bg-[#0b1329] text-white text-xs font-bold py-2 rounded-lg">
                {aForm.id ? 'Update Advisor' : 'Add Advisor'}
              </button>
              {aForm.id && <button onClick={() => setAForm({ sortOrder: 0, isActive: true })} className="px-3 py-2 bg-stone-100 rounded-lg text-xs">Cancel</button>}
            </div>
          </div>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 h-fit">
            {advisors.map((adv) => (
              <div key={adv.id} className="bg-white rounded-xl border border-stone-200 p-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <img src={adv.photo} alt={adv.name} className="w-12 h-12 rounded-lg object-cover border shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{adv.name}</div>
                    <div className="text-[11px] text-amber-700 font-semibold truncate">{adv.role}</div>
                    <div className="text-[11px] text-slate-500 truncate">{adv.focus}</div>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => setAForm(adv)} className="p-1.5 rounded bg-amber-50 text-amber-800"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => handleDelete('advisor', adv.id)} className="p-1.5 rounded bg-rose-50 text-rose-700"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* INSIGHTS */}
      {!loading && subTab === 'insights' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-3 h-fit">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700">
              {iForm.id ? 'Edit Insight Article' : 'Publish New Insight'}
            </h3>
            <input type="text" placeholder="Article Title *" value={iForm.title || ''} onChange={(e) => setIForm({ ...iForm, title: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder="Category" value={iForm.category || ''} onChange={(e) => setIForm({ ...iForm, category: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
              <input type="text" placeholder="Read Time" value={iForm.readTime || ''} onChange={(e) => setIForm({ ...iForm, readTime: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            </div>
            <input type="text" placeholder="Date Label (e.g. 28 Dec 2026)" value={iForm.date || ''} onChange={(e) => setIForm({ ...iForm, date: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            <textarea rows={3} placeholder="Excerpt / Summary *" value={iForm.excerpt || ''} onChange={(e) => setIForm({ ...iForm, excerpt: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs resize-none" />
            <input type="url" placeholder="Cover Image URL" value={iForm.image || ''} onChange={(e) => setIForm({ ...iForm, image: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            <div className="flex gap-2">
              <button onClick={() => handleSave('insight', iForm, () => setIForm({ category: 'Market Outlook', readTime: '5 min read', sortOrder: 0, isPublished: true }))} className="flex-1 bg-[#0b1329] text-white text-xs font-bold py-2 rounded-lg">
                {iForm.id ? 'Update Article' : 'Publish Article'}
              </button>
              {iForm.id && <button onClick={() => setIForm({ category: 'Market Outlook', readTime: '5 min read', sortOrder: 0, isPublished: true })} className="px-3 py-2 bg-stone-100 rounded-lg text-xs">Cancel</button>}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {insights.map((post) => (
              <div key={post.id || post.slug} className="bg-white rounded-xl border border-stone-200 p-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <img src={post.image} alt={post.title} className="w-20 h-14 rounded-lg object-cover border shrink-0" />
                  <div>
                    <span className="text-[10px] font-bold uppercase text-amber-700">{post.category} &bull; {post.date}</span>
                    <div className="text-xs font-bold text-slate-900 mt-0.5">{post.title}</div>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{post.excerpt}</p>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => setIForm(post)} className="p-1.5 rounded bg-amber-50 text-amber-800"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => handleDelete('insight', post.id)} className="p-1.5 rounded bg-rose-50 text-rose-700"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FAQS */}
      {!loading && subTab === 'faqs' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-3 h-fit">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700">
              {fForm.id ? 'Edit FAQ' : 'Add FAQ Item'}
            </h3>
            <input type="text" placeholder="Question *" value={fForm.q || ''} onChange={(e) => setFForm({ ...fForm, q: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs" />
            <textarea rows={4} placeholder="Detailed Answer *" value={fForm.a || ''} onChange={(e) => setFForm({ ...fForm, a: e.target.value })} className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs resize-none" />
            <div className="flex gap-2">
              <button onClick={() => handleSave('faq', fForm, () => setFForm({ sortOrder: 0, isActive: true }))} className="flex-1 bg-[#0b1329] text-white text-xs font-bold py-2 rounded-lg">
                {fForm.id ? 'Update FAQ' : 'Add FAQ'}
              </button>
              {fForm.id && <button onClick={() => setFForm({ sortOrder: 0, isActive: true })} className="px-3 py-2 bg-stone-100 rounded-lg text-xs">Cancel</button>}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {faqs.map((faq) => (
              <div key={faq.id || faq.q} className="bg-white rounded-xl border border-stone-200 p-4 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-slate-900">{faq.q}</div>
                  <p className="text-xs text-slate-600 mt-1">{faq.a}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => setFForm(faq)} className="p-1.5 rounded bg-amber-50 text-amber-800"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => handleDelete('faq', faq.id)} className="p-1.5 rounded bg-rose-50 text-rose-700"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
