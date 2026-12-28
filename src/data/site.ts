import type { StatItem, TestimonialItem, AdvisorItem, InsightItem, FaqItem } from '../types';

export const SITE = {
  name: 'Horizon Estates',
  tagline: 'Find Your New Horizon',
  headquarters: 'One Lodha Place, Senapati Bapat Marg, Lower Parel, Mumbai, Maharashtra 400013',
  phone: '+91 22 4000 1234',
  tollFree: '1800 209 4567',
  email: 'advisory@horizonestates.in',
  hours: 'Monday – Sunday: 9:00 AM – 9:00 PM IST',
  rera: 'MahaRERA Reg. No. A51900012345',
  founded: 2014,
  social: [
    { label: 'Facebook', href: '#facebook' },
    { label: 'Instagram', href: '#instagram' },
    { label: 'LinkedIn', href: '#linkedin' },
    { label: 'Twitter', href: '#twitter' },
  ],
};

export const OFFICES = [
  {
    city: 'Mumbai (Headquarters)',
    address: 'One Lodha Place, Lower Parel, Mumbai 400013',
    phone: '+91 22 4000 1234',
    email: 'mumbai@horizonestates.in',
  },
  {
    city: 'Bengaluru',
    address: 'Prestige Tech Park, Kadubeesanahalli, Bengaluru 560103',
    phone: '+91 80 4000 5678',
    email: 'bengaluru@horizonestates.in',
  },
  {
    city: 'Gurugram',
    address: 'DLF Cyber City, Phase II, Gurugram 122002',
    phone: '+91 124 400 9012',
    email: 'gurugram@horizonestates.in',
  },
  {
    city: 'Dubai (NRI Desk)',
    address: 'Business Bay, Bay Square, Dubai, UAE',
    phone: '+971 4 555 1234',
    email: 'dubai@horizonestates.in',
  },
];

export const STATS: StatItem[] = [
  { id: 'stat-properties-sale', icon: 'Home', value: '150+', label: 'Properties for Sale' },
  { id: 'stat-properties-rent', icon: 'Key', value: '250+', label: 'Properties for Rent' },
  { id: 'stat-happy-clients', icon: 'Users', value: '1200+', label: 'Happy Clients' },
  { id: 'stat-years-exp', icon: 'Award', value: '10+', label: 'Years of Experience' },
];

export const TRUST_BADGES = [
  { id: 'trust-badge-prime-locations', icon: 'MapPin', title: 'Prime Locations', description: 'Curated homes in India\u2019s most sought-after addresses.' },
  { id: 'trust-badge-best-price', icon: 'BadgePercent', title: 'Best Price Guarantee', description: 'Transparent pricing backed by real transaction data.' },
  { id: 'trust-badge-expert-agents', icon: 'Users', title: 'Expert Advisors', description: 'RERA-registered guidance at every step of the journey.' },
  { id: 'trust-badge-trusted-secure', icon: 'ShieldCheck', title: 'Trusted & Secure', description: 'Legally vetted titles and secure escrow settlements.' },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'test-1',
    rating: 5,
    quote:
      '"Horizon Estates handled our Worli purchase end to end. The title diligence and negotiation were flawless — we closed in under five weeks."',
    author: 'Aarav Mehta',
    role: 'Home Buyer, Mumbai',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=256&q=80&fm=webp',
  },
  {
    id: 'test-2',
    rating: 5,
    quote:
      '"Their advisors understood the commercial market better than anyone we spoke to. Our BKC floor has outperformed every projection."',
    author: 'Priya Sharma',
    role: 'Real Estate Investor, Bengaluru',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80&fm=webp',
  },
  {
    id: 'test-3',
    rating: 5,
    quote:
      '"As an NRI buyer I needed confidence from 8,000 km away. The virtual walkthroughs and legal briefings made the process completely transparent."',
    author: 'Ananya Iyer',
    role: 'NRI Buyer, Dubai',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80&fm=webp',
  },
  {
    id: 'test-4',
    rating: 5,
    quote:
      '"I listed my Lonavala plot through Horizon and it sold at asking price within three weeks, with a clean escrow settlement."',
    author: 'Rohan Kulkarni',
    role: 'Land Owner, Pune',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80&fm=webp',
  },
];

export const SERVICES = [
  {
    icon: 'Home',
    title: 'Property Sales & Acquisition',
    desc: 'Exclusive access to luxury villas, sea-facing penthouses and entitled land parcels, with discreet negotiation and price benchmarking against real transactions.',
  },
  {
    icon: 'Key',
    title: 'Luxury Rentals & Leasing',
    desc: 'Long-term corporate leases, furnished high-rise residences and managed rentals across Mumbai, Bengaluru, Gurugram and Goa.',
  },
  {
    icon: 'Calculator',
    title: 'Property Valuation & Advisory',
    desc: 'Comparable-sale and income-based valuations, stamp-duty and registration estimates, and hold-versus-sell advisory for investors.',
  },
  {
    icon: 'Camera',
    title: '3D Virtual Walkthroughs',
    desc: 'Immersive 4K tours that let NRI and out-of-city buyers inspect every room, view and finish before flying in.',
  },
  {
    icon: 'FileText',
    title: 'Legal, Title & Escrow',
    desc: 'Title search, RERA verification, agreement drafting and bank-managed escrow settlement for safe, documented transfers.',
  },
  {
    icon: 'ShieldCheck',
    title: 'Portfolio & Asset Management',
    desc: 'Tenant sourcing, rent collection, maintenance coordination and revenue optimisation for residential and commercial portfolios.',
  },
];

export const SERVICE_PROCESS = [
  { step: '01', title: 'Discover', desc: 'We map your brief — budget, location, purpose and timeline — and shortlist only properties that genuinely fit.' },
  { step: '02', title: 'Inspect', desc: 'Guided site visits and 4K virtual walkthroughs, with a written condition and specification report for each shortlist.' },
  { step: '03', title: 'Diligence', desc: 'Title search, RERA checks, encumbrance certificates and structural review, summarised in plain language.' },
  { step: '04', title: 'Close', desc: 'Negotiation, agreement drafting, stamp duty and registration, with funds routed through a secure escrow account.' },
  { step: '05', title: 'Aftercare', desc: 'Possession support, interior referrals, tenant sourcing and ongoing portfolio reviews.' },
];

export const VALUES = [
  { icon: 'ShieldCheck', title: 'Verified Inventory', desc: 'Every listing is checked for title clarity, RERA compliance and structural integrity before it reaches you.' },
  { icon: 'Award', title: 'Advisor-Led Service', desc: 'One dedicated advisor from first call to registration — never a call centre, never a hand-off.' },
  { icon: 'BadgePercent', title: 'Transparent Pricing', desc: 'All-in cost sheets covering stamp duty, GST and registration, so there are no surprises at closing.' },
  { icon: 'Compass', title: 'Data-Driven Advice', desc: 'Recommendations grounded in live transaction data and micro-market appreciation trends.' },
];

export const MILESTONES = [
  { year: '2014', title: 'Founded in Mumbai', desc: 'Horizon Estates opens its first advisory desk in Lower Parel with a focus on prime South Mumbai residences.' },
  { year: '2017', title: 'Expansion to Pune & Bengaluru', desc: 'Two new offices bring luxury residential and land advisory to western and southern India.' },
  { year: '2020', title: 'Virtual Viewing Platform', desc: 'Launch of 4K 3D walkthroughs keeps NRI and out-of-city buyers active through the pandemic.' },
  { year: '2022', title: '₹5,000 Cr in Transactions', desc: 'Cumulative transaction value crosses ₹5,000 crore across residential, land and commercial mandates.' },
  { year: '2024', title: 'Dubai NRI Desk', desc: 'A dedicated Gulf desk opens in Business Bay to serve non-resident Indian buyers and investors.' },
  { year: '2026', title: '1,200+ Families Served', desc: 'Horizon Estates now advises clients across eight cities with a RERA-registered team of specialists.' },
];

export const AGENTS: AdvisorItem[] = [
  {
    name: 'Rajesh Khanna',
    role: 'Founder & Managing Director',
    focus: 'Prime Residential · Mumbai',
    experience: '22 years',
    rera: 'MahaRERA A51900012345',
    phone: '+91 98200 41122',
    email: 'rajesh@horizonestates.in',
    photo: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80&fm=webp',
  },
  {
    name: 'Meera Nair',
    role: 'Head of Luxury Residential',
    focus: 'Sea-Facing Homes · Mumbai & Goa',
    experience: '16 years',
    rera: 'MahaRERA A51900023456',
    phone: '+91 98200 41133',
    email: 'meera@horizonestates.in',
    photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80&fm=webp',
  },
  {
    name: 'Vikram Rathore',
    role: 'Director, Commercial Advisory',
    focus: 'Grade-A Offices · Mumbai & Bengaluru',
    experience: '18 years',
    rera: 'MahaRERA A51900034567',
    phone: '+91 98200 41144',
    email: 'vikram@horizonestates.in',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80&fm=webp',
  },
  {
    name: 'Sanya Kapoor',
    role: 'Senior Portfolio Advisor',
    focus: 'Land & Farmhouse Estates',
    experience: '11 years',
    rera: 'MahaRERA A51900045678',
    phone: '+91 98200 41155',
    email: 'sanya@horizonestates.in',
    photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80&fm=webp',
  },
  {
    name: 'Arjun Deshpande',
    role: 'Head of NRI Services',
    focus: 'Gulf & Southeast Asia Clients',
    experience: '13 years',
    rera: 'MahaRERA A51900056789',
    phone: '+91 98200 41166',
    email: 'arjun@horizonestates.in',
    photo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80&fm=webp',
  },
  {
    name: 'Neha Reddy',
    role: 'Lead Legal & Escrow Counsel',
    focus: 'Title Diligence & Closings',
    experience: '14 years',
    rera: 'MahaRERA A51900067890',
    phone: '+91 98200 41177',
    email: 'neha@horizonestates.in',
    photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80&fm=webp',
  },
];

export const INSIGHTS: InsightItem[] = [
  {
    slug: 'mumbai-luxury-outlook-2026',
    category: 'Market Outlook',
    title: 'Mumbai\u2019s Luxury Property Market: The 2026 Outlook',
    excerpt:
      'Prime South Mumbai and Bandra continue to lead absorption, with sea-facing inventory under 2% vacancy. We break down pricing trends across Worli, Malabar Hill and Bandra West.',
    date: '12 February 2026',
    readTime: '6 min read',
    image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1200&q=80&fm=webp',
  },
  {
    slug: 'nri-investment-guide',
    category: 'NRI Guide',
    title: 'The NRI Investment Guide to Buying Property in India',
    excerpt:
      'From FEMA compliance and NRE/NRO funding to Power of Attorney and repatriation rules — a practical walkthrough for non-resident buyers purchasing in India.',
    date: '28 January 2026',
    readTime: '8 min read',
    image: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80&fm=webp',
  },
  {
    slug: 'rera-homebuyer-rights',
    category: 'Legal',
    title: 'RERA Explained: Your Rights as an Indian Homebuyer',
    excerpt:
      'Registration timelines, carpet-area definitions, escrow rules and the complaint process — what RERA actually guarantees you, and how to verify a project before you pay.',
    date: '9 January 2026',
    readTime: '5 min read',
    image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80&fm=webp',
  },
  {
    slug: 'grade-a-commercial-2026',
    category: 'Commercial',
    title: 'Why Grade-A Commercial Assets Are Outperforming in 2026',
    excerpt:
      'Global capability centres are driving record leasing in BKC, Cyber City and Outer Ring Road. We look at yields, vacancy and what it means for long-term investors.',
    date: '18 December 2025',
    readTime: '7 min read',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80&fm=webp',
  },
  {
    slug: 'stamp-duty-across-states',
    category: 'Costs & Taxes',
    title: 'Stamp Duty & Registration Charges Across Indian States',
    excerpt:
      'Stamp duty varies from 4% to 8% depending on the state and the buyer\u2019s profile. Here is a clear, up-to-date comparison with worked examples.',
    date: '2 December 2025',
    readTime: '6 min read',
    image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=80&fm=webp',
  },
  {
    slug: 'goa-villa-premiums',
    category: 'Lifestyle',
    title: 'Goa\u2019s Villa Market: What Drives Coastal Premiums',
    excerpt:
      'Beachfront scarcity, short-term rental yields and Portuguese-era architecture combine to keep Goa\u2019s villa prices climbing. We map the micro-markets from Candolim to Assagao.',
    date: '20 November 2025',
    readTime: '5 min read',
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80&fm=webp',
  },
];

export const FAQS: FaqItem[] = [
  {
    q: 'Is there a charge for property viewings or consultations?',
    a: 'No. Shortlisting, guided site visits and virtual walkthroughs are complimentary for buyers and tenants. We are compensated by the seller or landlord only on a successful transaction.',
  },
  {
    q: 'Do you assist non-resident Indian (NRI) buyers?',
    a: 'Yes. Our dedicated Dubai desk supports NRI clients with FEMA-compliant funding, Power of Attorney drafting, virtual inspections and repatriation planning.',
  },
  {
    q: 'How does Horizon Estates verify a property before listing?',
    a: 'Every listing undergoes a title search, RERA registration check, encumbrance verification and a structural condition review. Every owner submission is also reviewed and approved by our Admin team before going live.',
  },
  {
    q: 'What is the typical timeline from offer to registration?',
    a: 'For a resale residential property with clear title, closing typically takes four to eight weeks, covering due diligence, agreement drafting, stamp duty and registration.',
  },
  {
    q: 'Can I list my own property, and is there a listing fee?',
    a: 'You can submit residential, land or commercial property at no upfront cost. Once approved by our advisory team, your property goes live with its own clean link.',
  },
];

export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Properties', to: '/properties' },
  { label: 'Services', to: '/services' },
  { label: 'Our Advisors', to: '/agents' },
  { label: 'Insights', to: '/insights' },
  { label: 'Contact', to: '/contact' },
];

export const PROPERTY_CATEGORIES = [
  { label: 'All', value: 'All' },
  { label: 'House', value: 'House' },
  { label: 'Apartment', value: 'Apartment' },
  { label: 'Plot', value: 'Plot' },
  { label: 'Villa', value: 'Villa' },
  { label: 'Commercial', value: 'Commercial' },
];
