import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import {
  Accessibility, Activity, Archive, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Award,
  BadgeCheck, Ban, BarChart3, Bell, BookMarked, BookOpen, Bookmark, Bold, Briefcase,
  Building2, Calendar, CalendarDays, Camera, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleAlert, CircleCheck, CircleHelp, CircleUserRound, Clapperboard, ClipboardList,
  Clock, Command, Cpu, Database, Download, Earth, ExternalLink, Eye, FilePlus2, FileText,
  Film, Filter, Flag, Flame, Folder, FolderPlus, Gauge, Globe, GraduationCap, GripVertical,
  Headphones, Heart, HeartPulse, Heading2, History, Home, Image as ImageIcon, Inbox, Info,
  Italic, KeyRound, Landmark, Languages, Layers, Leaf, Library, Link, Link2, List,
  ListOrdered, Lock, LogIn, LogOut, Mail, MailCheck, Map, Maximize, Megaphone, Menu,
  MessageCircle, Mic, Minus, MonitorSmartphone, Moon, Music, Newspaper, Palette, Pause,
  PenLine, Pencil, Pin, Play, Plus, Printer, Quote, Radio, RefreshCw, Reply, RotateCcw,
  Rss, Save, Scale, ScrollText, Search, SearchX, Send, Settings, Share2, ShieldAlert,
  ShieldCheck, Siren, SlidersHorizontal, Smartphone, Sparkles, Star, Sun, Tag, Tags,
  ThumbsUp, Timer, Trash2, TrendingUp, Trophy, Type, Undo2, User, UserPlus, Users,
  Volume2, VolumeX, X, Zap, ZoomIn, ZoomOut,
} from 'lucide-react';

/* ================================================================
   NewsFlow frontend — single-file React app (JS only).
   State-based routing; every view talks to /api/v1.
   ================================================================ */

const API = '/api/v1';
const NF = createContext(null);
const useNF = () => useContext(NF);

async function api(path, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    credentials: 'include',
    headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status}). Please try again.`);
  return data;
}
const get = (p) => api(p);
const post = (p, body) => api(p, { method: 'POST', body: body || {} });
const patch = (p, body) => api(p, { method: 'PATCH', body: body || {} });
const del = (p) => api(p, { method: 'DELETE' });
const qs = (obj) => {
  const s = new URLSearchParams();
  Object.entries(obj || {}).forEach(([k, v]) => { if (v !== '' && v != null) s.set(k, v); });
  const str = s.toString();
  return str ? `?${str}` : '';
};

/* ---------------- i18n (chrome labels) ---------------- */
const STR = {
  en: {
    home: 'Home', latest: 'Latest', live: 'Live', trending: 'Trending', opinion: 'Opinion',
    investigative: 'Investigative', video: 'Video', photos: 'Photos', authors: 'Authors',
    epaper: 'E-Paper', archives: 'Archives', search: 'Search', bookmarks: 'Bookmarks',
    profile: 'Profile', signIn: 'Sign in', signOut: 'Sign out', subscribe: 'Subscribe',
    breaking: 'Top Stories', mostRead: 'Most Read', editorsPicks: "Editors' Picks",
    newsletter: 'The Morning Briefing', dashboard: 'My Dashboard', newsroom: 'Newsroom',
    edition: 'Edition', pakistan: 'Pakistan', international: 'International', regional: 'Regional',
    tagline: 'The World. In Focus.', searchNews: 'Search NewsFlow…', minRead: 'min read',
    by: 'By', related: 'Related Stories', comments: 'Comments', share: 'Share',
    sponsored: 'Sponsored', readMore: 'Read more', viewAll: 'View all', loading: 'Loading…',
    retry: 'Try again', close: 'Close', menu: 'Menu', language: 'Language',
    darkMode: 'Dark mode', lightMode: 'Light mode', backToTop: 'Back to top',
  },
  ur: {
    home: 'ہوم', latest: 'تازہ ترین', live: 'براہ راست', trending: 'مقبول', opinion: 'رائے',
    investigative: 'تحقیقی', video: 'ویڈیو', photos: 'تصاویر', authors: 'مصنفین',
    epaper: 'ای پیپر', archives: 'آرکائیو', search: 'تلاش', bookmarks: 'محفوظ خبریں',
    profile: 'پروفائل', signIn: 'سائن ان', signOut: 'سائن آؤٹ', subscribe: 'سبسکرائب کریں',
    breaking: 'اہم خبریں', mostRead: 'سب سے زیادہ پڑھی گئیں', editorsPicks: 'مدیر کی پسند',
    newsletter: 'صبح کی بریفنگ', dashboard: 'میرا ڈیش بورڈ', newsroom: 'نیوز روم',
    edition: 'ایڈیشن', pakistan: 'پاکستان', international: 'بین الاقوامی', regional: 'علاقائی',
    tagline: 'دنیا۔ پوری توجہ کے ساتھ۔', searchNews: 'نیوز فلو میں تلاش کریں…', minRead: 'منٹ مطالعہ',
    by: 'از', related: 'متعلقہ خبریں', comments: 'تبصرے', share: 'شیئر کریں',
    sponsored: 'اشتہار', readMore: 'مزید پڑھیں', viewAll: 'سب دیکھیں', loading: 'لوڈ ہو رہا ہے…',
    retry: 'دوبارہ کوشش کریں', close: 'بند کریں', menu: 'مینیو', language: 'زبان',
    darkMode: 'ڈارک موڈ', lightMode: 'لائٹ موڈ', backToTop: 'اوپر جائیں',
  },
};

/* ---------------- small helpers ---------------- */
const fmtNum = (n) => (n == null ? '0' : Number(n).toLocaleString('en-US'));
function fmtDate(iso, lang = 'en') {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}
function fmtDateTime(iso, lang = 'en') {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(lang === 'ur' ? 'ur-PK' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}
function timeAgo(iso) {
  if (!iso) return '';
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} day${d > 1 ? 's' : ''} ago`;
  return fmtDate(iso);
}
const imgSrc = (image) => {
  if (!image) return null;
  if (typeof image === 'string') return image;
  return image.remoteUrl || image.localPath || image.src || null;
};
const initials = (name) =>
  (name || 'N F').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'NF';
const titleCase = (s) => (s || '').replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click();
  a.remove(); setTimeout(() => URL.revokeObjectURL(url), 800);
}
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Async data hook: loading / error / data + reload */
function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fnRef.current()
      .then((data) => { if (alive) setState({ data, loading: false, error: null }); })
      .catch((err) => { if (alive) setState({ data: null, loading: false, error: err }); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: useCallback(() => setTick((t) => t + 1), []) };
}

/* ---------------- brand + social marks ---------------- */
function Monogram({ size = 44 }) {
  return (
    <svg className="monogram" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="NewsFlow monogram">
      <rect width="64" height="64" rx="12" fill="#101820" />
      <path d="M14 50V14h7.2L38 37.4V14h7v36h-7.2L21 26.6V50z" fill="#FAF9F6" />
      <rect x="47" y="14" width="5" height="36" fill="#E9B949" />
      <rect x="47" y="14" width="9" height="5" fill="#E9B949" />
      <rect x="47" y="27" width="7" height="5" fill="#D93036" />
    </svg>
  );
}
const SOCIAL_PATHS = {
  facebook: 'M13 22v-8h3l.5-4H13V7.5c0-1 .3-1.5 1.6-1.5H17V2.2C16.4 2.1 15.2 2 13.9 2 11.1 2 9 3.7 9 6.9V10H6v4h3v8h4z',
  x: 'M17.9 3H21l-6.8 7.8L22.2 21h-6.3l-4.9-6.4L5.4 21H2.2l7.3-8.3L2 3h6.4l4.4 5.9L17.9 3zm-1.1 16.1h1.7L7.6 4.8H5.8l11 14.3z',
  linkedin: 'M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.22 8.09h4.56V23H.22V8.09zM8.34 8.09h4.37v2.04h.06c.61-1.15 2.1-2.37 4.32-2.37 4.62 0 5.47 3.04 5.47 7v8.24h-4.55v-7.3c0-1.74-.03-3.99-2.43-3.99-2.44 0-2.81 1.9-2.81 3.87V23H8.34V8.09z',
  youtube: 'M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.6V8.4L15.8 12l-6.2 3.6z',
  instagram: 'M12 2.2c3.2 0 3.6 0 4.9.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.9.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9-.1-1.3-.1-1.6-.1-4.8s0-3.6.1-4.8C2.4 4 4 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zM12 0C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.2 4.4 2.6 6.8 7 7 1.2.1 1.6.1 4.9.1s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.2-4.4-2.6-6.8-7-7C15.7 0 15.3 0 12 0zm0 5.9A6.1 6.1 0 1 0 18.1 12 6.1 6.1 0 0 0 12 5.9zm0 10.1A4 4 0 1 1 16 12a4 4 0 0 1-4 4zm7.8-10.4a1.4 1.4 0 1 1-1.4-1.4 1.4 1.4 0 0 1 1.4 1.4z',
};
function SocialIcon({ name, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={SOCIAL_PATHS[name]} />
    </svg>
  );
}
const SOCIALS = [
  { name: 'facebook', label: 'NewsFlow on Facebook', href: 'https://www.facebook.com/' },
  { name: 'x', label: 'NewsFlow on X', href: 'https://x.com/' },
  { name: 'linkedin', label: 'NewsFlow on LinkedIn', href: 'https://www.linkedin.com/' },
  { name: 'youtube', label: 'NewsFlow on YouTube', href: 'https://www.youtube.com/' },
  { name: 'instagram', label: 'NewsFlow on Instagram', href: 'https://www.instagram.com/' },
];
function SocialRow() {
  return (
    <span className="social-row">
      {SOCIALS.map((s) => (
        <a key={s.name} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}>
          <SocialIcon name={s.name} size={15} />
        </a>
      ))}
    </span>
  );
}

/* ---------------- shared UI pieces ---------------- */
function SkeletonCards({ count = 6 }) {
  return (
    <div className="grid-3" aria-busy="true" aria-label="Loading stories">
      {Array.from({ length: count }).map((_, i) => (
        <div className="skeleton" key={i} aria-hidden="true">
          <div className="sk sk-media" />
          <div className="sk-lines">
            <div className="sk sk-line" style={{ width: '35%' }} />
            <div className="sk sk-line" style={{ width: '95%', height: '1.2rem' }} />
            <div className="sk sk-line" style={{ width: '80%' }} />
            <div className="sk sk-line" style={{ width: '55%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}
function LoadingRow({ label }) {
  const { t } = useNF();
  return (
    <div className="loading-row" role="status">
      <span className="spinner" aria-hidden="true" /> {label || t.loading}
    </div>
  );
}
function StateBox({ icon: Icon = SearchX, title, message, action }) {
  return (
    <div className="state-box" role="status">
      <Icon size={40} className="state-icon" aria-hidden="true" />
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}
function ErrorBox({ error, onRetry }) {
  const { t } = useNF();
  return (
    <StateBox
      icon={CircleAlert}
      title="We could not load this right now"
      message={error?.message || 'Something went wrong while reaching the newsroom servers.'}
      action={onRetry && (
        <button type="button" className="btn btn-navy" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" /> {t.retry}
        </button>
      )}
    />
  );
}
function CatTag({ article }) {
  const { catColor, lang } = useNF();
  const name = article.categoryName || titleCase(article.category || 'News');
  return (
    <span className="cat-tag">
      <span className="swatch" style={{ background: catColor(article.category) }} aria-hidden="true" />
      {lang === 'ur' && article.categoryNameUr ? article.categoryNameUr : name}
    </span>
  );
}
function MetaRow({ article, showViews = false }) {
  const { t, lang } = useNF();
  return (
    <div className="meta-row">
      {article.authorName && <span>{t.by} {article.authorName}</span>}
      {article.publishedAt && (
        <span><Clock size={13} aria-hidden="true" /><time dateTime={article.publishedAt}>{timeAgo(article.publishedAt)}</time></span>
      )}
      {article.readingMinutes != null && <span>{article.readingMinutes} {t.minRead}</span>}
      {showViews && article.views != null && (
        <span><Eye size={13} aria-hidden="true" />{fmtNum(article.views)}</span>
      )}
      {article.language === 'ur' && <span className="urdu">اردو</span>}
      <span className="sr-only">{fmtDate(article.publishedAt, lang)}</span>
    </div>
  );
}
function TypeBadge({ article }) {
  if (article.breaking) return <span className="badge badge-breaking"><Zap size={12} aria-hidden="true" /> Top Story</span>;
  if (article.type === 'video') return <span className="badge badge-navy"><Play size={12} aria-hidden="true" /> Video</span>;
  if (article.type === 'photo') return <span className="badge badge-navy"><Camera size={12} aria-hidden="true" /> Photos</span>;
  if (article.type === 'live') return <span className="badge badge-breaking"><span className="live-dot" aria-hidden="true" /> Live</span>;
  if (article.featured) return <span className="badge badge-gold"><Star size={12} aria-hidden="true" /> Featured</span>;
  return null;
}
function ArticleCard({ article, variant = 'standard' }) {
  const { openArticle } = useNF();
  const src = imgSrc(article.image);
  const open = () => openArticle(article.slug);
  if (variant === 'opinion') {
    return (
      <article className="card opinion-card">
        <Quote size={26} className="quote-mark" aria-hidden="true" />
        <CatTag article={article} />
        <h3 className="headline"><button type="button" onClick={open}>{article.headline}</button></h3>
        {article.summary && <p className="summary">{article.summary}</p>}
        <div className="byline">
          <span className="avatar" aria-hidden="true">{initials(article.authorName)}</span>
          <span>
            <span className="who">{article.authorName || 'NewsFlow Staff'}</span>
            <br /><span className="role">{timeAgo(article.publishedAt)}</span>
          </span>
        </div>
      </article>
    );
  }
  return (
    <article className="card">
      {src && (
        <button type="button" className="card-media" onClick={open} aria-label={article.headline} style={{ padding: 0 }}>
          <img src={src} alt={article.image?.alt || ''} loading="lazy" />
          <TypeBadge article={article} />
          {article.type === 'video' && (
            <span className="play-badge" aria-hidden="true"><span><Play size={24} /></span></span>
          )}
        </button>
      )}
      <div className="card-body">
        <CatTag article={article} />
        <h3 className="headline"><button type="button" onClick={open}>{article.headline}</button></h3>
        {article.summary && <p className="summary">{article.summary}</p>}
        <MetaRow article={article} />
      </div>
    </article>
  );
}
function ListItem({ article, showThumb = true }) {
  const { openArticle } = useNF();
  const src = imgSrc(article.image);
  return (
    <button type="button" className="list-item" onClick={() => openArticle(article.slug)}
      style={showThumb && src ? undefined : { gridTemplateColumns: 'minmax(0,1fr)' }}>
      {showThumb && src && <img src={src} alt="" loading="lazy" />}
      <span>
        <CatTag article={article} />
        <span className="headline" style={{ display: 'block' }}>{article.headline}</span>
        <MetaRow article={article} />
      </span>
    </button>
  );
}
function RankItem({ article, rank }) {
  const { openArticle } = useNF();
  return (
    <button type="button" className="rank-item" onClick={() => openArticle(article.slug)}>
      <span className="rank-num" aria-hidden="true">{rank}</span>
      <span>
        <span className="headline" style={{ display: 'block' }}>{article.headline}</span>
        <MetaRow article={article} showViews />
      </span>
    </button>
  );
}
function SectionHead({ title, onMore, moreLabel }) {
  const { t } = useNF();
  return (
    <div className="section-head">
      <h2>{title}</h2>
      <span className="rule" aria-hidden="true" />
      {onMore && (
        <button type="button" className="more" onClick={onMore}>
          {moreLabel || t.viewAll} <ArrowRight size={15} aria-hidden="true" className="flip-rtl" />
        </button>
      )}
    </div>
  );
}
function AdSlot({ ad }) {
  const { t } = useNF();
  const seen = useRef(false);
  useEffect(() => {
    if (ad && !seen.current) {
      seen.current = true;
      post(`/ads/${ad.id}/impression`).catch(() => {});
    }
  }, [ad]);
  if (!ad) return null;
  const src = imgSrc(ad.image);
  const click = () => { post(`/ads/${ad.id}/click`).catch(() => {}); };
  return (
    <aside className="ad-slot" aria-label={`${t.sponsored}: ${ad.title}`}>
      <span className="ad-label"><Megaphone size={12} aria-hidden="true" /> {t.sponsored}</span>
      {src && <img src={src} alt={ad.image?.alt || ad.title} loading="lazy" />}
      <h4>{ad.title}</h4>
      {ad.body && <p>{ad.body}</p>}
      <button type="button" className="btn btn-gold btn-sm" onClick={click}>
        {ad.cta || 'Learn more'} <ExternalLink size={14} aria-hidden="true" />
      </button>
    </aside>
  );
}
function useAds(placement) {
  const { data } = useAsync(() => get(`/ads${qs({ placement })}`).then((d) => d.ads || []), [placement]);
  return data || [];
}
function NewsletterBlock({ compact = false }) {
  const { toast, user } = useNF();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Please enter a valid email address.', 'error'); return; }
    setBusy(true);
    try {
      await post('/newsletter/subscribe', { email, name: name || user?.name || '' });
      setDone(true);
      toast('You are on the list. The next Morning Briefing will land in your inbox.', 'success');
    } catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <section className="newsletter-block" aria-label="Newsletter signup"
      style={compact ? { gridTemplateColumns: '1fr', padding: '1.5rem' } : undefined}>
      <div>
        <span className="kicker" style={{ color: 'var(--gold)' }}>The Morning Briefing</span>
        <h2>Start your day knowing what matters.</h2>
        <p>
          The five stories shaping Pakistan and the world, in your inbox by 7am — written by
          NewsFlow editors, free to read, easy to leave.
        </p>
      </div>
      {done ? (
        <p className="form-ok" role="status" style={{ position: 'relative', zIndex: 1 }}>
          <CircleCheck size={18} aria-hidden="true" /> Subscribed — welcome to The Morning Briefing.
        </p>
      ) : (
        <form className="newsletter-form" onSubmit={submit}>
          {!compact && (
            <>
              <label htmlFor="nf-nl-name" style={{ fontSize: '0.82rem', fontWeight: 600 }}>Your name</label>
              <input id="nf-nl-name" autoComplete="name" value={name}
                onChange={(e) => setName(e.target.value)} />
            </>
          )}
          <label htmlFor="nf-nl-email-main" style={{ fontSize: '0.82rem', fontWeight: 600 }}>Email address</label>
          <div className="row">
            <input id="nf-nl-email-main" type="email" required autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)} />
            <button type="submit" className="btn btn-gold" disabled={busy}>
              <Mail size={16} aria-hidden="true" /> {busy ? 'Joining…' : 'Subscribe free'}
            </button>
          </div>
          <span className="fine">One email each morning. No spam, unsubscribe any time.</span>
        </form>
      )}
    </section>
  );
}
function Pagination({ page, pages, onPage }) {
  if (!pages || pages < 2) return null;
  const nums = [];
  for (let i = 1; i <= pages; i += 1) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 2) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
        <ChevronLeft size={16} aria-hidden="true" />
      </button>
      {nums.map((n, i) => (n === '…'
        ? <span key={`gap-${i}`} aria-hidden="true">…</span>
        : (
          <button key={n} type="button" aria-current={n === page ? 'page' : undefined}
            onClick={() => onPage(n)}>{n}</button>
        )))}
      <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
function Modal({ title, sub, onClose, children, wide = false, labelledBy }) {
  const { t } = useNF();
  const ref = useRef(null);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    ref.current?.querySelector('input, textarea, select, button:not(.modal-close)')?.focus();
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true"
        aria-label={labelledBy || title} ref={ref}>
        <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label={t.close}>
          <X size={20} aria-hidden="true" />
        </button>
        {title && <h2>{title}</h2>}
        {sub && <p className="modal-sub">{sub}</p>}
        {children}
      </div>
    </div>
  );
}
function Toggle({ checked, onChange, label, desc }) {
  return (
    <div className="toggle-row">
      <span>
        <span className="t-label">{label}</span>
        {desc && <><br /><span className="t-desc">{desc}</span></>}
      </span>
      <button type="button" role="switch" aria-checked={checked} aria-label={label}
        className="switch" onClick={() => onChange(!checked)} />
    </div>
  );
}

/* ---------------- header layers ---------------- */
const EDITIONS = ['pakistan', 'international', 'regional'];
function SearchSuggest({ onDone }) {
  const { t, navigate, openArticle } = useNF();
  const [q, setQ] = useState('');
  const [items, setItems] = useState([]);
  const [active, setActive] = useState(-1);
  const timer = useRef(null);
  const inputRef = useRef(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  const onChange = (v) => {
    setQ(v); setActive(-1);
    clearTimeout(timer.current);
    if (v.trim().length < 2) { setItems([]); return; }
    timer.current = setTimeout(() => {
      get(`/search/suggest${qs({ q: v.trim() })}`)
        .then((d) => setItems(d.suggestions || []))
        .catch(() => setItems([]));
    }, 220);
  };
  const submit = () => {
    if (active >= 0 && items[active]) { openArticle(items[active].slug); }
    else if (q.trim()) navigate('search', { q: q.trim() });
    onDone?.();
  };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
    else if (e.key === 'Enter') { e.preventDefault(); submit(); }
    else if (e.key === 'Escape') onDone?.();
  };
  return (
    <div className="suggest-box" role="search">
      <input ref={inputRef} type="search" value={q} aria-label={t.searchNews}
        aria-expanded={items.length > 0} role="combobox" aria-controls="nf-suggest-list"
        onChange={(e) => onChange(e.target.value)} onKeyDown={onKey} />
      <div id="nf-suggest-list" role="listbox" aria-label="Suggested stories">
        {items.map((s, i) => (
          <button key={s.slug} type="button" role="option" aria-selected={i === active}
            className={`suggest-item${i === active ? ' active' : ''}`}
            onMouseEnter={() => setActive(i)}
            onClick={() => { openArticle(s.slug); onDone?.(); }}>
            <span className="cat">{titleCase(s.category || 'News')}</span>
            <span className="hl">{s.headline}</span>
          </button>
        ))}
        {q.trim().length >= 2 && items.length === 0 && (
          <p className="suggest-empty">Press Enter to search for “{q.trim()}”.</p>
        )}
      </div>
    </div>
  );
}

function Ticker({ items }) {
  const { t, openArticle } = useNF();
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => { setIdx(0); }, [items]);
  useEffect(() => {
    if (paused || !items || items.length < 2 || prefersReducedMotion()) return undefined;
    const id = setInterval(() => setIdx((i) => (i + 1) % items.length), 5000);
    return () => clearInterval(id);
  }, [paused, items]);
  if (!items || items.length === 0) return null;
  const current = items[idx % items.length];
  return (
    <div className="ticker" role="region" aria-label={t.breaking}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="wrap">
        <span className="ticker-label"><Zap size={14} aria-hidden="true" /> {t.breaking}</span>
        <button type="button" className="ticker-headline" onClick={() => current.slug && openArticle(current.slug)}>
          {current.headline}
        </button>
        <span className="ticker-dots" aria-hidden="true">
          {items.slice(0, 8).map((it, i) => (
            <button key={it.id || i} type="button" tabIndex={-1}
              aria-current={i === idx % items.length} onClick={() => setIdx(i)} />
          ))}
        </span>
        <span className="ticker-controls">
          <button type="button" aria-label="Previous breaking story"
            onClick={() => setIdx((i) => (i - 1 + items.length) % items.length)}>
            <ChevronLeft size={17} aria-hidden="true" />
          </button>
          <button type="button" aria-label={paused ? 'Resume breaking news rotation' : 'Pause breaking news rotation'}
            aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
          </button>
          <button type="button" aria-label="Next breaking story"
            onClick={() => setIdx((i) => (i + 1) % items.length)}>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </span>
      </div>
    </div>
  );
}

function Header() {
  const {
    t, lang, setLang, edition, setEdition, theme, toggleTheme, user, navigate, view,
    boot, setAuthModal, setDrawer, setPalette, compactTitle, signOut,
  } = useNF();
  const [searchOpen, setSearchOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 340);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const categories = boot?.categories || [];
  const isStaff = user && ['journalist', 'editor', 'eic', 'admin', 'super_admin'].includes(user.role);
  const navItems = [
    { key: 'home', label: t.home, go: () => navigate('home') },
    { key: 'latest', label: t.latest, go: () => navigate('latest') },
    ...categories.slice(0, 7).map((c) => ({
      key: `cat-${c.slug}`,
      label: lang === 'ur' && c.nameUr ? c.nameUr : c.name,
      go: () => navigate('category', { slug: c.slug }),
    })),
    { key: 'opinion', label: t.opinion, go: () => navigate('type', { type: 'opinion' }) },
    { key: 'video', label: t.video, go: () => navigate('type', { type: 'video' }) },
    { key: 'epaper', label: t.epaper, go: () => navigate('epaper') },
  ];
  const currentKey = view.name === 'category' ? `cat-${view.params.slug}`
    : view.name === 'type' ? view.params.type : view.name;
  const today = fmtDate(new Date().toISOString(), lang);
  return (
    <header>
      <div className="utility-bar">
        <div className="wrap">
          <span className="utility-date"><Calendar size={14} aria-hidden="true" /> {today}</span>
          <span className="edition-switch" role="group" aria-label={t.edition}>
            {EDITIONS.map((e) => (
              <button key={e} type="button" aria-pressed={edition === e} onClick={() => setEdition(e)}>
                {t[e]}
              </button>
            ))}
          </span>
          <span className="utility-spacer" />
          <SocialRow />
          <span className="lang-switch" role="group" aria-label={t.language}>
            <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
            <button type="button" aria-pressed={lang === 'ur'} onClick={() => setLang('ur')} className="urdu">اردو</button>
          </span>
          <button type="button" onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.lightMode : t.darkMode} aria-pressed={theme === 'dark'}>
            {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
          {user ? (
            <>
              <button type="button" onClick={() => navigate(isStaff ? 'newsroom' : 'dashboard')}>
                <CircleUserRound size={16} aria-hidden="true" /> {user.name.split(' ')[0]}
              </button>
              <button type="button" onClick={signOut}>
                <LogOut size={15} aria-hidden="true" /> {t.signOut}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setAuthModal('login')}>
              <LogIn size={15} aria-hidden="true" /> {t.signIn}
            </button>
          )}
        </div>
      </div>

      <div className="masthead">
        <div className="wrap">
          <div className="masthead-side">
            <button type="button" className="icon-btn" aria-label={t.menu} onClick={() => setDrawer(true)}>
              <Menu size={22} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-ghost btn-sm hide-mobile" onClick={() => navigate('live')}>
              <span className="live-dot" aria-hidden="true" /> {t.live}
            </button>
          </div>
          <button type="button" className="brand" onClick={() => navigate('home')} aria-label="NewsFlow home">
            <span className="brand-row">
              <Monogram size={46} />
              <span className="brand-name">News<span className="flow">Flow</span></span>
            </span>
            <span className="brand-tagline">{t.tagline}</span>
          </button>
          <div className="masthead-side end">
            <span className="search-anchor">
              <button type="button" className="icon-btn" aria-label={t.search} aria-expanded={searchOpen}
                onClick={() => setSearchOpen((o) => !o)}>
                <Search size={21} aria-hidden="true" />
              </button>
              {searchOpen && <SearchSuggest onDone={() => setSearchOpen(false)} />}
            </span>
            <button type="button" className="icon-btn hide-mobile" aria-label="Command palette (Ctrl+K)"
              onClick={() => setPalette(true)}>
              <Command size={20} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-gold btn-sm hide-mobile"
              onClick={() => document.getElementById('nf-newsletter')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })}>
              {t.subscribe}
            </button>
          </div>
        </div>
      </div>

      <nav className="primary-nav" aria-label="Primary">
        <div className="wrap">
          <div className="nav-links">
            {navItems.map((item) => (
              <button key={item.key} type="button" className="nav-link"
                aria-current={currentKey === item.key ? 'page' : undefined} onClick={item.go}>
                {item.label}
              </button>
            ))}
            <button type="button" className="nav-link nav-live" onClick={() => navigate('live')}
              aria-current={view.name === 'live' ? 'page' : undefined}>
              <span className="live-dot" aria-hidden="true" /> {t.live}
            </button>
          </div>
          <button type="button" className="icon-btn" aria-label={t.search}
            onClick={() => navigate('search', { q: '' })}>
            <Search size={19} aria-hidden="true" />
          </button>
        </div>
      </nav>

      <Ticker items={boot?.ticker || []} />

      <div className={`compact-header${compact ? ' visible' : ''}`} aria-hidden={!compact}>
        <div className="wrap">
          <button type="button" className="icon-btn" aria-label={t.menu} tabIndex={compact ? 0 : -1}
            onClick={() => setDrawer(true)}>
            <Menu size={20} aria-hidden="true" />
          </button>
          <button type="button" className="compact-brand" tabIndex={compact ? 0 : -1}
            onClick={() => navigate('home')}>
            <Monogram size={30} /> News<span className="flow">Flow</span>
          </button>
          <span className="compact-title">{compactTitle || t.tagline}</span>
          <button type="button" className="icon-btn" aria-label={t.search} tabIndex={compact ? 0 : -1}
            onClick={() => navigate('search', { q: '' })}>
            <Search size={19} aria-hidden="true" />
          </button>
          <button type="button" className="icon-btn" tabIndex={compact ? 0 : -1}
            aria-label={theme === 'dark' ? t.lightMode : t.darkMode} onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}

function Drawer() {
  const {
    t, lang, navigate, view, boot, user, setDrawer, setAuthModal, signOut,
    edition, setEdition, setLang, theme, toggleTheme,
  } = useNF();
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setDrawer(false); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [setDrawer]);
  const go = (name, params) => { setDrawer(false); navigate(name, params); };
  const isStaff = user && ['journalist', 'editor', 'eic', 'admin', 'super_admin'].includes(user.role);
  const main = [
    { icon: Home, label: t.home, name: 'home' },
    { icon: Zap, label: t.latest, name: 'latest' },
    { icon: Radio, label: t.live, name: 'live' },
    { icon: TrendingUp, label: t.trending, name: 'trending' },
    { icon: Quote, label: t.opinion, name: 'type', params: { type: 'opinion' } },
    { icon: Search, label: t.investigative, name: 'type', params: { type: 'investigative' } },
    { icon: Clapperboard, label: t.video, name: 'type', params: { type: 'video' } },
    { icon: Camera, label: t.photos, name: 'type', params: { type: 'photo' } },
    { icon: Users, label: t.authors, name: 'authors' },
    { icon: Newspaper, label: t.epaper, name: 'epaper' },
    { icon: Archive, label: t.archives, name: 'archives' },
  ];
  return (
    <>
      <div className="drawer-backdrop" onClick={() => setDrawer(false)} aria-hidden="true" />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={t.menu}>
        <div className="drawer-head">
          <span className="brand-name">News<span className="flow">Flow</span></span>
          <button type="button" className="icon-btn" aria-label={t.close} onClick={() => setDrawer(false)}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Sections">
          {main.map((item) => (
            <button key={item.label} type="button"
              aria-current={view.name === item.name && (!item.params || view.params.type === item.params.type) ? 'page' : undefined}
              onClick={() => go(item.name, item.params)}>
              <item.icon size={19} aria-hidden="true" /> {item.label}
            </button>
          ))}
          <span className="drawer-section">{lang === 'ur' ? 'شعبے' : 'Sections'}</span>
          {(boot?.categories || []).map((c) => (
            <button key={c.slug} type="button"
              aria-current={view.name === 'category' && view.params.slug === c.slug ? 'page' : undefined}
              onClick={() => go('category', { slug: c.slug })}>
              <span className="swatch" aria-hidden="true"
                style={{ width: '0.6rem', height: '0.6rem', borderRadius: 2, background: c.color || 'var(--gold)', flex: 'none' }} />
              {lang === 'ur' && c.nameUr ? c.nameUr : c.name}
            </button>
          ))}
          <span className="drawer-section">{t.profile}</span>
          {user ? (
            <>
              <button type="button" onClick={() => go('dashboard')}>
                <LayoutDashboardIcon /> {t.dashboard}
              </button>
              {isStaff && (
                <button type="button" onClick={() => go('newsroom')}>
                  <PenLine size={19} aria-hidden="true" /> {t.newsroom}
                </button>
              )}
              <button type="button" onClick={() => { setDrawer(false); signOut(); }}>
                <LogOut size={19} aria-hidden="true" /> {t.signOut} ({user.name})
              </button>
            </>
          ) : (
            <button type="button" onClick={() => { setDrawer(false); setAuthModal('login'); }}>
              <LogIn size={19} aria-hidden="true" /> {t.signIn}
            </button>
          )}
        </nav>
        <div className="drawer-foot">
          <span className="seg" role="group" aria-label={t.edition}>
            {EDITIONS.map((e) => (
              <button key={e} type="button" aria-pressed={edition === e} onClick={() => setEdition(e)}>{t[e]}</button>
            ))}
          </span>
          <span style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
            <span className="seg" role="group" aria-label={t.language}>
              <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
              <button type="button" aria-pressed={lang === 'ur'} onClick={() => setLang('ur')} className="urdu">اردو</button>
            </span>
            <button type="button" className="icon-btn" onClick={toggleTheme}
              aria-label={theme === 'dark' ? t.lightMode : t.darkMode}>
              {theme === 'dark' ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
            </button>
          </span>
          <SocialRow />
        </div>
      </aside>
    </>
  );
}
function LayoutDashboardIcon() {
  return <Gauge size={19} aria-hidden="true" />;
}

function BottomNav() {
  const { t, navigate, view, user, setAuthModal } = useNF();
  const items = [
    { icon: Home, label: t.home, name: 'home', go: () => navigate('home') },
    { icon: Zap, label: t.latest, name: 'latest', go: () => navigate('latest') },
    { icon: Search, label: t.search, name: 'search', go: () => navigate('search', { q: '' }) },
    {
      icon: Bookmark, label: t.bookmarks, name: 'dashboard',
      go: () => (user ? navigate('dashboard', { tab: 'bookmarks' }) : setAuthModal('login')),
    },
    {
      icon: CircleUserRound, label: t.profile, name: 'profile',
      go: () => (user ? navigate('dashboard') : setAuthModal('login')),
    },
  ];
  return (
    <nav className="bottom-nav" aria-label="Mobile">
      <div className="row">
        {items.map((item) => (
          <button key={item.label} type="button" onClick={item.go}
            aria-current={view.name === item.name ? 'page' : undefined}>
            <item.icon size={21} aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>
    </nav>
  );
}

/* ---------------- footer ---------------- */
const STATIC_PAGES = [
  ['about', 'About NewsFlow'], ['contact', 'Contact Us'], ['advertise', 'Advertise'],
  ['careers', 'Careers'], ['policies', 'Editorial Policies'], ['help', 'Help Centre'],
  ['faq', 'FAQ'], ['sitemap', 'Sitemap'], ['accessibility', 'Accessibility'],
];
function Footer() {
  const { t, navigate, boot, lang } = useNF();
  const year = new Date().getFullYear();
  const col = (title, items) => (
    <nav aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {items.map(([label, go]) => (
          <li key={label}><button type="button" onClick={go}>{label}</button></li>
        ))}
      </ul>
    </nav>
  );
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <div>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Monogram size={38} />
              <span className="brand-name">News<span className="flow">Flow</span></span>
            </span>
            <p className="footer-about">
              Independent reporting from Pakistan and around the world — verified, clearly
              written and free to read. {t.tagline}
            </p>
            <SocialRow />
          </div>
          {col('Sections', (boot?.categories || []).slice(0, 7).map((c) => [
            lang === 'ur' && c.nameUr ? c.nameUr : c.name,
            () => navigate('category', { slug: c.slug }),
          ]))}
          {col('Coverage', [
            [t.latest, () => navigate('latest')],
            [t.live, () => navigate('live')],
            [t.trending, () => navigate('trending')],
            [t.opinion, () => navigate('type', { type: 'opinion' })],
            [t.investigative, () => navigate('type', { type: 'investigative' })],
            [t.video, () => navigate('type', { type: 'video' })],
            [t.photos, () => navigate('type', { type: 'photo' })],
          ])}
          {col('Readers', [
            [t.epaper, () => navigate('epaper')],
            [t.archives, () => navigate('archives')],
            [t.authors, () => navigate('authors')],
            [t.search, () => navigate('search', { q: '' })],
            [t.dashboard, () => navigate('dashboard')],
            [t.newsroom, () => navigate('newsroom')],
          ])}
          {col('Company', STATIC_PAGES.slice(0, 7).map(([slug, label]) => [
            label, () => navigate('page', { slug }),
          ]))}
        </div>
        <div className="footer-bottom">
          <span>© {year} NewsFlow Media. All rights reserved.</span>
          <span className="spacer" />
          {STATIC_PAGES.slice(7).map(([slug, label]) => (
            <button key={slug} type="button" onClick={() => navigate('page', { slug })}
              style={{ color: '#c3cedb', padding: 0 }}>{label}</button>
          ))}
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })}
            style={{ color: '#c3cedb', padding: 0, display: 'inline-flex', gap: '0.3rem', alignItems: 'center' }}>
            <ArrowUp size={14} aria-hidden="true" /> {t.backToTop}
          </button>
        </div>
      </div>
    </footer>
  );
}

/* ---------------- homepage ---------------- */
function SectionArticles({ section, seen }) {
  const { navigate } = useNF();
  const articles = (section.articles || []).filter((a) => !seen.has(a.id));
  articles.forEach((a) => seen.add(a.id));
  if (articles.length === 0) return null;
  const layout = section.layout || 'grid';
  const more = section.category
    ? () => navigate('category', { slug: section.category })
    : section.key && ['opinion', 'video', 'photo', 'investigative'].includes(section.key)
      ? () => navigate('type', { type: section.key })
      : () => navigate('latest');
  let body;
  if (layout === 'list') {
    body = (
      <div className="grid-2">
        <ArticleCard article={articles[0]} />
        <div className="side-box">
          {articles.slice(1, 6).map((a) => <ListItem key={a.id} article={a} />)}
        </div>
      </div>
    );
  } else if (layout === 'opinion') {
    body = (
      <div className="grid-3">
        {articles.slice(0, 3).map((a) => <ArticleCard key={a.id} article={a} variant="opinion" />)}
      </div>
    );
  } else if (layout === 'lead') {
    body = (
      <div className="split">
        <ArticleCard article={articles[0]} />
        <div className="side-box">
          {articles.slice(1, 5).map((a) => <ListItem key={a.id} article={a} />)}
        </div>
      </div>
    );
  } else {
    body = (
      <div className={layout === 'video' || layout === 'photo' ? 'grid-4' : 'grid-3'}>
        {articles.slice(0, layout === 'grid' ? 6 : 4).map((a) => <ArticleCard key={a.id} article={a} />)}
      </div>
    );
  }
  return (
    <section className="section-block" aria-label={section.title}>
      <SectionHead title={section.title} onMore={more} />
      {body}
    </section>
  );
}

function HomeView() {
  const { boot, bootLoading, bootError, reloadBoot, t, navigate, openArticle, edition } = useNF();
  const homeAds = useAds('home');
  if (bootLoading && !boot) {
    return (
      <div className="wrap page">
        <div className="skeleton" style={{ marginBottom: '1.6rem' }} aria-hidden="true">
          <div className="sk" style={{ height: '24rem' }} />
        </div>
        <SkeletonCards />
      </div>
    );
  }
  if (bootError && !boot) {
    return <div className="wrap page"><ErrorBox error={bootError} onRetry={reloadBoot} /></div>;
  }
  if (!boot) return <div className="wrap page"><LoadingRow /></div>;
  const featured = boot.featured;
  const latest = boot.latest || [];
  const seen = new Set();
  if (featured) seen.add(featured.id);
  latest.slice(0, 5).forEach((a) => seen.add(a.id));
  const sections = (boot.sections || []).filter((s) => s.visible !== false);
  const ads = [...(boot.ads || []), ...homeAds];
  const live = boot.live;
  return (
    <main className="wrap page" id="main">
      {featured && (
        <section className="hero" aria-label="Top story">
          <article className="hero-main">
            {imgSrc(featured.image) && (
              <img src={imgSrc(featured.image)} alt={featured.image?.alt || ''} />
            )}
            <div className="hero-content">
              <span style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}>
                <TypeBadge article={featured} />
                <CatTag article={featured} />
              </span>
              <h1 className="headline">
                <button type="button" onClick={() => openArticle(featured.slug)}>{featured.headline}</button>
              </h1>
              {featured.summary && <p className="summary">{featured.summary}</p>}
              <MetaRow article={featured} showViews />
            </div>
          </article>
          <aside className="hero-side" aria-label={t.latest}>
            <h3 className="side-title"><Zap size={15} aria-hidden="true" /> {t.latest}</h3>
            {latest.slice(0, 5).map((a) => <ListItem key={a.id} article={a} />)}
            <button type="button" className="btn btn-ghost btn-sm" style={{ margin: '0.8rem 1.1rem' }}
              onClick={() => navigate('latest')}>
              {t.viewAll} <ArrowRight size={14} aria-hidden="true" />
            </button>
          </aside>
        </section>
      )}

      {live && (
        <section className="live-banner" style={{ marginTop: '1.8rem' }} aria-label="Live coverage">
          <span className="badge badge-breaking"><span className="live-dot" aria-hidden="true" /> {t.live}</span>
          <h2 style={{ fontSize: 'clamp(1.6rem,3.6vw,2.4rem)', fontWeight: 900, marginBlock: '0.6rem' }}>
            {live.title || live.headline || 'Live coverage'}
          </h2>
          {(live.summary || live.description) && <p>{live.summary || live.description}</p>}
          <button type="button" className="btn btn-gold" style={{ marginTop: '1rem', position: 'relative', zIndex: 1 }}
            onClick={() => navigate('live')}>
            <Radio size={16} aria-hidden="true" /> Follow live updates
          </button>
        </section>
      )}

      {sections.map((section, i) => (
        <React.Fragment key={section.key || i}>
          <SectionArticles section={section} seen={seen} />
          {i === 0 && ads[0] && (
            <div style={{ maxWidth: '46rem', marginInline: 'auto' }}><AdSlot ad={ads[0]} /></div>
          )}
          {i === 1 && <div id="nf-newsletter"><NewsletterBlock /></div>}
        </React.Fragment>
      ))}
      {sections.length <= 1 && <div id="nf-newsletter"><NewsletterBlock /></div>}

      <div className="split section-block">
        <section aria-label={t.mostRead}>
          <SectionHead title={t.mostRead} onMore={() => navigate('trending')} />
          <div className="side-box">
            {(boot.mostRead || []).slice(0, 5).map((a, i) => (
              <RankItem key={a.id} article={a} rank={i + 1} />
            ))}
            {(boot.mostRead || []).length === 0 && (
              <p style={{ padding: '1.1rem', color: 'var(--slate)' }}>Reading charts update as stories are read.</p>
            )}
          </div>
          {(boot.authors || []).length > 0 && (
            <>
              <div style={{ height: '1.6rem' }} />
              <SectionHead title={t.authors} onMore={() => navigate('authors')} />
              <div className="grid-2">
                {boot.authors.slice(0, 4).map((a) => <AuthorMini key={a.id} author={a} />)}
              </div>
            </>
          )}
        </section>
        <aside className="sticky-side">
          {ads[1] && <AdSlot ad={ads[1]} />}
          {(boot.trendingTags || []).length > 0 && (
            <div className="side-box">
              <h3><Flame size={15} aria-hidden="true" /> Trending Topics</h3>
              <div className="tag-cloud">
                {boot.trendingTags.map((tag) => {
                  const label = typeof tag === 'string' ? tag : tag.name || tag.tag;
                  return (
                    <button key={label} type="button" className="chip"
                      onClick={() => navigate('search', { q: label })}>
                      <Tag size={13} aria-hidden="true" /> {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="side-box">
            <h3><Newspaper size={15} aria-hidden="true" /> {t.epaper}</h3>
            <div style={{ padding: '1rem 1.1rem' }}>
              <p style={{ color: 'var(--slate)', fontSize: '0.92rem', marginBottom: '0.8rem' }}>
                Read today&apos;s {t[edition]} edition page by page, exactly as printed.
              </p>
              <button type="button" className="btn btn-navy btn-sm" onClick={() => navigate('epaper')}>
                Open the e-paper <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
function AuthorMini({ author }) {
  const { navigate } = useNF();
  return (
    <article className="card" style={{ padding: '1.1rem' }}>
      <div className="byline">
        <span className="avatar" aria-hidden="true">
          {author.avatar || author.image ? <img src={imgSrc(author.avatar || author.image)} alt="" /> : initials(author.name)}
        </span>
        <span>
          <span className="who">{author.name}</span>
          <br /><span className="role">{author.role || author.title || 'Correspondent'}</span>
        </span>
      </div>
      {author.bio && <p className="summary" style={{ marginTop: '0.6rem' }}>{author.bio}</p>}
      <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start', marginTop: '0.8rem' }}
        onClick={() => navigate('author', { id: author.id })}>
        View profile
      </button>
    </article>
  );
}

/* ---------------- generic listing (category / latest / type / trending) ---------------- */
function ListingView({ title, sub, params, showSort = true, followKind, followId, icon: Icon }) {
  const { edition, user, toast, setAuthModal } = useNF();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState(params.sort || 'latest');
  const [following, setFollowing] = useState(false);
  useEffect(() => { setPage(1); }, [params.category, params.type, params.tag, params.author, edition]);
  const query = { ...params, edition, sort, page, limit: 12 };
  const { data, loading, error, reload } = useAsync(
    () => get(`/articles${qs(query)}`),
    [JSON.stringify(query)]
  );
  const sidebarAds = useAds('sidebar');
  const follow = async () => {
    if (!user) { setAuthModal('login'); return; }
    try {
      await post('/me/follows', { kind: followKind, id: followId });
      setFollowing((f) => !f);
      toast(following ? 'Removed from your follows.' : 'Added to your follows. New stories will appear in your feed.', 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <main className="wrap page" id="main">
      <span className="kicker">{Icon ? <Icon size={14} aria-hidden="true" /> : null} NewsFlow</span>
      <h1 className="page-title">{title}</h1>
      <div className="gold-rule" aria-hidden="true" />
      {sub && <p className="page-sub">{sub}</p>}
      <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1.4rem' }}>
        {followKind && (
          <button type="button" className={`btn btn-sm ${following ? 'btn-navy' : 'btn-gold'}`}
            aria-pressed={following} onClick={follow}>
            {following ? <Check size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
            {following ? 'Following' : `Follow ${title}`}
          </button>
        )}
        {showSort && (
          <span className="seg" role="group" aria-label="Sort stories">
            <button type="button" aria-pressed={sort === 'latest'} onClick={() => { setSort('latest'); setPage(1); }}>
              Latest first
            </button>
            <button type="button" aria-pressed={sort === 'mostread'} onClick={() => { setSort('mostread'); setPage(1); }}>
              Most read
            </button>
          </span>
        )}
        {data && <span style={{ color: 'var(--slate)', fontSize: '0.9rem' }}>{fmtNum(data.total)} stories</span>}
      </div>
      {loading && !data ? <SkeletonCards /> : error ? <ErrorBox error={error} onRetry={reload} />
        : !data || data.items.length === 0 ? (
          <StateBox title="No stories here yet"
            message="Our reporters are working on it. Check the latest headlines in the meantime." />
        ) : (
          <div className="split">
            <div>
              <div className="grid-2">
                {data.items.map((a) => (
                  <ArticleCard key={a.id} article={a}
                    variant={params.type === 'opinion' ? 'opinion' : 'standard'} />
                ))}
              </div>
              <Pagination page={data.page} pages={data.pages} onPage={(p) => { setPage(p); window.scrollTo({ top: 0 }); }} />
            </div>
            <aside className="sticky-side">
              {sidebarAds[0] && <AdSlot ad={sidebarAds[0]} />}
              <NewsletterBlock compact />
            </aside>
          </div>
        )}
    </main>
  );
}

/* ---------------- article reading ---------------- */
function renderInline(text) {
  // Supports **bold**, *italic* and [label](url) written by the newsroom editor.
  const parts = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0; let m;
  const str = String(text || '');
  while ((m = re.exec(str)) !== null) {
    if (m.index > last) parts.push(str.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) parts.push(<strong key={m.index}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('[')) {
      const label = tok.slice(1, tok.indexOf(']'));
      const href = tok.slice(tok.indexOf('(') + 1, -1);
      parts.push(<a key={m.index} href={href} target="_blank" rel="noreferrer"
        style={{ color: 'var(--accent-ink)', textDecoration: 'underline', textUnderlineOffset: 3 }}>{label}</a>);
    } else parts.push(<em key={m.index}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < str.length) parts.push(str.slice(last));
  return parts;
}
function ArticleBody({ blocks, onZoom }) {
  let h2Count = 0;
  return (
    <div className="article-body">
      {(blocks || []).map((b, i) => {
        if (b.type === 'h2') {
          h2Count += 1;
          return <h2 key={i} id={`nf-h2-${h2Count}`}>{renderInline(b.text)}</h2>;
        }
        if (b.type === 'quote') return <blockquote key={i}>{renderInline(b.text)}</blockquote>;
        if (b.type === 'list') {
          const items = b.items || [];
          return (
            <ul key={i}>{items.map((it, j) => <li key={j}>{renderInline(it)}</li>)}</ul>
          );
        }
        if (b.type === 'image') {
          const src = imgSrc(b.src || b.image || b);
          if (!src) return null;
          return (
            <figure key={i}>
              <button type="button" style={{ padding: 0, width: '100%', cursor: 'zoom-in' }}
                onClick={() => onZoom({ src, caption: b.caption, credit: b.credit })}
                aria-label="Enlarge image">
                <img src={src} alt={b.alt || b.caption || ''} loading="lazy" />
              </button>
              {b.caption && <figcaption className="figcap">{b.caption}</figcaption>}
            </figure>
          );
        }
        if (b.type === 'table') {
          const rows = b.rows || b.items || [];
          if (!rows.length) return null;
          const [head, ...rest] = rows;
          return (
            <div key={i} style={{ overflowX: 'auto' }}>
              <table>
                <thead><tr>{(Array.isArray(head) ? head : [head]).map((c, j) => <th key={j}>{c}</th>)}</tr></thead>
                <tbody>
                  {rest.map((row, r) => (
                    <tr key={r}>{(Array.isArray(row) ? row : [row]).map((c, j) => <td key={j}>{c}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return <p key={i}>{renderInline(b.text)}</p>;
      })}
    </div>
  );
}

function ShareButtons({ article }) {
  const { toast, t } = useNF();
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const text = encodeURIComponent(article.headline || 'NewsFlow');
  const enc = encodeURIComponent(url);
  const links = [
    { label: 'WhatsApp', icon: <MessageCircle size={16} aria-hidden="true" />, href: `https://wa.me/?text=${text}%20${enc}` },
    { label: 'Facebook', icon: <SocialIcon name="facebook" size={15} />, href: `https://www.facebook.com/sharer/sharer.php?u=${enc}` },
    { label: 'X', icon: <SocialIcon name="x" size={14} />, href: `https://twitter.com/intent/tweet?text=${text}&url=${enc}` },
    { label: 'LinkedIn', icon: <SocialIcon name="linkedin" size={15} />, href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc}` },
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied to your clipboard.', 'success');
    } catch { toast('Copying was blocked by the browser. The address bar has the link.', 'error'); }
  };
  return (
    <span style={{ display: 'inline-flex', gap: '0.25rem', flexWrap: 'wrap', alignItems: 'center' }}
      role="group" aria-label={t.share}>
      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--slate)', marginInlineEnd: '0.2rem' }}>
        {t.share}
      </span>
      {links.map((l) => (
        <a key={l.label} className="tool-btn" href={l.href} target="_blank" rel="noreferrer"
          aria-label={`Share on ${l.label}`}>{l.icon}<span className="hide-mobile">{l.label}</span></a>
      ))}
      <button type="button" className="tool-btn" onClick={copy}>
        <Link2 size={16} aria-hidden="true" /> Copy link
      </button>
      <button type="button" className="tool-btn" onClick={() => window.print()}>
        <Printer size={16} aria-hidden="true" /> Print
      </button>
    </span>
  );
}

function ArticleView({ slug }) {
  const {
    t, lang, user, toast, navigate, openArticle, setAuthModal, setCompactTitle, theme, toggleTheme,
  } = useNF();
  const { data, loading, error, reload } = useAsync(() => get(`/articles/${encodeURIComponent(slug)}`), [slug]);
  const [progress, setProgress] = useState(0);
  const [fontStep, setFontStep] = useState(() => Number(localStorage.getItem('nf-read-size') || 0));
  const [tone, setTone] = useState('paper'); // paper | sepia (dark follows site theme)
  const [zoom, setZoom] = useState(null);
  const [bookmarked, setBookmarked] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportText, setReportText] = useState('');
  const articleAds = useAds('article');
  const article = data?.article;

  useEffect(() => {
    setBookmarked(false); setLiked(false); setTone('paper'); setSpeaking(false);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, [slug]);
  useEffect(() => { if (article) { setLikeCount(article.likes || 0); setCompactTitle(article.headline); } }, [article, setCompactTitle]);
  useEffect(() => () => setCompactTitle(''), [setCompactTitle]);
  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setProgress(max > 0 ? Math.min(100, (el.scrollTop / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }, []);

  if (loading && !data) {
    return (
      <main className="wrap page" id="main" aria-busy="true">
        <div style={{ maxWidth: '760px', marginInline: 'auto' }}>
          <div className="sk sk-line" style={{ width: '30%', marginBottom: '1rem' }} />
          <div className="sk sk-line" style={{ width: '100%', height: '2.6rem', marginBottom: '0.7rem' }} />
          <div className="sk sk-line" style={{ width: '85%', height: '2.6rem', marginBottom: '1.4rem' }} />
          <div className="sk" style={{ height: '22rem', marginBottom: '1.4rem' }} />
          <div className="sk sk-line" style={{ width: '100%', marginBottom: '0.6rem' }} />
          <div className="sk sk-line" style={{ width: '96%', marginBottom: '0.6rem' }} />
          <div className="sk sk-line" style={{ width: '90%' }} />
        </div>
      </main>
    );
  }
  if (error || !article) {
    return (
      <main className="wrap page" id="main">
        <StateBox icon={SearchX} title="This story could not be found"
          message={error?.message || 'It may have been moved or withdrawn by the editors.'}
          action={(
            <span style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button type="button" className="btn btn-navy" onClick={reload}>
                <RefreshCw size={15} aria-hidden="true" /> {t.retry}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => navigate('latest')}>
                Read the latest headlines
              </button>
            </span>
          )} />
      </main>
    );
  }

  const readSize = 18 + fontStep * 2;
  const h2s = (article.body || []).filter((b) => b.type === 'h2');
  const heroSrc = imgSrc(article.image);
  const requireAuth = (fn) => () => { if (!user) { setAuthModal('login'); return; } fn(); };

  const toggleBookmark = requireAuth(async () => {
    try {
      if (bookmarked) { await del(`/me/bookmarks/${article.id}`); setBookmarked(false); toast('Removed from your bookmarks.'); }
      else { await post('/me/bookmarks', { articleId: article.id }); setBookmarked(true); toast('Saved to your bookmarks.', 'success'); }
    } catch (err) { toast(err.message, 'error'); }
  });
  const toggleLike = requireAuth(async () => {
    try {
      const res = await post(`/articles/${article.id}/like`);
      setLiked((v) => !v);
      if (res && typeof res.likes === 'number') setLikeCount(res.likes);
      else setLikeCount((c) => c + (liked ? -1 : 1));
    } catch (err) { toast(err.message, 'error'); }
  });
  const listen = () => {
    if (!('speechSynthesis' in window)) { toast('Listening is not supported in this browser.', 'error'); return; }
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const text = [article.headline, article.summary,
      ...(article.body || []).filter((b) => b.type === 'p' || b.type === 'h2').map((b) => b.text),
    ].filter(Boolean).join('. ');
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = article.language === 'ur' || lang === 'ur' ? 'ur-PK' : 'en-GB';
    utter.rate = 1;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    setSpeaking(true);
    toast('Reading the article aloud. Tap again to stop.');
  };
  const submitReport = async (e) => {
    e.preventDefault();
    if (!reportText.trim()) return;
    try {
      await post(`/articles/${article.id}/report-correction`, { message: reportText.trim() });
      setReportOpen(false); setReportText('');
      toast('Thank you. Our standards desk will review the correction.', 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
  const changeFont = (delta) => {
    setFontStep((s) => {
      const next = Math.max(-2, Math.min(4, s + delta));
      localStorage.setItem('nf-read-size', String(next));
      return next;
    });
  };

  return (
    <main id="main" className="article-shell" data-tone={tone === 'sepia' && theme !== 'dark' ? 'sepia' : 'paper'}
      style={{ '--read-size': `${readSize}px` }}>
      <div className="progress-bar" style={{ width: `${progress}%` }} role="progressbar"
        aria-label="Reading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} />
      <div className="wrap page" style={{ paddingTop: 0 }}>
        <article>
          <header className="article-head">
            <span style={{ display: 'inline-flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => navigate('category', { slug: article.category })}
                style={{ padding: 0 }} aria-label={`More ${article.categoryName || article.category} stories`}>
                <CatTag article={article} />
              </button>
              <TypeBadge article={article} />
              {article.edition && <span className="badge badge-soft">{titleCase(article.edition)} edition</span>}
            </span>
            <h1>{article.headline}</h1>
            {(article.subheadline || article.summary) && (
              <p className="article-dek">{article.subheadline || article.summary}</p>
            )}
            {article.urdu && (
              <div className="article-urdu-head" dir="rtl" lang="ur">
                <h2>{article.urdu.headline}</h2>
                {article.urdu.summary && <p>{article.urdu.summary}</p>}
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', marginTop: '1.3rem' }}>
              <div className="byline">
                <span className="avatar" aria-hidden="true">{initials(article.authorName)}</span>
                <span>
                  <span className="who">{article.authorName || 'NewsFlow Staff'}</span>
                  <br />
                  <span className="role">
                    Published {fmtDateTime(article.publishedAt, lang)}
                    {article.updatedAt && article.updatedAt !== article.publishedAt
                      ? ` · Updated ${fmtDateTime(article.updatedAt, lang)}` : ''}
                  </span>
                </span>
              </div>
              <span style={{ marginInlineStart: 'auto' }}><MetaRow article={article} showViews /></span>
            </div>

            <div className="article-toolbar" role="toolbar" aria-label="Reading tools">
              <button type="button" className="tool-btn" aria-pressed={bookmarked} onClick={toggleBookmark}>
                <Bookmark size={16} aria-hidden="true" fill={bookmarked ? 'currentColor' : 'none'} />
                {bookmarked ? 'Saved' : 'Save'}
              </button>
              <button type="button" className="tool-btn" aria-pressed={liked} onClick={toggleLike}>
                <Heart size={16} aria-hidden="true" fill={liked ? 'var(--red)' : 'none'}
                  color={liked ? 'var(--red)' : 'currentColor'} />
                {fmtNum(likeCount)}
              </button>
              <button type="button" className="tool-btn" aria-pressed={speaking} onClick={listen}>
                {speaking ? <VolumeX size={16} aria-hidden="true" /> : <Headphones size={16} aria-hidden="true" />}
                {speaking ? 'Stop' : 'Listen'}
              </button>
              <span className="sep" aria-hidden="true" />
              <button type="button" className="tool-btn" onClick={() => changeFont(-1)} aria-label="Decrease text size">
                <Type size={14} aria-hidden="true" /><Minus size={12} aria-hidden="true" />
              </button>
              <span aria-live="polite" style={{ fontSize: '0.82rem', color: 'var(--slate)', minWidth: '2.6rem', textAlign: 'center' }}>
                {readSize}px
              </span>
              <button type="button" className="tool-btn" onClick={() => changeFont(1)} aria-label="Increase text size">
                <Type size={18} aria-hidden="true" /><Plus size={12} aria-hidden="true" />
              </button>
              <span className="sep" aria-hidden="true" />
              <span className="seg" role="group" aria-label="Reading tone">
                <button type="button" aria-pressed={theme === 'light' && tone === 'paper'}
                  onClick={() => { if (theme === 'dark') toggleTheme(); setTone('paper'); }}>Light</button>
                <button type="button" aria-pressed={theme === 'light' && tone === 'sepia'}
                  onClick={() => { if (theme === 'dark') toggleTheme(); setTone('sepia'); }}>Sepia</button>
                <button type="button" aria-pressed={theme === 'dark'}
                  onClick={() => { if (theme !== 'dark') toggleTheme(); }}>Dark</button>
              </span>
              <span className="spacer" />
              <ShareButtons article={article} />
            </div>
          </header>

          {heroSrc && (
            <figure className="article-hero">
              <button type="button" onClick={() => setZoom({
                src: heroSrc, caption: article.image?.caption, credit: article.image?.credit,
              })} aria-label="Enlarge the main image">
                <img src={heroSrc} alt={article.image?.alt || ''} />
              </button>
              {(article.image?.caption || article.image?.credit) && (
                <figcaption className="figcap">
                  <span>{article.image.caption}</span>
                  {article.image.credit && <span className="credit">{article.image.credit}</span>}
                </figcaption>
              )}
            </figure>
          )}

          <div className="article-grid">
            <nav className="toc" aria-label="In this story">
              {h2s.length > 1 && (
                <>
                  <h3>In this story</h3>
                  {h2s.map((h, i) => (
                    <a key={i} href={`#nf-h2-${i + 1}`}
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById(`nf-h2-${i + 1}`)?.scrollIntoView({
                          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
                        });
                      }}>{h.text}</a>
                  ))}
                </>
              )}
            </nav>
            <div>
              <ArticleBody blocks={article.body} onZoom={setZoom} />

              {article.factCheck && (
                <div className="factcheck" role="note">
                  <ShieldCheck size={22} className="fc-icon" aria-hidden="true" />
                  <span>
                    <strong>Fact-check: </strong>
                    {typeof article.factCheck === 'string'
                      ? article.factCheck
                      : article.factCheck.note || article.factCheck.status || 'Verified by the NewsFlow standards desk.'}
                    {article.factCheck?.verdict && <> Verdict: <strong>{article.factCheck.verdict}</strong>.</>}
                  </span>
                </div>
              )}

              {(article.tags || []).length > 0 && (
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '1.6rem' }}
                  aria-label="Topics">
                  {article.tags.map((tag) => (
                    <button key={tag} type="button" className="chip"
                      onClick={() => navigate('search', { q: tag })}>
                      <Tag size={13} aria-hidden="true" /> {tag}
                    </button>
                  ))}
                </div>
              )}

              {(article.sources || []).length > 0 && (
                <section className="sources-box" aria-label="Sources">
                  <h3>Sources</h3>
                  <ul>
                    {article.sources.map((s, i) => (
                      <li key={i}>
                        {s.url
                          ? <a href={s.url} target="_blank" rel="noreferrer">{s.label || s.url}</a>
                          : (s.label || s)}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '1.8rem' }}>
                <button type="button" className="btn btn-ghost btn-sm"
                  onClick={requireAuth(() => setReportOpen(true))}>
                  <Flag size={15} aria-hidden="true" /> Report a correction
                </button>
                {article.version != null && (
                  <span style={{ color: 'var(--slate)', fontSize: '0.85rem', alignSelf: 'center' }}>
                    Version {article.version} · Corrections are noted publicly.
                  </span>
                )}
              </div>

              <AuthorBox article={article} />
              {articleAds[0] && <div style={{ marginTop: '1.6rem' }}><AdSlot ad={articleAds[0]} /></div>}
              <Comments articleId={article.id} />
            </div>
            <span aria-hidden="true" />
          </div>

          {(data.prev || data.next) && (
            <nav className="prev-next" aria-label="More stories" style={{ maxWidth: '62rem', marginInline: 'auto' }}>
              {data.prev ? (
                <button type="button" onClick={() => openArticle(data.prev.slug)}>
                  <span className="dir"><ArrowLeft size={14} aria-hidden="true" /> Previous story</span>
                  <span className="hl">{data.prev.headline}</span>
                </button>
              ) : <span />}
              {data.next && (
                <button type="button" className="next" onClick={() => openArticle(data.next.slug)}>
                  <span className="dir">Next story <ArrowRight size={14} aria-hidden="true" /></span>
                  <span className="hl">{data.next.headline}</span>
                </button>
              )}
            </nav>
          )}

          {(data.related || []).length > 0 && (
            <section className="section-block" aria-label={t.related}>
              <SectionHead title={t.related} />
              <div className="grid-3">
                {data.related.slice(0, 6).map((a) => <ArticleCard key={a.id} article={a} />)}
              </div>
            </section>
          )}
        </article>
      </div>

      {zoom && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setZoom(null); }}>
          <figure className="modal image-zoom" role="dialog" aria-modal="true" aria-label="Enlarged image"
            style={{ margin: 0 }}>
            <button type="button" className="icon-btn modal-close" onClick={() => setZoom(null)} aria-label={t.close}>
              <X size={20} aria-hidden="true" />
            </button>
            <img src={zoom.src} alt={zoom.caption || ''} />
            {(zoom.caption || zoom.credit) && (
              <figcaption className="figcap">
                <span>{zoom.caption}</span>
                {zoom.credit && <span className="credit">{zoom.credit}</span>}
              </figcaption>
            )}
          </figure>
        </div>
      )}
      {reportOpen && (
        <Modal title="Report a correction"
          sub="Tell our standards desk what is wrong and, if you can, link to the correct source."
          onClose={() => setReportOpen(false)}>
          <form onSubmit={submitReport}>
            <div className="field">
              <label htmlFor="nf-report">What needs correcting?</label>
              <textarea id="nf-report" required value={reportText}
                onChange={(e) => setReportText(e.target.value)} />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setReportOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-navy">
                <Send size={15} aria-hidden="true" /> Send to standards desk
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}

function AuthorBox({ article }) {
  const { navigate, user, toast, setAuthModal } = useNF();
  const [following, setFollowing] = useState(false);
  const authorId = article.authorId || article.author?.id;
  const follow = async () => {
    if (!user) { setAuthModal('login'); return; }
    if (!authorId) { toast('Author profile is not available for this story.', 'error'); return; }
    try {
      await post('/me/follows', { kind: 'author', id: authorId });
      setFollowing((f) => !f);
      toast(following ? 'Unfollowed.' : `Following ${article.authorName}.`, 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <section className="author-box" aria-label="About the author">
      <span className="avatar" aria-hidden="true">{initials(article.authorName)}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <span className="kicker">Written by</span>
        <h3>{article.authorName || 'NewsFlow Staff'}</h3>
        <p>
          {article.authorBio || article.author?.bio
            || 'Reporting for NewsFlow with a focus on verified facts and clear context.'}
        </p>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {authorId && (
            <button type="button" className="btn btn-ghost btn-sm"
              onClick={() => navigate('author', { id: authorId })}>
              More from this author
            </button>
          )}
          <button type="button" className={`btn btn-sm ${following ? 'btn-navy' : 'btn-gold'}`}
            aria-pressed={following} onClick={follow}>
            {following ? <Check size={14} aria-hidden="true" /> : <UserPlus size={14} aria-hidden="true" />}
            {following ? 'Following' : 'Follow author'}
          </button>
        </span>
      </div>
    </section>
  );
}

/* ---------------- comments ---------------- */
function CommentItem({ comment, articleId, onChanged, depth = 0 }) {
  const { user, toast, setAuthModal, confirm } = useNF();
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [likes, setLikes] = useState(comment.likes || 0);
  const [liked, setLiked] = useState(false);
  const requireAuth = (fn) => () => { if (!user) { setAuthModal('login'); return; } fn(); };
  const like = requireAuth(async () => {
    try {
      const res = await post(`/comments/${comment.id}/like`);
      setLiked((v) => !v);
      if (res && typeof res.likes === 'number') setLikes(res.likes);
      else setLikes((c) => c + (liked ? -1 : 1));
    } catch (err) { toast(err.message, 'error'); }
  });
  const report = requireAuth(async () => {
    const ok = await confirm({
      title: 'Report this comment?',
      message: 'Our moderation team will review it against the community standards.',
      confirmLabel: 'Report comment',
    });
    if (!ok) return;
    try {
      await post(`/comments/${comment.id}/report`);
      toast('Reported. Thank you for keeping the conversation civil.', 'success');
    } catch (err) { toast(err.message, 'error'); }
  });
  const sendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    try {
      await post(`/articles/${articleId}/comments`, { body: replyText.trim(), parentId: comment.id });
      setReplyText(''); setReplyOpen(false);
      toast('Reply posted.', 'success');
      onChanged();
    } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <div>
      <div className="comment">
        <span className="avatar" aria-hidden="true">{initials(comment.authorName)}</span>
        <div className="comment-main">
          <div className="comment-head">
            <span className="name">{comment.authorName || 'Reader'}</span>
            {comment.verified && (
              <span className="verified-badge"><BadgeCheck size={14} aria-hidden="true" /> Verified reader</span>
            )}
            <time dateTime={comment.createdAt}>{timeAgo(comment.createdAt)}</time>
          </div>
          <p className="comment-body">{comment.body}</p>
          <div className="comment-actions">
            <button type="button" onClick={like} aria-pressed={liked} aria-label="Like this comment">
              <ThumbsUp size={14} aria-hidden="true" fill={liked ? 'currentColor' : 'none'} /> {fmtNum(likes)}
            </button>
            {depth < 2 && (
              <button type="button" onClick={requireAuth(() => setReplyOpen((o) => !o))} aria-expanded={replyOpen}>
                <Reply size={14} aria-hidden="true" /> Reply
              </button>
            )}
            <button type="button" onClick={report}>
              <Flag size={14} aria-hidden="true" /> Report
            </button>
          </div>
          {replyOpen && (
            <form className="comment-form" onSubmit={sendReply} style={{ marginBlock: '0.7rem' }}>
              <label className="sr-only" htmlFor={`reply-${comment.id}`}>Your reply</label>
              <textarea id={`reply-${comment.id}`} value={replyText} required
                onChange={(e) => setReplyText(e.target.value)} />
              <button type="submit" className="btn btn-navy btn-sm" style={{ alignSelf: 'flex-start' }}>
                <Send size={14} aria-hidden="true" /> Post
              </button>
            </form>
          )}
        </div>
      </div>
      {(comment.replies || []).length > 0 && (
        <div className="comment-replies">
          {comment.replies.map((r) => (
            <CommentItem key={r.id} comment={r} articleId={articleId} onChanged={onChanged} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
function Comments({ articleId }) {
  const { t, user, toast, setAuthModal } = useNF();
  const { data, loading, error, reload } = useAsync(
    () => get(`/articles/${articleId}/comments`), [articleId]
  );
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const comments = data?.comments || [];
  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      await post(`/articles/${articleId}/comments`, { body: text.trim() });
      setText('');
      toast('Comment posted.', 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <section className="comments" aria-label={t.comments}>
      <SectionHead title={`${t.comments}${comments.length ? ` (${comments.length})` : ''}`} />
      <p style={{ color: 'var(--slate)', fontSize: '0.9rem' }}>
        Be civil, stay on topic, and back claims with sources. Comments are moderated.
      </p>
      {user ? (
        <form className="comment-form" onSubmit={submit}>
          <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <label className="sr-only" htmlFor="nf-comment">Join the discussion</label>
            <textarea id="nf-comment" value={text} required maxLength={2000}
              onChange={(e) => setText(e.target.value)} />
            <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--slate)', fontSize: '0.8rem' }}>{text.length}/2000</span>
              <button type="submit" className="btn btn-navy btn-sm" disabled={busy || !text.trim()}>
                <Send size={14} aria-hidden="true" /> {busy ? 'Posting…' : 'Post comment'}
              </button>
            </span>
          </div>
        </form>
      ) : (
        <div className="state-box" style={{ padding: '1.6rem', marginBlock: '1.2rem' }}>
          <MessageCircle size={30} className="state-icon" aria-hidden="true" />
          <h3>Join the discussion</h3>
          <p>Sign in to comment, reply and follow authors.</p>
          <button type="button" className="btn btn-gold" onClick={() => setAuthModal('login')}>
            <LogIn size={15} aria-hidden="true" /> {t.signIn}
          </button>
        </div>
      )}
      {loading ? <LoadingRow label="Loading comments…" />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : comments.length === 0 ? (
            <p style={{ color: 'var(--slate)', paddingBlock: '1rem' }}>
              No comments yet. Yours could be the first thoughtful one.
            </p>
          ) : comments.map((c) => (
            <CommentItem key={c.id} comment={c} articleId={articleId} onChanged={reload} />
          ))}
    </section>
  );
}

/* ---------------- search + archives ---------------- */
function SearchView({ initialQ = '', archives = false }) {
  const { boot, t } = useNF();
  const [q, setQ] = useState(initialQ);
  const [submitted, setSubmitted] = useState(initialQ);
  const [category, setCategory] = useState('');
  const [author, setAuthor] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('relevance');
  const authors = useAsync(() => get('/authors').then((d) => d.authors || d.items || []), []);
  const active = archives ? true : submitted.trim().length > 0;
  const query = { q: submitted, category, author, from, to, sort };
  const { data, loading, error, reload } = useAsync(
    () => (active ? get(`/search${qs(query)}`) : Promise.resolve(null)),
    [JSON.stringify(query), active]
  );
  const submit = (e) => { e.preventDefault(); setSubmitted(q.trim()); };
  return (
    <main className="wrap page" id="main">
      <div className="search-hero">
        <span className="kicker">{archives ? 'NewsFlow Archives' : 'Search NewsFlow'}</span>
        <h1 className="page-title">{archives ? 'Browse the archive' : 'Find a story'}</h1>
        <p className="page-sub" style={{ marginInline: 'auto' }}>
          {archives
            ? 'Every published edition, searchable by date, section and author.'
            : 'Search headlines, topics, places and people across every edition.'}
        </p>
        <form className="search-big" onSubmit={submit} role="search">
          <label className="sr-only" htmlFor="nf-search-q">{t.searchNews}</label>
          <input id="nf-search-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="submit" className="btn btn-navy">
            <Search size={17} aria-hidden="true" /> {t.search}
          </button>
        </form>
      </div>
      <form className="filter-bar" onSubmit={submit} aria-label="Search filters">
        <Filter size={17} aria-hidden="true" style={{ color: 'var(--accent-ink)' }} />
        <label className="sr-only" htmlFor="nf-f-cat">Section</label>
        <select id="nf-f-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All sections</option>
          {(boot?.categories || []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <label className="sr-only" htmlFor="nf-f-author">Author</label>
        <select id="nf-f-author" value={author} onChange={(e) => setAuthor(e.target.value)}>
          <option value="">All authors</option>
          {(authors.data || []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <label style={{ fontSize: '0.85rem', color: 'var(--slate)' }}>
          From{' '}
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        </label>
        <label style={{ fontSize: '0.85rem', color: 'var(--slate)' }}>
          To{' '}
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
        </label>
        <span className="grow" />
        <span className="seg" role="group" aria-label="Sort results">
          <button type="button" aria-pressed={sort === 'relevance'} onClick={() => setSort('relevance')}>Relevance</button>
          <button type="button" aria-pressed={sort === 'latest'} onClick={() => setSort('latest')}>Latest</button>
        </span>
        {(category || author || from || to) && (
          <button type="button" className="btn btn-ghost btn-sm"
            onClick={() => { setCategory(''); setAuthor(''); setFrom(''); setTo(''); }}>
            <X size={14} aria-hidden="true" /> Clear filters
          </button>
        )}
      </form>
      {!active ? (
        <StateBox icon={Search} title="What are you looking for?"
          message="Try a topic like “economy”, a place, or an author's name." />
      ) : loading && !data ? <SkeletonCards />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : !data || (data.items || []).length === 0 ? (
            <StateBox title="No matches found"
              message={`Nothing matched “${submitted}” with those filters. Try fewer words or a wider date range.`} />
          ) : (
            <>
              <p style={{ color: 'var(--slate)', marginBottom: '1.1rem' }} role="status">
                {fmtNum(data.total ?? data.items.length)} result{(data.total ?? data.items.length) === 1 ? '' : 's'}
                {submitted ? <> for “<strong>{submitted}</strong>”</> : null}
              </p>
              <div className="grid-3">
                {data.items.map((a) => <ArticleCard key={a.id} article={a} />)}
              </div>
            </>
          )}
    </main>
  );
}

/* ---------------- live coverage ---------------- */
function LiveView() {
  const { t, lang } = useNF();
  const [auto, setAuto] = useState(true);
  const { data, loading, error, reload } = useAsync(() => get('/live'), []);
  useEffect(() => {
    if (!auto) return undefined;
    const id = setInterval(reload, 30000);
    return () => clearInterval(id);
  }, [auto, reload]);
  const event = data?.event;
  const updates = [...(data?.updates || [])].sort(
    (a, b) => new Date(b.time || b.createdAt) - new Date(a.time || a.createdAt)
  );
  return (
    <main className="wrap page" id="main">
      <div className="live-banner">
        <span className="badge badge-breaking"><span className="live-dot" aria-hidden="true" /> {t.live}</span>
        <h1>{event?.title || event?.headline || 'Live coverage'}</h1>
        <p>{event?.summary || event?.description
          || 'Minute-by-minute reporting from NewsFlow correspondents, verified before publication.'}</p>
        {event?.startedAt && (
          <p style={{ marginTop: '0.7rem', fontSize: '0.88rem' }}>
            Coverage began {fmtDateTime(event.startedAt, lang)}
            {event.location ? ` · ${event.location}` : ''}
          </p>
        )}
      </div>
      <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1.6rem' }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
          <RefreshCw size={15} aria-hidden="true" /> Refresh now
        </button>
        <Toggle checked={auto} onChange={setAuto} label="Auto-refresh every 30 seconds" />
      </div>
      {loading && !data ? <LoadingRow label="Connecting to the live desk…" />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : updates.length === 0 ? (
            <StateBox icon={Radio} title="No live event right now"
              message="When a major story breaks, rolling coverage will appear here. The latest headlines are always on the front page." />
          ) : (
            <div className="live-timeline" aria-live="polite">
              {updates.map((u) => (
                <article className="live-update" key={u.id}>
                  <time dateTime={u.time || u.createdAt}>
                    {new Date(u.time || u.createdAt).toLocaleTimeString(
                      lang === 'ur' ? 'ur-PK' : 'en-GB', { hour: 'numeric', minute: '2-digit' }
                    )}
                  </time>
                  {u.reporter && <span className="reporter">{u.reporter}</span>}
                  <p>{u.text}</p>
                </article>
              ))}
            </div>
          )}
    </main>
  );
}

/* ---------------- authors ---------------- */
function AuthorsView() {
  const { t, navigate } = useNF();
  const { data, loading, error, reload } = useAsync(
    () => get('/authors').then((d) => d.authors || d.items || []), []
  );
  return (
    <main className="wrap page" id="main">
      <span className="kicker">The Newsroom</span>
      <h1 className="page-title">{t.authors}</h1>
      <div className="gold-rule" aria-hidden="true" />
      <p className="page-sub">Reporters, correspondents and columnists behind NewsFlow coverage.</p>
      {loading ? <SkeletonCards />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : !data || data.length === 0 ? (
            <StateBox icon={Users} title="Author profiles are being updated"
              message="Check back shortly for the full newsroom directory." />
          ) : (
            <div className="grid-3">
              {data.map((a) => (
                <article className="card" key={a.id} style={{ padding: '1.4rem' }}>
                  <div className="byline">
                    <span className="avatar" style={{ width: '3.6rem', height: '3.6rem', fontSize: '1.3rem' }} aria-hidden="true">
                      {a.avatar || a.image ? <img src={imgSrc(a.avatar || a.image)} alt="" /> : initials(a.name)}
                    </span>
                    <span>
                      <span className="who" style={{ fontSize: '1.1rem' }}>{a.name}</span>
                      <br /><span className="role">{a.role || a.title || 'Correspondent'}</span>
                    </span>
                  </div>
                  {a.bio && <p className="summary" style={{ marginTop: '0.8rem' }}>{a.bio}</p>}
                  <div className="meta-row">
                    {a.articleCount != null && <span><FileText size={13} aria-hidden="true" /> {fmtNum(a.articleCount)} stories</span>}
                    {a.beat && <span><Tag size={13} aria-hidden="true" /> {a.beat}</span>}
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm"
                    style={{ alignSelf: 'flex-start', marginTop: '0.9rem' }}
                    onClick={() => navigate('author', { id: a.id })}>
                    View profile <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
          )}
    </main>
  );
}
function AuthorView({ id }) {
  const { user, toast, setAuthModal, navigate } = useNF();
  const { data, loading, error, reload } = useAsync(() => get(`/authors/${encodeURIComponent(id)}`), [id]);
  const [following, setFollowing] = useState(false);
  if (loading && !data) return <main className="wrap page" id="main"><SkeletonCards /></main>;
  if (error || !data?.author) {
    return (
      <main className="wrap page" id="main">
        <StateBox icon={User} title="Author not found" message={error?.message}
          action={<button type="button" className="btn btn-navy" onClick={() => navigate('authors')}>All authors</button>} />
      </main>
    );
  }
  const author = data.author;
  const follow = async () => {
    if (!user) { setAuthModal('login'); return; }
    try {
      await post('/me/follows', { kind: 'author', id: author.id });
      setFollowing((f) => !f);
      toast(following ? `Unfollowed ${author.name}.` : `Following ${author.name}.`, 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <main className="wrap page" id="main">
      <div className="author-box" style={{ marginTop: 0, marginBottom: '2rem' }}>
        <span className="avatar" style={{ width: '5.4rem', height: '5.4rem', fontSize: '2rem' }} aria-hidden="true">
          {author.avatar || author.image ? <img src={imgSrc(author.avatar || author.image)} alt="" /> : initials(author.name)}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <span className="kicker">{author.role || author.title || 'Correspondent'}</span>
          <h1 className="page-title" style={{ fontSize: 'clamp(1.9rem,4vw,2.7rem)' }}>{author.name}</h1>
          {author.bio && <p style={{ color: 'var(--slate)', maxWidth: '44rem' }}>{author.bio}</p>}
          <span style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '1rem' }}>
            <button type="button" className={`btn btn-sm ${following ? 'btn-navy' : 'btn-gold'}`}
              aria-pressed={following} onClick={follow}>
              {following ? <Check size={15} aria-hidden="true" /> : <UserPlus size={15} aria-hidden="true" />}
              {following ? 'Following' : `Follow ${author.name.split(' ')[0]}`}
            </button>
            {author.email && (
              <a className="btn btn-ghost btn-sm" href={`mailto:${author.email}`}>
                <Mail size={15} aria-hidden="true" /> Email the author
              </a>
            )}
            {author.twitter && (
              <a className="btn btn-ghost btn-sm" href={author.twitter} target="_blank" rel="noreferrer">
                <SocialIcon name="x" size={14} /> On X
              </a>
            )}
          </span>
        </div>
      </div>
      <SectionHead title={`Latest from ${author.name}`} />
      {(data.articles || []).length === 0 ? (
        <StateBox icon={FileText} title="No published stories yet"
          message="New reporting from this author will appear here." />
      ) : (
        <div className="grid-3">
          {data.articles.map((a) => <ArticleCard key={a.id} article={a} />)}
        </div>
      )}
    </main>
  );
}

/* ---------------- e-paper ---------------- */
function EpaperView() {
  const { t, lang, openArticle, toast } = useNF();
  const { data, loading, error, reload } = useAsync(() => get('/epaper'), []);
  const editions = data?.editions || [];
  const [editionIdx, setEditionIdx] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);
  const [zoom, setZoom] = useState(1);
  const stageRef = useRef(null);
  const edition = editions[Math.min(editionIdx, Math.max(0, editions.length - 1))];
  const pages = edition?.pages || [];
  const page = pages[Math.min(pageIdx, Math.max(0, pages.length - 1))];
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stageRef.current?.requestFullscreen();
    } catch { toast('Fullscreen is not available in this browser.', 'error'); }
  };
  return (
    <main className="wrap page" id="main">
      <span className="kicker"><Newspaper size={14} aria-hidden="true" /> NewsFlow</span>
      <h1 className="page-title">{t.epaper}</h1>
      <div className="gold-rule" aria-hidden="true" />
      <p className="page-sub">The printed paper, page by page — pick an edition and turn the pages.</p>
      {loading ? <LoadingRow label="Fetching today's paper…" />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : editions.length === 0 ? (
            <StateBox icon={Newspaper} title="Today's paper is on the press"
              message="The e-paper edition will appear here as soon as it is published." />
          ) : (
            <div className="epaper-stage" ref={stageRef}>
              <div className="epaper-toolbar">
                <label className="sr-only" htmlFor="nf-epaper-edition">Edition</label>
                <select id="nf-epaper-edition" value={editionIdx}
                  onChange={(e) => { setEditionIdx(Number(e.target.value)); setPageIdx(0); }}>
                  {editions.map((ed, i) => (
                    <option key={ed.id || i} value={i}>
                      {ed.name || titleCase(ed.edition || 'Edition')} — {fmtDate(ed.date, lang)}
                    </option>
                  ))}
                </select>
                <span aria-live="polite" style={{ fontSize: '0.9rem' }}>
                  Page {Math.min(pageIdx + 1, pages.length)} of {pages.length}
                </span>
                <span className="spacer" />
                <button type="button" className="icon-btn" aria-label="Previous page" disabled={pageIdx <= 0}
                  onClick={() => setPageIdx((p) => Math.max(0, p - 1))}>
                  <ChevronLeft size={19} aria-hidden="true" />
                </button>
                <button type="button" className="icon-btn" aria-label="Next page" disabled={pageIdx >= pages.length - 1}
                  onClick={() => setPageIdx((p) => Math.min(pages.length - 1, p + 1))}>
                  <ChevronRight size={19} aria-hidden="true" />
                </button>
                <button type="button" className="icon-btn" aria-label="Zoom out"
                  onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))}>
                  <ZoomOut size={18} aria-hidden="true" />
                </button>
                <span aria-live="polite" style={{ fontSize: '0.85rem', minWidth: '3rem', textAlign: 'center' }}>
                  {Math.round(zoom * 100)}%
                </span>
                <button type="button" className="icon-btn" aria-label="Zoom in"
                  onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.15).toFixed(2)))}>
                  <ZoomIn size={18} aria-hidden="true" />
                </button>
                <button type="button" className="icon-btn" aria-label="Toggle fullscreen" onClick={fullscreen}>
                  <Maximize size={18} aria-hidden="true" />
                </button>
              </div>
              {page && (
                <article className="epaper-page" style={{ transform: `scale(${zoom})`, marginBottom: `${(zoom - 1) * 22}rem` }}
                  aria-label={`Page ${pageIdx + 1}: ${page.headline || ''}`}>
                  <div className="paper-mast">
                    <div className="name">NewsFlow</div>
                    <div className="meta">
                      {fmtDate(edition.date, lang)} · {edition.name || titleCase(edition.edition || '')} Edition
                      · Page {pageIdx + 1}
                    </div>
                  </div>
                  {page.headline && <h2>{page.headline}</h2>}
                  {page.summary && <p className="summary">{page.summary}</p>}
                  <div className="epaper-columns">
                    {(page.articles || []).map((a, i) => (
                      <article key={a.id || a.slug || i}>
                        <h3>
                          {a.slug ? (
                            <button type="button" style={{ padding: 0, font: 'inherit', textAlign: 'start' }}
                              onClick={() => openArticle(a.slug)}>{a.headline}</button>
                          ) : a.headline}
                        </h3>
                        {a.authorName && (
                          <p style={{ fontSize: '0.82rem', color: '#667085', marginBottom: '0.35rem' }}>
                            {t.by} {a.authorName}
                          </p>
                        )}
                        <p>{a.summary || a.excerpt || ''}</p>
                        {a.slug && (
                          <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: '0.5rem' }}
                            onClick={() => openArticle(a.slug)}>
                            {t.readMore} <ArrowRight size={13} aria-hidden="true" />
                          </button>
                        )}
                      </article>
                    ))}
                    {(page.articles || []).length === 0 && (
                      <p>This page carries notices and listings in the printed edition.</p>
                    )}
                  </div>
                </article>
              )}
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.45rem', marginTop: '1.2rem', flexWrap: 'wrap' }}
                role="group" aria-label="Pages">
                {pages.map((p, i) => (
                  <button key={p.id || i} type="button" aria-current={i === pageIdx ? 'page' : undefined}
                    aria-label={`Go to page ${i + 1}`}
                    onClick={() => setPageIdx(i)}
                    style={{
                      minWidth: '2.3rem', height: '2.3rem', borderRadius: '999px', fontWeight: 700,
                      border: '1px solid rgba(255,255,255,0.4)',
                      background: i === pageIdx ? 'var(--gold)' : 'transparent',
                      color: i === pageIdx ? 'var(--navy)' : '#fff',
                    }}>{i + 1}</button>
                ))}
              </div>
            </div>
          )}
    </main>
  );
}

/* ---------------- static pages + 404 ---------------- */
function StaticPage({ slug }) {
  const { navigate, toast, boot } = useNF();
  const { data, loading, error, reload } = useAsync(() => get(`/pages/${encodeURIComponent(slug)}`), [slug]);
  const [openFaq, setOpenFaq] = useState(0);
  const [contact, setContact] = useState({ name: '', email: '', message: '' });
  const title = data?.title || (STATIC_PAGES.find(([s]) => s === slug)?.[1]) || titleCase(slug);
  const blocks = data?.body || [];
  const contactEmail = boot?.settings?.contactEmail;
  const sendContact = (e) => {
    e.preventDefault();
    if (!contactEmail) {
      toast('The newsroom contact address is not published yet. Please use the details on this page.', 'error');
      return;
    }
    const subject = encodeURIComponent(`NewsFlow contact — ${contact.name || 'Reader'}`);
    const body = encodeURIComponent(`${contact.message}\n\n— ${contact.name} (${contact.email})`);
    window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
    toast('Your email app should open with the message ready to send.');
  };
  return (
    <main className="wrap page" id="main">
      <span className="kicker">NewsFlow</span>
      <h1 className="page-title">{title}</h1>
      <div className="gold-rule" aria-hidden="true" />
      {loading && !data ? <LoadingRow />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : slug === 'sitemap' ? (
            <SitemapBody blocks={blocks} />
          ) : (
            <div className="static-body">
              {blocks.map((b, i) => {
                if (b.type === 'h2') return <h2 key={i}>{b.text}</h2>;
                if (b.type === 'list') {
                  return <ul key={i}>{(b.items || []).map((it, j) => <li key={j}>{renderInline(it)}</li>)}</ul>;
                }
                if (b.type === 'faq') {
                  const items = b.items || [];
                  return (
                    <div key={i}>
                      {items.map((item, j) => {
                        const q = item.q || item.question || item.title;
                        const a = item.a || item.answer || item.text;
                        const open = openFaq === j;
                        return (
                          <div className="faq-item" key={j}>
                            <button type="button" aria-expanded={open}
                              onClick={() => setOpenFaq(open ? -1 : j)}>
                              {q}
                              <ChevronDown size={18} aria-hidden="true"
                                style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease', flex: 'none' }} />
                            </button>
                            {open && <p className="faq-answer">{a}</p>}
                          </div>
                        );
                      })}
                    </div>
                  );
                }
                return <p key={i}>{renderInline(b.text)}</p>;
              })}
              {blocks.length === 0 && (
                <p>This page is being prepared by the NewsFlow team. For anything urgent, contact the newsroom below.</p>
              )}
              {slug === 'contact' && (
                <form onSubmit={sendContact} style={{ marginTop: '2rem', fontFamily: 'var(--font-ui)' }}
                  aria-label="Contact the newsroom">
                  <h2 style={{ fontFamily: 'var(--font-head)' }}>Write to the newsroom</h2>
                  <div className="field">
                    <label htmlFor="nf-c-name">Your name</label>
                    <input id="nf-c-name" required autoComplete="name" value={contact.name}
                      onChange={(e) => setContact({ ...contact, name: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="nf-c-email">Your email</label>
                    <input id="nf-c-email" type="email" required autoComplete="email" value={contact.email}
                      onChange={(e) => setContact({ ...contact, email: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="nf-c-msg">Message</label>
                    <textarea id="nf-c-msg" required value={contact.message}
                      onChange={(e) => setContact({ ...contact, message: e.target.value })} />
                  </div>
                  <button type="submit" className="btn btn-navy">
                    <Send size={15} aria-hidden="true" /> Send message
                  </button>
                </form>
              )}
              <p style={{ marginTop: '2.4rem', fontFamily: 'var(--font-ui)', fontSize: '0.92rem' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('home')}>
                  <ArrowLeft size={14} aria-hidden="true" /> Back to the front page
                </button>
              </p>
            </div>
          )}
    </main>
  );
}
function SitemapBody({ blocks }) {
  const { navigate, boot } = useNF();
  return (
    <div>
      {blocks.filter((b) => b.type === 'p').map((b, i) => (
        <p key={i} className="page-sub">{b.text}</p>
      ))}
      <div className="sitemap-grid">
        <div>
          <h3>Sections</h3>
          <ul>
            {(boot?.categories || []).map((c) => (
              <li key={c.slug}>
                <button type="button" onClick={() => navigate('category', { slug: c.slug })}>{c.name}</button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Coverage</h3>
          <ul>
            {[['Latest', 'latest'], ['Live', 'live'], ['Trending', 'trending'],
              ['E-Paper', 'epaper'], ['Archives', 'archives'], ['Authors', 'authors'],
              ['Search', 'search']].map(([label, name]) => (
              <li key={name}><button type="button" onClick={() => navigate(name, { q: '' })}>{label}</button></li>
            ))}
            {[['Opinion', 'opinion'], ['Investigative', 'investigative'],
              ['Video', 'video'], ['Photos', 'photo']].map(([label, type]) => (
              <li key={type}><button type="button" onClick={() => navigate('type', { type })}>{label}</button></li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Company</h3>
          <ul>
            {STATIC_PAGES.map(([slug, label]) => (
              <li key={slug}><button type="button" onClick={() => navigate('page', { slug })}>{label}</button></li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Your NewsFlow</h3>
          <ul>
            <li><button type="button" onClick={() => navigate('dashboard')}>Reader dashboard</button></li>
            <li><button type="button" onClick={() => navigate('newsroom')}>Newsroom</button></li>
          </ul>
        </div>
      </div>
    </div>
  );
}
function NotFoundView() {
  const { navigate } = useNF();
  return (
    <main className="wrap page" id="main">
      <div className="state-box" style={{ padding: '4rem 1.5rem' }}>
        <span style={{ fontFamily: 'var(--font-head)', fontWeight: 900, fontSize: '4.5rem', lineHeight: 1, color: 'var(--accent-ink)' }}>
          404
        </span>
        <h3>This page has gone to press without us</h3>
        <p>The address may be mistyped, or the story has been withdrawn by the editors.</p>
        <span style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button type="button" className="btn btn-navy" onClick={() => navigate('home')}>
            <Home size={15} aria-hidden="true" /> Front page
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate('search', { q: '' })}>
            <Search size={15} aria-hidden="true" /> Search NewsFlow
          </button>
        </span>
      </div>
    </main>
  );
}

/* ---------------- auth ---------------- */
function AuthModal({ mode, setMode, onClose }) {
  const { setUser, toast, navigate } = useNF();
  const [form, setForm] = useState({ name: '', email: '', password: '', code: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const finishAuth = (data, welcome) => {
    if (data?.user) setUser(data.user);
    toast(welcome, 'success');
    onClose();
  };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'login') {
        const data = await post('/auth/login', { email: form.email, password: form.password });
        finishAuth(data, `Welcome back${data.user?.name ? `, ${data.user.name.split(' ')[0]}` : ''}.`);
      } else if (mode === 'register') {
        const data = await post('/auth/register', {
          name: form.name, email: form.email, password: form.password,
        });
        finishAuth(data, 'Your NewsFlow account is ready. Happy reading.');
        navigate('dashboard');
      } else if (mode === 'forgot') {
        await post('/auth/forgot', { email: form.email });
        setNotice('If that email has an account, a reset code is on its way. Enter it below with a new password.');
        setMode('reset');
      } else if (mode === 'reset') {
        await post('/auth/reset', { email: form.email, code: form.code, password: form.password });
        setNotice('Password updated. Sign in with your new password.');
        setMode('login');
        setForm({ ...form, password: '', code: '' });
      }
    } catch (err) { setError(err.message); }
    setBusy(false);
  };
  const titles = {
    login: ['Welcome back', 'Sign in for bookmarks, follows, comments and your personal feed.'],
    register: ['Join NewsFlow', 'One free account for bookmarks, follows, comments and the Morning Briefing.'],
    forgot: ['Reset your password', 'Enter your account email and we will send a reset code.'],
    reset: ['Choose a new password', 'Enter the code from your email and a new password.'],
  };
  const [title, sub] = titles[mode] || titles.login;
  return (
    <Modal title={title} sub={sub} onClose={onClose}>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.1rem' }}>
        <Monogram size={52} />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-ok" role="status">{notice}</p>}
      <form onSubmit={submit}>
        {mode === 'register' && (
          <div className="field">
            <label htmlFor="nf-auth-name">Full name</label>
            <input id="nf-auth-name" required autoComplete="name" value={form.name} onChange={set('name')} />
          </div>
        )}
        <div className="field">
          <label htmlFor="nf-auth-email">Email address</label>
          <input id="nf-auth-email" type="email" required autoComplete="email"
            value={form.email} onChange={set('email')} />
        </div>
        {mode === 'reset' && (
          <div className="field">
            <label htmlFor="nf-auth-code">Reset code</label>
            <input id="nf-auth-code" required inputMode="numeric" autoComplete="one-time-code"
              value={form.code} onChange={set('code')} />
          </div>
        )}
        {mode !== 'forgot' && (
          <div className="field">
            <label htmlFor="nf-auth-pass">{mode === 'reset' ? 'New password' : 'Password'}</label>
            <input id="nf-auth-pass" type="password" required minLength={mode === 'login' ? undefined : 8}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={form.password} onChange={set('password')} />
            {mode !== 'login' && <span className="hint">At least 8 characters.</span>}
          </div>
        )}
        <button type="submit" className="btn btn-navy" style={{ width: '100%' }} disabled={busy}>
          {busy ? 'Please wait…'
            : mode === 'login' ? <><LogIn size={16} aria-hidden="true" /> Sign in</>
              : mode === 'register' ? <><UserPlus size={16} aria-hidden="true" /> Create account</>
                : mode === 'forgot' ? <><Mail size={16} aria-hidden="true" /> Send reset code</>
                  : <><KeyRound size={16} aria-hidden="true" /> Update password</>}
        </button>
      </form>
      {mode === 'login' && (
        <>
          <p className="switch-line">
            <button type="button" onClick={() => { setMode('forgot'); setError(''); }}>Forgot your password?</button>
          </p>
          <p className="switch-line">
            New to NewsFlow?{' '}
            <button type="button" onClick={() => { setMode('register'); setError(''); }}>Create a free account</button>
          </p>
        </>
      )}
      {mode === 'register' && (
        <p className="switch-line">
          Already have an account?{' '}
          <button type="button" onClick={() => { setMode('login'); setError(''); }}>Sign in</button>
        </p>
      )}
      {(mode === 'forgot' || mode === 'reset') && (
        <p className="switch-line">
          Remembered it?{' '}
          <button type="button" onClick={() => { setMode('login'); setError(''); }}>Back to sign in</button>
        </p>
      )}
    </Modal>
  );
}

/* ---------------- reader dashboard ---------------- */
const cardOf = (entry) => entry?.article || entry;
const READER_TABS = [
  ['overview', 'Overview', Gauge],
  ['feed', 'My Feed', Rss],
  ['bookmarks', 'Bookmarks', Bookmark],
  ['history', 'Reading History', History],
  ['follows', 'Follows', UserPlus],
  ['notifications', 'Notifications', Bell],
  ['comments', 'My Comments', MessageCircle],
  ['newsletter', 'Newsletter', Mail],
  ['preferences', 'Preferences', SlidersHorizontal],
  ['security', 'Security', ShieldCheck],
];
function ReaderDashboard({ initialTab = 'overview' }) {
  const { user, setAuthModal, toast, navigate } = useNF();
  const [tab, setTab] = useState(initialTab);
  useEffect(() => { setTab(initialTab); }, [initialTab]);
  const { data, loading, error, reload } = useAsync(
    () => (user ? get('/me/dashboard') : Promise.resolve(null)), [user?.id]
  );
  if (!user) {
    return (
      <main className="wrap page" id="main">
        <StateBox icon={CircleUserRound} title="Sign in to your dashboard"
          message="Bookmarks, follows, reading history and notifications live here."
          action={(
            <button type="button" className="btn btn-gold" onClick={() => setAuthModal('login')}>
              <LogIn size={15} aria-hidden="true" /> Sign in
            </button>
          )} />
      </main>
    );
  }
  const unread = (data?.notifications || []).filter((n) => !n.read).length;
  return (
    <main className="wrap page" id="main">
      <div className="dash">
        <aside className="dash-side">
          <div className="dash-user">
            <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
            <span>
              <span className="who">{user.name}</span>
              <br /><span className="role">{titleCase(user.role || 'reader')} · {user.email}</span>
            </span>
          </div>
          <nav className="dash-nav" aria-label="Reader dashboard">
            {READER_TABS.map(([key, label, Icon]) => (
              <button key={key} type="button" aria-current={tab === key ? 'page' : undefined}
                onClick={() => setTab(key)}>
                <Icon size={18} aria-hidden="true" /> {label}
                {key === 'notifications' && unread > 0 && <span className="count">{unread}</span>}
              </button>
            ))}
            {['journalist', 'editor', 'eic', 'admin', 'super_admin'].includes(user.role) && (
              <button type="button" onClick={() => navigate('newsroom')}>
                <PenLine size={18} aria-hidden="true" /> Open Newsroom
              </button>
            )}
          </nav>
        </aside>
        <section className="dash-main" aria-live="polite">
          {loading && !data ? <LoadingRow label="Loading your dashboard…" />
            : error ? <ErrorBox error={error} onRetry={reload} />
              : data && (
                <ReaderTab tab={tab} data={data} reload={reload} goTab={setTab} toast={toast} />
              )}
        </section>
      </div>
    </main>
  );
}

function ReaderTab({ tab, data, reload, goTab }) {
  const {
    user, toast, navigate, openArticle, boot, theme, setTheme, lang, setLang,
    edition, setEdition, setAuthModal, signOut, confirm,
  } = useNF();
  const bookmarks = data.bookmarks || [];
  const folders = (data.folders || []).map((f) => (typeof f === 'string' ? f : f.name)).filter(Boolean);
  const history = data.history || [];
  const follows = data.follows || { categories: [], authors: [] };
  const notifications = data.notifications || [];
  const comments = data.comments || [];
  const prefs = data.preferences || user.preferences || {};
  const goal = data.goal || {};
  const goalTarget = goal.target || goal.dailyTarget || prefs.readingGoal || 5;
  const goalRead = goal.readToday ?? goal.completed ?? goal.progress ?? 0;

  const [folderFilter, setFolderFilter] = useState('All');
  const [newFolder, setNewFolder] = useState('');
  const [nlEmail, setNlEmail] = useState(user.email || '');
  const [goalInput, setGoalInput] = useState(goalTarget);

  const feed = useAsync(async () => {
    const cats = follows.categories || [];
    if (cats.length === 0) {
      const d = await get(`/articles${qs({ edition, sort: 'latest', limit: 12 })}`);
      return { items: d.items || [], personal: false };
    }
    const lists = await Promise.all(cats.slice(0, 4).map((c) =>
      get(`/articles${qs({ category: typeof c === 'string' ? c : c.slug || c.id, edition, limit: 8 })}`)
        .then((d) => d.items || []).catch(() => [])));
    const merged = [...new Map(lists.flat().map((a) => [a.id, a])).values()]
      .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    return { items: merged, personal: true };
  }, [tab === 'feed', edition, JSON.stringify(follows.categories || [])]);

  const savePrefs = async (patchObj, message) => {
    try {
      await patch('/me/preferences', patchObj);
      if (message) toast(message, 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  };
  const removeBookmark = async (entry) => {
    const card = cardOf(entry);
    const ok = await confirm({
      title: 'Remove this bookmark?',
      message: `“${card.headline}” will leave your saved stories.`,
      confirmLabel: 'Remove bookmark',
    });
    if (!ok) return;
    try {
      await del(`/me/bookmarks/${card.id || entry.articleId}`);
      toast('Bookmark removed.');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  };
  const addFolder = async (e) => {
    e.preventDefault();
    if (!newFolder.trim()) return;
    try {
      await post('/me/folders', { name: newFolder.trim() });
      setNewFolder('');
      toast(`Folder “${newFolder.trim()}” created.`, 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  };
  const moveBookmark = async (entry, folder) => {
    const card = cardOf(entry);
    try {
      await post('/me/bookmarks', { articleId: card.id || entry.articleId, folder });
      toast(`Moved to ${folder}.`, 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  };
  const toggleFollow = async (kind, id, label) => {
    try {
      await post('/me/follows', { kind, id });
      toast(`Updated your follows (${label}).`, 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  };
  const markAllRead = async () => {
    try {
      await post('/me/notifications/read');
      toast('All notifications marked as read.', 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  };

  if (tab === 'overview') {
    return (
      <>
        <h2>Assalam-o-Alaikum, {user.name.split(' ')[0]}</h2>
        <p className="page-sub">Your reading at a glance — saved stories, follows and today&apos;s goal.</p>
        <div className="stat-grid">
          <div className="stat-card">
            <Bookmark className="stat-icon" size={20} aria-hidden="true" />
            <span className="stat-value">{fmtNum(bookmarks.length)}</span>
            <span className="stat-label">Saved stories</span>
          </div>
          <div className="stat-card">
            <History className="stat-icon" size={20} aria-hidden="true" />
            <span className="stat-value">{fmtNum(history.length)}</span>
            <span className="stat-label">Stories read</span>
          </div>
          <div className="stat-card">
            <UserPlus className="stat-icon" size={20} aria-hidden="true" />
            <span className="stat-value">
              {fmtNum((follows.categories || []).length + (follows.authors || []).length)}
            </span>
            <span className="stat-label">Topics &amp; authors followed</span>
          </div>
          <div className="stat-card">
            <Bell className="stat-icon" size={20} aria-hidden="true" />
            <span className="stat-value">{fmtNum(notifications.filter((n) => !n.read).length)}</span>
            <span className="stat-label">Unread notifications</span>
          </div>
        </div>
        <div className="panel">
          <h3><Timer size={19} aria-hidden="true" /> Daily reading goal</h3>
          <p style={{ color: 'var(--slate)', marginBottom: '0.7rem' }}>
            {goalRead} of {goalTarget} stories read today
            {goalRead >= goalTarget ? ' — goal reached, well done.' : '.'}
          </p>
          <div className="goal-bar" role="progressbar" aria-valuemin={0} aria-valuemax={goalTarget}
            aria-valuenow={Math.min(goalRead, goalTarget)} aria-label="Daily reading goal progress">
            <div style={{ width: `${Math.min(100, (goalRead / Math.max(1, goalTarget)) * 100)}%` }} />
          </div>
        </div>
        {(data.continueReading || []).length > 0 && (
          <div className="panel">
            <h3><BookOpen size={19} aria-hidden="true" /> Continue reading</h3>
            <div className="side-box" style={{ border: 0 }}>
              {data.continueReading.slice(0, 4).map((entry) => (
                <ListItem key={cardOf(entry).id} article={cardOf(entry)} />
              ))}
            </div>
          </div>
        )}
        <div className="panel">
          <h3><Zap size={19} aria-hidden="true" /> Quick actions</h3>
          <span style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-navy btn-sm" onClick={() => goTab('feed')}>
              <Rss size={15} aria-hidden="true" /> Open my feed
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => goTab('bookmarks')}>
              <Bookmark size={15} aria-hidden="true" /> Saved stories
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('epaper')}>
              <Newspaper size={15} aria-hidden="true" /> Today&apos;s e-paper
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => goTab('preferences')}>
              <SlidersHorizontal size={15} aria-hidden="true" /> Preferences
            </button>
          </span>
        </div>
      </>
    );
  }

  if (tab === 'feed') {
    return (
      <>
        <h2>My Feed</h2>
        <p className="page-sub">
          {feed.data?.personal
            ? 'The latest from the sections you follow.'
            : 'Follow sections and authors and this feed becomes personal. For now, here is the latest.'}
        </p>
        {feed.loading && !feed.data ? <SkeletonCards count={4} />
          : feed.error ? <ErrorBox error={feed.error} onRetry={feed.reload} />
            : (feed.data?.items || []).length === 0 ? (
              <StateBox icon={Rss} title="Your feed is quiet"
                message="Follow a section to start seeing its stories here."
                action={<button type="button" className="btn btn-navy" onClick={() => goTab('follows')}>Choose follows</button>} />
            ) : (
              <div className="grid-2">
                {feed.data.items.map((a) => <ArticleCard key={a.id} article={a} />)}
              </div>
            )}
      </>
    );
  }

  if (tab === 'bookmarks') {
    const visible = bookmarks.filter((b) => folderFilter === 'All' || (b.folder || 'Saved') === folderFilter);
    return (
      <>
        <h2>Bookmarks</h2>
        <p className="page-sub">Stories you saved for later, organised in folders.</p>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.1rem', alignItems: 'center' }}>
          {['All', ...folders].map((f) => (
            <button key={f} type="button" className="chip" aria-pressed={folderFilter === f}
              onClick={() => setFolderFilter(f)}>
              <Folder size={13} aria-hidden="true" /> {f}
            </button>
          ))}
          <span style={{ flex: 1 }} />
          <button type="button" className="btn btn-ghost btn-sm"
            onClick={() => {
              downloadJSON('newsflow-bookmarks.json', bookmarks.map((b) => ({
                folder: b.folder || 'Saved',
                headline: cardOf(b).headline,
                slug: cardOf(b).slug,
                category: cardOf(b).category,
                author: cardOf(b).authorName,
                publishedAt: cardOf(b).publishedAt,
              })));
              toast('Bookmarks exported as JSON.', 'success');
            }}>
            <Download size={15} aria-hidden="true" /> Export JSON
          </button>
        </div>
        <form onSubmit={addFolder} style={{ display: 'flex', gap: '0.6rem', marginBottom: '1.4rem', flexWrap: 'wrap' }}>
          <label className="sr-only" htmlFor="nf-new-folder">New folder name</label>
          <input id="nf-new-folder" value={newFolder} onChange={(e) => setNewFolder(e.target.value)}
            style={{ padding: '0.55rem 0.8rem', border: '1px solid var(--border-strong)', borderRadius: '999px', background: 'var(--surface)' }} />
          <button type="submit" className="btn btn-gold btn-sm">
            <FolderPlus size={15} aria-hidden="true" /> New folder
          </button>
        </form>
        {visible.length === 0 ? (
          <StateBox icon={Bookmark} title="Nothing saved here yet"
            message="Tap Save on any story and it will wait for you in this folder." />
        ) : (
          <div className="grid-2">
            {visible.map((entry) => {
              const card = cardOf(entry);
              return (
                <div key={card.id || entry.articleId}>
                  <ArticleCard article={card} />
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <label style={{ fontSize: '0.82rem', color: 'var(--slate)' }}>
                      Folder{' '}
                      <select aria-label={`Move “${card.headline}” to folder`}
                        value={entry.folder || 'Saved'}
                        onChange={(e) => moveBookmark(entry, e.target.value)}
                        style={{ padding: '0.35rem 0.5rem', border: '1px solid var(--border-strong)', borderRadius: '6px', background: 'var(--surface)' }}>
                        {['Saved', ...folders.filter((f) => f !== 'Saved')].map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </label>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeBookmark(entry)}>
                      <Trash2 size={14} aria-hidden="true" /> Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {(data.lists || []).length > 0 && (
          <div className="panel" style={{ marginTop: '1.6rem' }}>
            <h3><Library size={19} aria-hidden="true" /> Reading lists</h3>
            <ul>
              {data.lists.map((list, i) => (
                <li key={list.id || i} style={{ paddingBlock: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                  <strong>{list.name || list.title || `List ${i + 1}`}</strong>
                  <span style={{ color: 'var(--slate)' }}>
                    {' '}· {(list.articles || list.items || []).length} stories
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </>
    );
  }

  if (tab === 'history') {
    return (
      <>
        <h2>Reading History</h2>
        <p className="page-sub">Stories you have opened recently, newest first.</p>
        {history.length === 0 ? (
          <StateBox icon={History} title="No reading history yet"
            message="Stories you read will be listed here so you can find them again." />
        ) : (
          <div className="side-box">
            {history.map((entry, i) => {
              const card = cardOf(entry);
              return (
                <div key={card.id || i}>
                  <ListItem article={card} />
                  {(entry.readAt || entry.viewedAt) && (
                    <p style={{ padding: '0 1.1rem 0.7rem', color: 'var(--slate)', fontSize: '0.8rem' }}>
                      Read {timeAgo(entry.readAt || entry.viewedAt)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </>
    );
  }

  if (tab === 'follows') {
    const followedCats = new Set((follows.categories || []).map((c) => (typeof c === 'string' ? c : c.slug || c.id)));
    const followedAuthors = follows.authors || [];
    return (
      <>
        <h2>Follows</h2>
        <p className="page-sub">Sections and authors shaping your feed and notifications.</p>
        <div className="panel">
          <h3><Layers size={19} aria-hidden="true" /> Sections</h3>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {(boot?.categories || []).map((c) => (
              <button key={c.slug} type="button" className="chip" aria-pressed={followedCats.has(c.slug)}
                onClick={() => toggleFollow('category', c.slug, c.name)}>
                {followedCats.has(c.slug) ? <Check size={13} aria-hidden="true" /> : <Plus size={13} aria-hidden="true" />}
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <div className="panel">
          <h3><Users size={19} aria-hidden="true" /> Authors</h3>
          {followedAuthors.length === 0 ? (
            <p style={{ color: 'var(--slate)' }}>
              You are not following any authors yet. Use “Follow author” on a story or profile.
            </p>
          ) : followedAuthors.map((a) => {
            const id = typeof a === 'string' ? a : a.id;
            const name = typeof a === 'string' ? a : a.name || a.id;
            return (
              <div key={id} className="toggle-row">
                <span className="byline">
                  <span className="avatar" aria-hidden="true">{initials(name)}</span>
                  <span className="who">{name}</span>
                </span>
                <span style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" className="btn btn-ghost btn-sm"
                    onClick={() => navigate('author', { id })}>Profile</button>
                  <button type="button" className="btn btn-ghost btn-sm"
                    onClick={() => toggleFollow('author', id, name)}>Unfollow</button>
                </span>
              </div>
            );
          })}
        </div>
      </>
    );
  }

  if (tab === 'notifications') {
    return (
      <>
        <h2>Notifications</h2>
        <p className="page-sub">Replies, followed-author stories and newsroom announcements.</p>
        {notifications.some((n) => !n.read) && (
          <button type="button" className="btn btn-navy btn-sm" style={{ marginBottom: '1.1rem' }}
            onClick={markAllRead}>
            <MailCheck size={15} aria-hidden="true" /> Mark all as read
          </button>
        )}
        {notifications.length === 0 ? (
          <StateBox icon={Bell} title="All quiet"
            message="New notifications will appear here as stories and replies arrive." />
        ) : (
          <div className="panel">
            {notifications.map((n) => (
              <div className="notif-item" key={n.id}>
                {!n.read && <span className="unread-dot" aria-label="Unread" />}
                <Bell size={18} aria-hidden="true" style={{ color: 'var(--accent-ink)', flex: 'none', marginTop: '0.2rem' }} />
                <span style={{ flex: 1 }}>
                  <strong>{n.title || 'NewsFlow update'}</strong>
                  {(n.body || n.message) && <><br /><span style={{ color: 'var(--slate)' }}>{n.body || n.message}</span></>}
                  <br /><time dateTime={n.createdAt}>{timeAgo(n.createdAt)}</time>
                </span>
                {n.slug && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => openArticle(n.slug)}>
                    Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  if (tab === 'comments') {
    return (
      <>
        <h2>My Comments</h2>
        <p className="page-sub">Your contributions to NewsFlow discussions.</p>
        {comments.length === 0 ? (
          <StateBox icon={MessageCircle} title="No comments yet"
            message="Join a discussion under any story and it will be tracked here." />
        ) : (
          <div className="panel">
            {comments.map((c) => (
              <div key={c.id} style={{ paddingBlock: '0.9rem', borderBottom: '1px solid var(--border)' }}>
                <p>{c.body}</p>
                <p style={{ color: 'var(--slate)', fontSize: '0.83rem', marginTop: '0.35rem' }}>
                  {timeAgo(c.createdAt)} · {fmtNum(c.likes || 0)} likes
                  {c.status && <> · <span className={`status-pill ${c.status}`}>{titleCase(c.status)}</span></>}
                </p>
                {(c.articleSlug || c.slug) && (
                  <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: '0.5rem' }}
                    onClick={() => openArticle(c.articleSlug || c.slug)}>
                    View story{c.articleHeadline ? `: ${c.articleHeadline}` : ''}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  if (tab === 'newsletter') {
    const subscribe = async (e) => {
      e.preventDefault();
      try {
        await post('/newsletter/subscribe', { email: nlEmail, name: user.name });
        toast('Subscribed to The Morning Briefing.', 'success');
      } catch (err) { toast(err.message, 'error'); }
    };
    const unsubscribe = async () => {
      const ok = await confirm({
        title: 'Unsubscribe from The Morning Briefing?',
        message: 'You can re-subscribe at any time.',
        confirmLabel: 'Unsubscribe',
      });
      if (!ok) return;
      try {
        await post('/newsletter/unsubscribe', { email: nlEmail });
        toast('Unsubscribed. We will miss you at breakfast.');
      } catch (err) { toast(err.message, 'error'); }
    };
    return (
      <>
        <h2>Newsletter</h2>
        <p className="page-sub">The Morning Briefing — five stories that matter, by 7am.</p>
        <div className="panel">
          <h3><Mail size={19} aria-hidden="true" /> Delivery email</h3>
          <form onSubmit={subscribe}>
            <div className="field">
              <label htmlFor="nf-nl-email">Email address</label>
              <input id="nf-nl-email" type="email" required value={nlEmail}
                onChange={(e) => setNlEmail(e.target.value)} />
            </div>
            <span style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-navy btn-sm">
                <MailCheck size={15} aria-hidden="true" /> Subscribe
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={unsubscribe}>
                Unsubscribe
              </button>
            </span>
          </form>
        </div>
      </>
    );
  }

  if (tab === 'preferences') {
    return (
      <>
        <h2>Preferences</h2>
        <p className="page-sub">Appearance, language, edition and reading habits — saved to your account.</p>
        <div className="panel">
          <h3><Palette size={19} aria-hidden="true" /> Appearance</h3>
          <div className="toggle-row">
            <span>
              <span className="t-label">Theme</span>
              <br /><span className="t-desc">Light paper or a designed dark edition.</span>
            </span>
            <span className="seg" role="group" aria-label="Theme">
              <button type="button" aria-pressed={theme === 'light'}
                onClick={() => { setTheme('light'); savePrefs({ theme: 'light' }); }}>
                <Sun size={14} aria-hidden="true" /> Light
              </button>
              <button type="button" aria-pressed={theme === 'dark'}
                onClick={() => { setTheme('dark'); savePrefs({ theme: 'dark' }); }}>
                <Moon size={14} aria-hidden="true" /> Dark
              </button>
            </span>
          </div>
          <div className="toggle-row">
            <span>
              <span className="t-label">Language</span>
              <br /><span className="t-desc">Interface language and reading direction.</span>
            </span>
            <span className="seg" role="group" aria-label="Language">
              <button type="button" aria-pressed={lang === 'en'}
                onClick={() => { setLang('en'); savePrefs({ language: 'en' }); }}>English</button>
              <button type="button" aria-pressed={lang === 'ur'} className="urdu"
                onClick={() => { setLang('ur'); savePrefs({ language: 'ur' }); }}>اردو</button>
            </span>
          </div>
          <div className="toggle-row">
            <span>
              <span className="t-label">Edition</span>
              <br /><span className="t-desc">Which front page loads first.</span>
            </span>
            <span className="seg" role="group" aria-label="Edition">
              {EDITIONS.map((e) => (
                <button key={e} type="button" aria-pressed={edition === e}
                  onClick={() => { setEdition(e); savePrefs({ edition: e }); }}>{titleCase(e)}</button>
              ))}
            </span>
          </div>
        </div>
        <div className="panel">
          <h3><Bell size={19} aria-hidden="true" /> Notifications</h3>
          <Toggle label="Breaking news alerts" desc="Major stories as they are confirmed."
            checked={!!prefs.breakingAlerts}
            onChange={(v) => savePrefs({ breakingAlerts: v }, 'Notification preference saved.')} />
          <Toggle label="Followed author stories" desc="When an author you follow publishes."
            checked={!!prefs.authorAlerts}
            onChange={(v) => savePrefs({ authorAlerts: v }, 'Notification preference saved.')} />
          <Toggle label="Comment replies" desc="When someone replies to your comments."
            checked={prefs.commentAlerts !== false}
            onChange={(v) => savePrefs({ commentAlerts: v }, 'Notification preference saved.')} />
        </div>
        <div className="panel">
          <h3><Timer size={19} aria-hidden="true" /> Reading goal</h3>
          <form onSubmit={(e) => { e.preventDefault(); savePrefs({ readingGoal: Number(goalInput) }, 'Reading goal updated.'); }}
            style={{ display: 'flex', gap: '0.6rem', alignItems: 'end', flexWrap: 'wrap' }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="nf-goal">Stories per day</label>
              <input id="nf-goal" type="number" min={1} max={50} value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)} style={{ width: '7rem' }} />
            </div>
            <button type="submit" className="btn btn-navy btn-sm">
              <Save size={15} aria-hidden="true" /> Save goal
            </button>
          </form>
        </div>
      </>
    );
  }

  // security
  const sessions = user.sessions || data.sessions || [];
  return (
    <>
      <h2>Security</h2>
      <p className="page-sub">Sessions, password and account safety.</p>
      <div className="panel">
        <h3><MonitorSmartphone size={19} aria-hidden="true" /> Active sessions</h3>
        {sessions.length === 0 ? (
          <p style={{ color: 'var(--slate)' }}>
            You are signed in on this device as {user.email}. Other sessions will be listed here
            when they are active.
          </p>
        ) : sessions.map((s, i) => (
          <div className="toggle-row" key={s.id || i}>
            <span>
              <span className="t-label">{s.device || s.userAgent || 'Browser session'}</span>
              <br />
              <span className="t-desc">
                {s.ip ? `${s.ip} · ` : ''}{s.lastActive ? `Last active ${timeAgo(s.lastActive)}` : ''}
                {s.current ? ' · This device' : ''}
              </span>
            </span>
            {s.current && <span className="status-pill active">Current</span>}
          </div>
        ))}
      </div>
      <div className="panel">
        <h3><KeyRound size={19} aria-hidden="true" /> Password</h3>
        <p style={{ color: 'var(--slate)', marginBottom: '1rem' }}>
          Passwords are changed through a secure reset code sent to {user.email} — the same
          flow as “Forgot password”, so your current password is never typed into a settings page.
        </p>
        <button type="button" className="btn btn-navy btn-sm" onClick={() => setAuthModal('forgot')}>
          <Mail size={15} aria-hidden="true" /> Email me a reset code
        </button>
      </div>
      <div className="panel">
        <h3><LogOut size={19} aria-hidden="true" /> Sign out</h3>
        <p style={{ color: 'var(--slate)', marginBottom: '1rem' }}>
          Signing out ends this session on this device. Your bookmarks and follows stay saved.
        </p>
        <button type="button" className="btn btn-danger btn-sm" onClick={signOut}>
          <LogOut size={15} aria-hidden="true" /> Sign out
        </button>
      </div>
    </>
  );
}

/* ---------------- newsroom ---------------- */
const STAFF_ROLES = ['journalist', 'editor', 'eic', 'admin', 'super_admin'];
const EDITOR_ROLES = ['editor', 'eic', 'admin', 'super_admin'];
const ADMIN_ROLES = ['admin', 'super_admin', 'eic'];
const TRANSITIONS = [
  ['submitted', 'Submit for review', Send],
  ['under_review', 'Start review', Eye],
  ['revision', 'Request revision', Undo2],
  ['approved', 'Approve', CircleCheck],
  ['scheduled', 'Schedule', CalendarDays],
  ['published', 'Publish', Zap],
  ['archived', 'Archive', Archive],
  ['withdrawn', 'Withdraw', Ban],
  ['draft', 'Back to draft', FileText],
];
function allowedTransitions(article, role) {
  const s = article.status || 'draft';
  const isEditor = EDITOR_ROLES.includes(role);
  const map = {
    draft: ['submitted', 'withdrawn'],
    submitted: isEditor ? ['under_review', 'revision', 'approved', 'withdrawn'] : ['withdrawn'],
    under_review: isEditor ? ['revision', 'approved', 'withdrawn'] : [],
    revision: ['submitted', 'withdrawn'],
    approved: isEditor ? ['scheduled', 'published', 'revision'] : [],
    scheduled: isEditor ? ['published', 'approved', 'archived'] : [],
    published: isEditor ? ['archived'] : [],
    archived: isEditor ? ['draft'] : [],
    withdrawn: ['draft'],
  };
  return (map[s] || []).filter((to) => to !== 'published' || isEditor);
}
function NewsroomArticleRow({ article, onChanged, onEdit }) {
  const { user, toast, confirm, openArticle } = useNF();
  const [busy, setBusy] = useState('');
  const transition = async (to) => {
    if (['published', 'archived', 'withdrawn'].includes(to)) {
      const ok = await confirm({
        title: `${titleCase(to)} this story?`,
        message: `“${article.headline}” will move to ${titleCase(to)}.`,
        confirmLabel: titleCase(to),
      });
      if (!ok) return;
    }
    setBusy(to);
    try {
      await post(`/newsroom/articles/${article.id}/transition`, { to });
      toast(`Story moved to ${titleCase(to)}.`, 'success');
      onChanged?.();
    } catch (err) { toast(err.message, 'error'); }
    setBusy('');
  };
  return (
    <tr>
      <td>
        <strong style={{ fontFamily: 'var(--font-head)' }}>{article.headline}</strong>
        <br />
        <span style={{ color: 'var(--slate)', fontSize: '0.82rem' }}>
          {article.categoryName || titleCase(article.category || '')}
          {article.authorName ? ` · ${article.authorName}` : ''}
          {article.updatedAt ? ` · Updated ${timeAgo(article.updatedAt)}` : ''}
        </span>
      </td>
      <td><span className={`status-pill ${article.status || 'draft'}`}>{titleCase(article.status || 'draft')}</span></td>
      <td>{article.views != null ? fmtNum(article.views) : '—'}</td>
      <td>
        <span className="row-actions">
          {onEdit && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(article)}>
              <Pencil size={14} aria-hidden="true" /> Edit
            </button>
          )}
          {article.status === 'published' && article.slug && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openArticle(article.slug)}>
              <Eye size={14} aria-hidden="true" /> View
            </button>
          )}
          {allowedTransitions(article, user.role).map((to) => {
            const [, label, Icon] = TRANSITIONS.find(([k]) => k === to) || [to, titleCase(to), Check];
            return (
              <button key={to} type="button" disabled={busy === to}
                className={`btn btn-sm ${to === 'published' ? 'btn-gold' : 'btn-ghost'}`}
                onClick={() => transition(to)}>
                <Icon size={14} aria-hidden="true" /> {busy === to ? 'Working…' : label}
              </button>
            );
          })}
        </span>
      </td>
    </tr>
  );
}
function NewsroomTable({ articles, onChanged, onEdit, emptyTitle, emptyMsg }) {
  if (!articles || articles.length === 0) {
    return <StateBox icon={FileText} title={emptyTitle} message={emptyMsg} />;
  }
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr><th scope="col">Story</th><th scope="col">Status</th><th scope="col">Views</th><th scope="col">Actions</th></tr>
        </thead>
        <tbody>
          {articles.map((a) => (
            <NewsroomArticleRow key={a.id} article={a} onChanged={onChanged} onEdit={onEdit} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ArticleEditor({ initial, onSaved }) {
  const { boot, toast, user } = useNF();
  const isEdit = !!initial?.id;
  const [form, setForm] = useState({
    headline: initial?.headline || '',
    subheadline: initial?.subheadline || '',
    summary: initial?.summary || '',
    bodyText: initial?.bodyText
      || (initial?.body || []).map((b) => (b.type === 'h2' ? `## ${b.text}` : b.type === 'quote' ? `> ${b.text}` : b.text || '')).join('\n\n'),
    category: initial?.category || boot?.categories?.[0]?.slug || '',
    tags: (initial?.tags || []).join(', '),
    type: initial?.type || 'news',
    edition: initial?.edition || 'pakistan',
    imageId: initial?.imageId || initial?.image?.id || '',
  });
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState('');
  const [mediaOpen, setMediaOpen] = useState(false);
  const [preview, setPreview] = useState(true);
  const areaRef = useRef(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const wrapSelection = (before, after = before, linePrefix = '') => {
    const el = areaRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const selected = value.slice(s, e) || 'text';
    const inserted = linePrefix
      ? selected.split('\n').map((l) => `${linePrefix}${l}`).join('\n')
      : `${before}${selected}${after}`;
    const next = value.slice(0, s) + inserted + value.slice(e);
    setForm({ ...form, bodyText: next });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length + linePrefix.length, s + inserted.length - after.length);
    });
  };
  const insertLink = () => {
    const el = areaRef.current;
    const selected = el ? el.value.slice(el.selectionStart, el.selectionEnd) : '';
    wrapSelection('[', '](https://)', '');
    if (!selected) toast('Select the link text first, then replace the address in brackets.');
  };
  const toolbar = [
    ['Bold', Bold, () => wrapSelection('**')],
    ['Italic', Italic, () => wrapSelection('*')],
    ['Heading', Heading2, () => wrapSelection('', '', '## ')],
    ['Quote', Quote, () => wrapSelection('', '', '> ')],
    ['Bulleted list', List, () => wrapSelection('', '', '- ')],
    ['Numbered list', ListOrdered, () => wrapSelection('', '', '1. ')],
    ['Link', Link, insertLink],
  ];
  const payload = () => ({
    headline: form.headline.trim(),
    subheadline: form.subheadline.trim(),
    summary: form.summary.trim(),
    bodyText: form.bodyText,
    category: form.category,
    tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
    type: form.type,
    edition: form.edition,
    imageId: form.imageId || undefined,
  });
  const save = async (thenSubmit) => {
    if (!form.headline.trim() || !form.bodyText.trim()) {
      toast('A headline and story text are required.', 'error');
      return;
    }
    setBusy(true);
    try {
      let saved;
      if (isEdit) saved = await patch(`/newsroom/articles/${initial.id}`, payload());
      else saved = await post('/newsroom/articles', payload());
      const id = saved?.article?.id || saved?.id || initial?.id;
      if (thenSubmit && id) {
        await post(`/newsroom/articles/${id}/transition`, { to: 'submitted' });
        toast('Story submitted for editorial review.', 'success');
      } else {
        toast(isEdit ? 'Changes saved.' : 'Draft created in My Articles.', 'success');
      }
      onSaved?.();
    } catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  };
  const runAi = async (action) => {
    if (!form.headline.trim() && !form.bodyText.trim()) {
      toast('Write a headline or some story text first.', 'error');
      return;
    }
    setAiBusy(action);
    try {
      const res = await post('/newsroom/ai', {
        action, headline: form.headline, bodyText: form.bodyText,
      });
      const result = typeof res.result === 'string' ? res.result : JSON.stringify(res.result, null, 2);
      if (action === 'summary') setForm((f) => ({ ...f, summary: result }));
      else if (action === 'tags') {
        setForm((f) => ({ ...f, tags: result.replace(/\n/g, ', ').replace(/,\s*,/g, ',') }));
      } else {
        toast(`${titleCase(action)} suggestion ready — see the AI panel below the editor.`);
        setAiResult({ action, result });
      }
      if (action === 'summary' || action === 'tags') toast(`AI ${action} applied — review before saving.`, 'success');
    } catch (err) { toast(err.message, 'error'); }
    setAiBusy('');
  };
  const [aiResult, setAiResult] = useState(null);
  const previewBlocks = useMemo(() => form.bodyText.split(/\n{2,}/).map((chunk) => {
    const text = chunk.trim();
    if (text.startsWith('## ')) return { type: 'h2', text: text.slice(3) };
    if (text.startsWith('> ')) return { type: 'quote', text: text.replace(/^>\s?/gm, '') };
    if (/^[-*]\s/m.test(text)) {
      return { type: 'list', items: text.split('\n').map((l) => l.replace(/^[-*]\s/, '')) };
    }
    return { type: 'p', text: text.replace(/\n/g, ' ') };
  }).filter((b) => b.text || b.items?.length), [form.bodyText]);
  const words = form.bodyText.trim() ? form.bodyText.trim().split(/\s+/).length : 0;

  return (
    <div>
      <div className="field">
        <label htmlFor="nf-ed-headline">Headline</label>
        <input id="nf-ed-headline" required value={form.headline} onChange={set('headline')}
          style={{ fontFamily: 'var(--font-head)', fontSize: '1.3rem', fontWeight: 700 }} />
      </div>
      <div className="field">
        <label htmlFor="nf-ed-sub">Subheadline</label>
        <input id="nf-ed-sub" value={form.subheadline} onChange={set('subheadline')} />
      </div>
      <div className="field">
        <label htmlFor="nf-ed-summary">Summary (shown on cards and in search)</label>
        <textarea id="nf-ed-summary" value={form.summary} onChange={set('summary')}
          style={{ minHeight: '4.5rem' }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(10rem,1fr))', gap: '0.9rem' }}>
        <div className="field">
          <label htmlFor="nf-ed-cat">Section</label>
          <select id="nf-ed-cat" value={form.category} onChange={set('category')}>
            {(boot?.categories || []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="nf-ed-type">Story type</label>
          <select id="nf-ed-type" value={form.type} onChange={set('type')}>
            {['news', 'opinion', 'investigative', 'video', 'photo', 'live', 'feature', 'analysis'].map((tp) => (
              <option key={tp} value={tp}>{titleCase(tp)}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="nf-ed-edition">Edition</label>
          <select id="nf-ed-edition" value={form.edition} onChange={set('edition')}>
            {EDITIONS.map((e) => <option key={e} value={e}>{titleCase(e)}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="nf-ed-tags">Tags (comma separated)</label>
          <input id="nf-ed-tags" value={form.tags} onChange={set('tags')} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem', alignItems: 'center' }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMediaOpen(true)}>
          <ImageIcon size={15} aria-hidden="true" />
          {form.imageId ? 'Change lead image' : 'Choose lead image'}
        </button>
        {form.imageId && <span className="chip"><Check size={13} aria-hidden="true" /> Image attached</span>}
        <span style={{ flex: 1 }} />
        <span style={{ color: 'var(--slate)', fontSize: '0.85rem' }}>
          {fmtNum(words)} words · ~{Math.max(1, Math.round(words / 200))} min read
        </span>
        <button type="button" className="btn btn-ghost btn-sm" aria-pressed={preview}
          onClick={() => setPreview((p) => !p)}>
          <Eye size={15} aria-hidden="true" /> {preview ? 'Hide preview' : 'Show preview'}
        </button>
      </div>
      <div className={preview ? 'editor-split' : undefined}>
        <div>
          <div className="editor-toolbar" role="toolbar" aria-label="Formatting">
            {toolbar.map(([label, Icon, fn]) => (
              <button key={label} type="button" onClick={fn} aria-label={label} title={label}>
                <Icon size={16} aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
          <label className="sr-only" htmlFor="nf-ed-body">Story text</label>
          <textarea id="nf-ed-body" ref={areaRef} className="editor-area" value={form.bodyText}
            onChange={set('bodyText')} />
          <p className="hint" style={{ color: 'var(--slate)', fontSize: '0.8rem', marginTop: '0.4rem' }}>
            Blank line starts a new paragraph. ## makes a heading, &gt; a pull quote, - a list item.
          </p>
        </div>
        {preview && (
          <div className="preview-pane" aria-label="Story preview">
            <span className="kicker">Preview</span>
            <h2 style={{ fontSize: '1.9rem', fontWeight: 900, marginBlock: '0.5rem' }}>
              {form.headline || 'Your headline'}
            </h2>
            {form.subheadline && <p className="article-dek" style={{ fontSize: '1.1rem' }}>{form.subheadline}</p>}
            <p style={{ color: 'var(--slate)', fontSize: '0.85rem', marginBlock: '0.7rem' }}>
              By {user.name} · {titleCase(form.category || 'News')}
            </p>
            <ArticleBody blocks={previewBlocks} onZoom={() => {}} />
          </div>
        )}
      </div>
      <div className="panel" style={{ marginTop: '1.2rem' }}>
        <h3><Sparkles size={18} aria-hidden="true" /> AI assistant</h3>
        <p style={{ color: 'var(--slate)', fontSize: '0.9rem', marginBottom: '0.8rem' }}>
          Suggestions only — an editor always has the final word.
        </p>
        <span style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {[['summary', 'Write summary'], ['headlines', 'Headline ideas'], ['tags', 'Suggest tags'],
            ['category', 'Suggest section'], ['seo', 'SEO check'], ['duplicates', 'Check duplicates']]
            .map(([action, label]) => (
              <button key={action} type="button" className="btn btn-ghost btn-sm"
                disabled={aiBusy === action} onClick={() => runAi(action)}>
                <Sparkles size={14} aria-hidden="true" /> {aiBusy === action ? 'Thinking…' : label}
              </button>
            ))}
        </span>
        {aiResult && (
          <div className="ai-result" style={{ marginTop: '0.9rem' }} role="status">
            <strong>{titleCase(aiResult.action)}:</strong>{'\n'}{aiResult.result}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', marginTop: '1.2rem' }}>
        <button type="button" className="btn btn-navy" disabled={busy} onClick={() => save(false)}>
          <Save size={16} aria-hidden="true" /> {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Save draft'}
        </button>
        <button type="button" className="btn btn-gold" disabled={busy} onClick={() => save(true)}>
          <Send size={16} aria-hidden="true" /> Save &amp; submit for review
        </button>
      </div>
      {mediaOpen && (
        <MediaPicker onClose={() => setMediaOpen(false)}
          onPick={(m) => { setForm({ ...form, imageId: m.id }); setMediaOpen(false); toast('Lead image attached.', 'success'); }} />
      )}
    </div>
  );
}
function MediaPicker({ onClose, onPick }) {
  const { data, loading, error, reload } = useAsync(() => get('/newsroom/media').then((d) => d.media || []), []);
  const [filter, setFilter] = useState('');
  const items = (data || []).filter((m) =>
    !filter || `${m.alt || ''} ${m.category || ''}`.toLowerCase().includes(filter.toLowerCase()));
  return (
    <Modal title="Media library" sub="Choose a lead image for this story." onClose={onClose} wide>
      <div className="field">
        <label htmlFor="nf-media-filter">Filter by description or category</label>
        <input id="nf-media-filter" type="search" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      {loading ? <LoadingRow label="Loading media…" />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : items.length === 0 ? (
            <StateBox icon={ImageIcon} title="No media found"
              message="Try a different filter, or ask the picture desk to add images." />
          ) : (
            <div className="media-grid">
              {items.map((m) => (
                <button key={m.id} type="button" className="media-tile" onClick={() => onPick(m)}
                  aria-label={`Use image: ${m.alt || m.category || 'newsroom photo'}`}>
                  <img src={imgSrc(m)} alt={m.alt || ''} loading="lazy" />
                  <span className="cap">{m.alt || titleCase(m.category || 'Photo')}</span>
                </button>
              ))}
            </div>
          )}
    </Modal>
  );
}

function Newsroom({ initialTab = 'overview' }) {
  const { user, setAuthModal, navigate } = useNF();
  const [tab, setTab] = useState(initialTab);
  const [editing, setEditing] = useState(null);
  useEffect(() => { setTab(initialTab); }, [initialTab]);
  if (!user) {
    return (
      <main className="wrap page" id="main">
        <StateBox icon={PenLine} title="Newsroom sign-in required"
          message="Journalists and editors sign in with their NewsFlow staff account."
          action={(
            <button type="button" className="btn btn-gold" onClick={() => setAuthModal('login')}>
              <LogIn size={15} aria-hidden="true" /> Sign in
            </button>
          )} />
      </main>
    );
  }
  if (!STAFF_ROLES.includes(user.role)) {
    return (
      <main className="wrap page" id="main">
        <StateBox icon={ShieldAlert} title="Staff access only"
          message="Your reader account does not include newsroom access. If you are joining the team, ask an editor to upgrade your role."
          action={(
            <button type="button" className="btn btn-navy" onClick={() => navigate('dashboard')}>
              Go to my dashboard
            </button>
          )} />
      </main>
    );
  }
  const isEditor = EDITOR_ROLES.includes(user.role);
  const isAdmin = ADMIN_ROLES.includes(user.role);
  const nav = [
    ['Newsroom', [
      ['overview', 'Overview', Gauge],
      ['mine', 'My Articles', FileText],
      ['create', 'Create Article', FilePlus2],
      ...(isEditor ? [['queue', 'Review Queue', Inbox]] : []),
      ['assignments', 'Assignments', ClipboardList],
      ['calendar', 'Calendar', CalendarDays],
      ['media', 'Media Library', ImageIcon],
      ['ai', 'AI Assistant', Sparkles],
    ]],
    ...(isEditor ? [['Editorial & Admin', [
      ['analytics', 'Analytics', BarChart3],
      ['homepage', 'Homepage Builder', LayoutGridIcon],
      ['ads', 'Ads Manager', Megaphone],
      ['newsletter', 'Newsletter Studio', Mail],
      ['comments', 'Comments Moderation', MessageCircle],
      ...(isAdmin ? [
        ['users', 'Users & Roles', Users],
        ['audit', 'Audit Log', ScrollText],
        ['settings', 'Settings', Settings],
        ['backup', 'Backup Export', Database],
      ] : []),
    ]]] : []),
  ];
  const startEdit = (article) => { setEditing(article); setTab('create'); };
  return (
    <main className="wrap page" id="main">
      <div className="dash">
        <aside className="dash-side">
          <div className="dash-user">
            <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
            <span>
              <span className="who">{user.name}</span>
              <br /><span className="role">{titleCase(user.role)} · Newsroom</span>
            </span>
          </div>
          <nav className="dash-nav" aria-label="Newsroom">
            {nav.map(([group, items]) => (
              <React.Fragment key={group}>
                <span className="nav-group">{group}</span>
                {items.map(([key, label, Icon]) => (
                  <button key={key} type="button" aria-current={tab === key ? 'page' : undefined}
                    onClick={() => { if (key !== 'create') setEditing(null); setTab(key); }}>
                    <Icon size={18} aria-hidden="true" /> {label}
                  </button>
                ))}
              </React.Fragment>
            ))}
            <span className="nav-group">Reader</span>
            <button type="button" onClick={() => navigate('dashboard')}>
              <CircleUserRound size={18} aria-hidden="true" /> My Dashboard
            </button>
            <button type="button" onClick={() => navigate('home')}>
              <Home size={18} aria-hidden="true" /> Front Page
            </button>
          </nav>
        </aside>
        <section className="dash-main" aria-live="polite">
          <NewsroomTab tab={tab} goTab={setTab} editing={editing}
            startEdit={startEdit} clearEditing={() => setEditing(null)} />
        </section>
      </div>
    </main>
  );
}
function LayoutGridIcon(props) {
  return <Layers size={18} aria-hidden="true" {...props} />;
}

function NewsroomTab({ tab, goTab, editing, startEdit, clearEditing }) {
  const { user, toast, openArticle } = useNF();
  const overview = useAsync(
    () => (['overview', 'assignments', 'calendar'].includes(tab)
      ? get('/newsroom/overview') : Promise.resolve(null)),
    [tab]
  );
  const [scope, setScope] = useState('mine');
  const listScope = tab === 'queue' ? 'queue' : scope;
  const list = useAsync(
    () => (['mine', 'queue'].includes(tab)
      ? get(`/newsroom/articles${qs({ scope: listScope })}`).then((d) => d.articles || d.items || [])
      : Promise.resolve(null)),
    [tab, listScope]
  );

  if (tab === 'overview') {
    const d = overview.data;
    const counts = d?.counts || {};
    const cards = [
      ['My stories', counts.mine ?? counts.myArticles ?? (d?.myArticles || []).length, FileText],
      ['In review queue', counts.queue ?? (d?.queue || []).length, Inbox],
      ['Published', counts.published ?? '—', Zap],
      ['Drafts', counts.drafts ?? counts.draft ?? '—', PenLine],
      ['Assignments', counts.assignments ?? (d?.assignments || []).length, ClipboardList],
      ['Unread alerts', counts.notifications ?? (d?.notifications || []).filter((n) => !n.read).length, Bell],
    ];
    return (
      <>
        <h2>Newsroom Overview</h2>
        <p className="page-sub">
          Signed in as {user.name} ({titleCase(user.role)}).
          {user.role === 'journalist' && ' Stories you submit are reviewed and published by an editor.'}
        </p>
        {overview.loading && !d ? <LoadingRow label="Loading the newsroom…" />
          : overview.error ? <ErrorBox error={overview.error} onRetry={overview.reload} />
            : d && (
              <>
                <div className="stat-grid">
                  {cards.map(([label, value, Icon]) => (
                    <div className="stat-card" key={label}>
                      <Icon className="stat-icon" size={20} aria-hidden="true" />
                      <span className="stat-value">{typeof value === 'number' ? fmtNum(value) : value}</span>
                      <span className="stat-label">{label}</span>
                    </div>
                  ))}
                </div>
                <div className="panel">
                  <h3><Zap size={18} aria-hidden="true" /> Quick actions</h3>
                  <span style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-gold btn-sm" onClick={() => goTab('create')}>
                      <FilePlus2 size={15} aria-hidden="true" /> New story
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => goTab('mine')}>
                      <FileText size={15} aria-hidden="true" /> My articles
                    </button>
                    {EDITOR_ROLES.includes(user.role) && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => goTab('queue')}>
                        <Inbox size={15} aria-hidden="true" /> Review queue
                      </button>
                    )}
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => goTab('media')}>
                      <ImageIcon size={15} aria-hidden="true" /> Media library
                    </button>
                  </span>
                </div>
                {(d.myArticles || []).length > 0 && (
                  <>
                    <h3 style={{ fontSize: '1.3rem', marginBottom: '0.8rem' }}>Recent stories</h3>
                    <NewsroomTable articles={d.myArticles.slice(0, 6)}
                      onChanged={overview.reload} onEdit={startEdit}
                      emptyTitle="No stories yet" emptyMsg="Create your first story." />
                  </>
                )}
                {(d.notifications || []).length > 0 && (
                  <div className="panel" style={{ marginTop: '1.4rem' }}>
                    <h3><Bell size={18} aria-hidden="true" /> Newsroom alerts</h3>
                    {d.notifications.slice(0, 6).map((n) => (
                      <div className="notif-item" key={n.id}>
                        {!n.read && <span className="unread-dot" aria-label="Unread" />}
                        <span style={{ flex: 1 }}>
                          <strong>{n.title || 'Update'}</strong>
                          {(n.body || n.message) && <><br /><span style={{ color: 'var(--slate)' }}>{n.body || n.message}</span></>}
                          <br /><time dateTime={n.createdAt}>{timeAgo(n.createdAt)}</time>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
      </>
    );
  }

  if (tab === 'mine' || tab === 'queue') {
    const isQueue = tab === 'queue';
    return (
      <>
        <h2>{isQueue ? 'Review Queue' : 'My Articles'}</h2>
        <p className="page-sub">
          {isQueue
            ? 'Submitted stories waiting for an editor: review, request changes, approve, schedule or publish.'
            : 'Drafts, submissions and published work under your byline.'}
        </p>
        {!isQueue && (
          <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', marginBottom: '1.2rem', alignItems: 'center' }}>
            <span className="seg" role="group" aria-label="Article scope">
              {[['mine', 'Mine'], ['scheduled', 'Scheduled'], ['published', 'Published'],
                ...(EDITOR_ROLES.includes(user.role) ? [['all', 'All stories']] : [])]
                .map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={scope === key}
                    onClick={() => setScope(key)}>{label}</button>
                ))}
            </span>
            <button type="button" className="btn btn-gold btn-sm" onClick={() => goTab('create')}>
              <FilePlus2 size={15} aria-hidden="true" /> New story
            </button>
          </div>
        )}
        {list.loading && !list.data ? <LoadingRow label="Loading stories…" />
          : list.error ? <ErrorBox error={list.error} onRetry={list.reload} />
            : (
              <NewsroomTable articles={list.data || []} onChanged={list.reload} onEdit={startEdit}
                emptyTitle={isQueue ? 'The queue is clear' : 'No stories in this view'}
                emptyMsg={isQueue
                  ? 'Submitted stories will land here for review.'
                  : 'Start a new story and it will appear here as a draft.'} />
            )}
      </>
    );
  }

  if (tab === 'create') {
    return (
      <>
        <h2>{editing ? 'Edit Story' : 'Create Article'}</h2>
        <p className="page-sub">
          {editing
            ? `Editing “${editing.headline}”.`
            : 'Write it, preview it, then save a draft or submit it for editorial review.'}
          {user.role === 'journalist' && ' Publishing stays with the editors.'}
        </p>
        {editing && (
          <button type="button" className="btn btn-ghost btn-sm" style={{ marginBottom: '1.1rem' }}
            onClick={clearEditing}>
            <X size={14} aria-hidden="true" /> Stop editing, start a new story
          </button>
        )}
        <ArticleEditor key={editing?.id || 'new'} initial={editing}
          onSaved={() => { clearEditing(); goTab('mine'); }} />
      </>
    );
  }

  if (tab === 'assignments' || tab === 'calendar') {
    const d = overview.data;
    const items = tab === 'assignments' ? (d?.assignments || []) : (d?.calendar || []);
    return (
      <>
        <h2>{tab === 'assignments' ? 'Assignments' : 'Editorial Calendar'}</h2>
        <p className="page-sub">
          {tab === 'assignments'
            ? 'Stories assigned to you by the desk, with deadlines.'
            : 'Scheduled and planned coverage across the newsroom.'}
        </p>
        {overview.loading && !d ? <LoadingRow />
          : overview.error ? <ErrorBox error={overview.error} onRetry={overview.reload} />
            : items.length === 0 ? (
              <StateBox icon={tab === 'assignments' ? ClipboardList : CalendarDays}
                title={tab === 'assignments' ? 'No assignments right now' : 'Nothing scheduled'}
                message={tab === 'assignments'
                  ? 'New assignments from your editor will appear here.'
                  : 'Scheduled stories and planned coverage will appear here.'} />
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th scope="col">{tab === 'assignments' ? 'Assignment' : 'Planned story'}</th>
                      <th scope="col">When</th><th scope="col">Status</th><th scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, i) => (
                      <tr key={item.id || i}>
                        <td>
                          <strong style={{ fontFamily: 'var(--font-head)' }}>
                            {item.headline || item.title || 'Untitled'}
                          </strong>
                          {(item.brief || item.note || item.description) && (
                            <><br /><span style={{ color: 'var(--slate)', fontSize: '0.85rem' }}>
                              {item.brief || item.note || item.description}
                            </span></>
                          )}
                          {item.assignedBy && (
                            <><br /><span style={{ color: 'var(--slate)', fontSize: '0.82rem' }}>
                              Assigned by {item.assignedBy}
                            </span></>
                          )}
                        </td>
                        <td>{fmtDateTime(item.deadline || item.dueAt || item.scheduledAt || item.date)}</td>
                        <td>
                          <span className={`status-pill ${item.status || 'scheduled'}`}>
                            {titleCase(item.status || 'planned')}
                          </span>
                        </td>
                        <td>
                          {item.slug ? (
                            <button type="button" className="btn btn-ghost btn-sm"
                              onClick={() => openArticle(item.slug)}>
                              <Eye size={14} aria-hidden="true" /> Open story
                            </button>
                          ) : (
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => goTab('create')}>
                              <PenLine size={14} aria-hidden="true" /> Start writing
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
      </>
    );
  }

  if (tab === 'media') return <MediaTab />;
  if (tab === 'ai') return <AiTab />;
  return <AdminTab tab={tab} />;
}

function MediaTab() {
  const { toast } = useNF();
  const { data, loading, error, reload } = useAsync(() => get('/newsroom/media').then((d) => d.media || []), []);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const items = (data || []).filter((m) =>
    !filter || `${m.alt || ''} ${m.category || ''} ${m.credit || ''}`.toLowerCase().includes(filter.toLowerCase()));
  const copyRef = async (m) => {
    try {
      await navigator.clipboard.writeText(imgSrc(m) || '');
      toast('Image address copied.', 'success');
    } catch { toast('Copying was blocked by the browser.', 'error'); }
  };
  return (
    <>
      <h2>Media Library</h2>
      <p className="page-sub">Photographs cleared for publication, with captions and credits.</p>
      <div className="filter-bar">
        <Search size={16} aria-hidden="true" style={{ color: 'var(--accent-ink)' }} />
        <label className="sr-only" htmlFor="nf-media-search">Filter media</label>
        <input id="nf-media-search" type="search" value={filter} className="grow"
          onChange={(e) => setFilter(e.target.value)} />
        <span style={{ color: 'var(--slate)', fontSize: '0.88rem' }}>{items.length} images</span>
      </div>
      {loading ? <LoadingRow label="Loading media…" />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : items.length === 0 ? (
            <StateBox icon={ImageIcon} title="No media matches"
              message="Try another keyword, or clear the filter." />
          ) : (
            <div className="media-grid">
              {items.map((m) => (
                <div key={m.id}>
                  <button type="button" className="media-tile" style={{ width: '100%' }}
                    aria-pressed={selected?.id === m.id}
                    onClick={() => setSelected(selected?.id === m.id ? null : m)}
                    aria-label={`Select image: ${m.alt || m.category || 'photo'}`}>
                    <img src={imgSrc(m)} alt={m.alt || ''} loading="lazy" />
                    <span className="cap">
                      {m.alt || titleCase(m.category || 'Photo')}
                      {m.credit ? ` · ${m.credit}` : ''}
                    </span>
                  </button>
                  {selected?.id === m.id && (
                    <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: '0.45rem' }}
                      onClick={() => copyRef(m)}>
                      <Link2 size={14} aria-hidden="true" /> Copy image address
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
    </>
  );
}

function AiTab() {
  const { toast } = useNF();
  const [action, setAction] = useState('summary');
  const [headline, setHeadline] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (e) => {
    e.preventDefault();
    if (!headline.trim() && !bodyText.trim()) {
      toast('Add a headline or story text first.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await post('/newsroom/ai', { action, headline, bodyText });
      setResult(typeof res.result === 'string' ? res.result : JSON.stringify(res.result, null, 2));
    } catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <>
      <h2>AI Assistant</h2>
      <p className="page-sub">
        Drafting help for summaries, headlines, tags, sections, SEO and duplicate checks.
        Everything it suggests needs an editor&apos;s eye before publication.
      </p>
      <form className="panel" onSubmit={run}>
        <div className="field">
          <label htmlFor="nf-ai-action">Task</label>
          <select id="nf-ai-action" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="summary">Write a summary</option>
            <option value="headlines">Headline ideas</option>
            <option value="tags">Suggest tags</option>
            <option value="category">Suggest a section</option>
            <option value="seo">SEO check</option>
            <option value="duplicates">Check for duplicates</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="nf-ai-headline">Headline</label>
          <input id="nf-ai-headline" value={headline} onChange={(e) => setHeadline(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="nf-ai-body">Story text</label>
          <textarea id="nf-ai-body" value={bodyText} onChange={(e) => setBodyText(e.target.value)}
            style={{ minHeight: '10rem' }} />
        </div>
        <button type="submit" className="btn btn-navy" disabled={busy}>
          <Sparkles size={16} aria-hidden="true" /> {busy ? 'Thinking…' : 'Ask the assistant'}
        </button>
        {result && (
          <div className="ai-result" style={{ marginTop: '1.1rem' }} role="status">
            <strong>{titleCase(action)}:</strong>{'\n'}{result}
          </div>
        )}
      </form>
    </>
  );
}

/* ---------------- admin panels ---------------- */
function AdminTab({ tab }) {
  if (tab === 'analytics') return <AnalyticsPanel />;
  if (tab === 'homepage') return <HomepagePanel />;
  if (tab === 'ads') return <AdsPanel />;
  if (tab === 'newsletter') return <NewsletterStudio />;
  if (tab === 'users') return <UsersPanel />;
  if (tab === 'comments') return <CommentsPanel />;
  if (tab === 'audit') return <AuditPanel />;
  if (tab === 'settings') return <SettingsPanel />;
  if (tab === 'backup') return <BackupPanel />;
  return (
    <StateBox icon={CircleHelp} title="Unknown panel"
      message="Pick a section from the newsroom menu." />
  );
}

function AnalyticsPanel() {
  const [days, setDays] = useState(7);
  const overview = useAsync(() => get('/admin/overview'), []);
  const analytics = useAsync(() => get(`/admin/analytics${qs({ days })}`), [days]);
  const kpis = overview.data?.kpis || {};
  const series = analytics.data?.series || [];
  const maxViews = Math.max(1, ...series.map((s) => s.views || 0));
  return (
    <>
      <h2>Analytics</h2>
      <p className="page-sub">Audience, reading and search behaviour across NewsFlow.</p>
      {overview.loading && !overview.data ? <LoadingRow label="Loading analytics…" />
        : overview.error ? <ErrorBox error={overview.error} onRetry={overview.reload} />
          : (
            <>
              <div className="stat-grid">
                {Object.entries(kpis).slice(0, 8).map(([key, value]) => (
                  <div className="stat-card" key={key}>
                    <Activity className="stat-icon" size={20} aria-hidden="true" />
                    <span className="stat-value">
                      {typeof value === 'number' ? fmtNum(value) : String(value)}
                    </span>
                    <span className="stat-label">{titleCase(key)}</span>
                  </div>
                ))}
                {Object.keys(kpis).length === 0 && (
                  <div className="stat-card">
                    <Activity className="stat-icon" size={20} aria-hidden="true" />
                    <span className="stat-value">—</span>
                    <span className="stat-label">Key figures appear as traffic is recorded</span>
                  </div>
                )}
              </div>
              <div className="panel">
                <h3><BarChart3 size={18} aria-hidden="true" /> Views &amp; visitors</h3>
                <span className="seg" role="group" aria-label="Analytics range" style={{ marginBottom: '0.6rem' }}>
                  {[7, 14, 30].map((d) => (
                    <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}>
                      {d} days
                    </button>
                  ))}
                </span>
                {analytics.loading && !analytics.data ? <LoadingRow />
                  : analytics.error ? <ErrorBox error={analytics.error} onRetry={analytics.reload} />
                    : series.length === 0 ? (
                      <p style={{ color: 'var(--slate)' }}>No traffic recorded in this period yet.</p>
                    ) : (
                      <>
                        <div className="bar-chart" role="img"
                          aria-label={`Daily views for the last ${days} days, peaking at ${fmtNum(maxViews)}`}>
                          {series.map((s, i) => (
                            <div className="bar-col" key={s.date || i}>
                              <span className="bar-value">{fmtNum(s.views || 0)}</span>
                              <div className="bar" style={{ height: `${Math.max(2, ((s.views || 0) / maxViews) * 100)}%` }} />
                              <span className="bar-label">
                                {s.date ? new Date(s.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="table-wrap" style={{ marginTop: '1rem' }}>
                          <table className="data">
                            <thead><tr><th scope="col">Date</th><th scope="col">Views</th><th scope="col">Visitors</th></tr></thead>
                            <tbody>
                              {series.map((s, i) => (
                                <tr key={s.date || i}>
                                  <td>{fmtDate(s.date)}</td>
                                  <td>{fmtNum(s.views || 0)}</td>
                                  <td>{fmtNum(s.visitors || 0)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
              </div>
              <div className="grid-2">
                <BreakdownPanel title="By section" rows={analytics.data?.byCategory} />
                <BreakdownPanel title="By device" rows={analytics.data?.byDevice} />
              </div>
              {(analytics.data?.topArticles || overview.data?.topArticles || []).length > 0 && (
                <div className="panel">
                  <h3><Flame size={18} aria-hidden="true" /> Top stories</h3>
                  <div className="side-box" style={{ border: 0 }}>
                    {(analytics.data?.topArticles || overview.data.topArticles).slice(0, 5)
                      .map((a, i) => <RankItem key={a.id || i} article={a} rank={i + 1} />)}
                  </div>
                </div>
              )}
              {(analytics.data?.searches || []).length > 0 && (
                <div className="panel">
                  <h3><Search size={18} aria-hidden="true" /> Top searches</h3>
                  <div className="tag-cloud" style={{ padding: 0 }}>
                    {analytics.data.searches.map((s, i) => {
                      const label = typeof s === 'string' ? s : s.query || s.term;
                      const count = typeof s === 'string' ? null : s.count;
                      return (
                        <span key={i} className="chip">
                          {label}{count != null ? ` · ${fmtNum(count)}` : ''}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
              {(overview.data?.recentActivity || []).length > 0 && (
                <div className="panel">
                  <h3><Activity size={18} aria-hidden="true" /> Recent activity</h3>
                  {overview.data.recentActivity.slice(0, 8).map((a, i) => (
                    <div className="notif-item" key={a.id || i}>
                      <span style={{ flex: 1 }}>
                        {a.text || a.action || a.message || 'Activity'}
                        <br /><time dateTime={a.createdAt}>{timeAgo(a.createdAt)}</time>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
    </>
  );
}
function BreakdownPanel({ title, rows }) {
  const list = Array.isArray(rows)
    ? rows.map((r) => [r.name || r.category || r.device || r.label, r.views ?? r.count ?? r.value ?? 0])
    : Object.entries(rows || {});
  const max = Math.max(1, ...list.map(([, v]) => Number(v) || 0));
  return (
    <div className="panel">
      <h3><PieIcon /> {title}</h3>
      {list.length === 0 ? (
        <p style={{ color: 'var(--slate)' }}>No data recorded yet.</p>
      ) : list.map(([label, value]) => (
        <div key={label} style={{ marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.3rem' }}>
            <span>{titleCase(String(label))}</span><strong>{fmtNum(value)}</strong>
          </div>
          <div className="goal-bar" aria-hidden="true">
            <div style={{ width: `${(Number(value) / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
function PieIcon() {
  return <BarChart3 size={18} aria-hidden="true" style={{ color: 'var(--accent-ink)' }} />;
}

function HomepagePanel() {
  const { toast, reloadBoot } = useNF();
  const { data, loading, error, reload } = useAsync(() => get('/admin/homepage'), []);
  const [sections, setSections] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data?.sections) setSections(data.sections); }, [data]);
  const move = (idx, delta) => {
    setSections((list) => {
      const next = [...list];
      const target = idx + delta;
      if (target < 0 || target >= next.length) return list;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };
  const update = (idx, patchObj) => setSections((list) =>
    list.map((s, i) => (i === idx ? { ...s, ...patchObj } : s)));
  const save = async () => {
    setBusy(true);
    try {
      await patch('/admin/homepage', { sections });
      toast('Homepage layout saved and live.', 'success');
      reloadBoot();
    } catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <>
      <h2>Homepage Builder</h2>
      <p className="page-sub">Order, visibility, layout and story count for every front-page section.</p>
      {loading && !sections ? <LoadingRow label="Loading homepage sections…" />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : !sections || sections.length === 0 ? (
            <StateBox icon={Layers} title="No homepage sections configured"
              message="Sections will appear here once the front page is set up." />
          ) : (
            <div className="panel">
              {sections.map((s, i) => (
                <div className="homepage-row" key={s.key || i}>
                  <GripVertical size={17} aria-hidden="true" style={{ color: 'var(--slate)' }} />
                  <span className="grow">
                    <strong>{s.title || titleCase(s.key || `Section ${i + 1}`)}</strong>
                    <br />
                    <span style={{ color: 'var(--slate)', fontSize: '0.82rem' }}>
                      {s.key}{s.category ? ` · ${titleCase(s.category)}` : ''}
                    </span>
                  </span>
                  <label style={{ fontSize: '0.85rem' }}>
                    Layout{' '}
                    <select aria-label={`Layout for ${s.title || s.key}`} value={s.layout || 'grid'}
                      onChange={(e) => update(i, { layout: e.target.value })}
                      style={{ padding: '0.4rem 0.5rem', border: '1px solid var(--border-strong)', borderRadius: '6px', background: 'var(--surface)' }}>
                      {['lead', 'grid', 'list', 'opinion', 'video', 'photo'].map((l) => (
                        <option key={l} value={l}>{titleCase(l)}</option>
                      ))}
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem' }}>
                    Stories{' '}
                    <input type="number" min={1} max={12} aria-label={`Story count for ${s.title || s.key}`}
                      value={s.count ?? 6} onChange={(e) => update(i, { count: Number(e.target.value) })} />
                  </label>
                  <button type="button" role="switch" aria-checked={s.visible !== false}
                    aria-label={`Show ${s.title || s.key} on the homepage`} className="switch"
                    onClick={() => update(i, { visible: s.visible === false })} />
                  <span className="row-actions">
                    <button type="button" className="icon-btn" aria-label="Move section up"
                      disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp size={16} aria-hidden="true" />
                    </button>
                    <button type="button" className="icon-btn" aria-label="Move section down"
                      disabled={i === sections.length - 1} onClick={() => move(i, 1)}>
                      <ArrowDown size={16} aria-hidden="true" />
                    </button>
                  </span>
                </div>
              ))}
              <button type="button" className="btn btn-navy" style={{ marginTop: '1.1rem' }}
                disabled={busy} onClick={save}>
                <Save size={16} aria-hidden="true" /> {busy ? 'Saving…' : 'Save homepage layout'}
              </button>
            </div>
          )}
    </>
  );
}

function AdsPanel() {
  const { toast, confirm } = useNF();
  const { data, loading, error, reload } = useAsync(
    () => get('/admin/ads').then((d) => d.ads || d.items || []), []
  );
  const [form, setForm] = useState({ title: '', body: '', cta: '', placement: 'home', image: '' });
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingId) await patch(`/admin/ads/${editingId}`, form);
      else await post('/admin/ads', form);
      toast(editingId ? 'Advert updated.' : 'Advert created. It is labelled Sponsored wherever it appears.', 'success');
      setForm({ title: '', body: '', cta: '', placement: 'home', image: '' });
      setEditingId(null);
      reload();
    } catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  };
  const toggleActive = async (ad) => {
    try {
      await patch(`/admin/ads/${ad.id}`, { active: ad.active === false });
      toast(ad.active === false ? 'Advert activated.' : 'Advert paused.', 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <>
      <h2>Ads Manager</h2>
      <p className="page-sub">House and sponsor placements. Every advert is labelled “Sponsored” for readers.</p>
      <form className="panel" onSubmit={submit}>
        <h3><Megaphone size={18} aria-hidden="true" /> {editingId ? 'Edit advert' : 'New advert'}</h3>
        <div className="field">
          <label htmlFor="nf-ad-title">Title</label>
          <input id="nf-ad-title" required value={form.title} onChange={set('title')} />
        </div>
        <div className="field">
          <label htmlFor="nf-ad-body">Body copy</label>
          <textarea id="nf-ad-body" value={form.body} onChange={set('body')} style={{ minHeight: '4.5rem' }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(11rem,1fr))', gap: '0.9rem' }}>
          <div className="field">
            <label htmlFor="nf-ad-cta">Button text</label>
            <input id="nf-ad-cta" value={form.cta} onChange={set('cta')} />
          </div>
          <div className="field">
            <label htmlFor="nf-ad-placement">Placement</label>
            <select id="nf-ad-placement" value={form.placement} onChange={set('placement')}>
              {['home', 'sidebar', 'article', 'category'].map((p) => (
                <option key={p} value={p}>{titleCase(p)}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="nf-ad-image">Image address (optional)</label>
            <input id="nf-ad-image" type="url" value={form.image} onChange={set('image')} />
          </div>
        </div>
        <span style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-navy btn-sm" disabled={busy}>
            <Save size={15} aria-hidden="true" /> {busy ? 'Saving…' : editingId ? 'Save advert' : 'Create advert'}
          </button>
          {editingId && (
            <button type="button" className="btn btn-ghost btn-sm"
              onClick={() => { setEditingId(null); setForm({ title: '', body: '', cta: '', placement: 'home', image: '' }); }}>
              Cancel editing
            </button>
          )}
        </span>
      </form>
      {loading && !data ? <LoadingRow label="Loading adverts…" />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : !data || data.length === 0 ? (
            <StateBox icon={Megaphone} title="No adverts yet"
              message="Create the first placement above." />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th scope="col">Advert</th><th scope="col">Placement</th>
                    <th scope="col">Impressions</th><th scope="col">Clicks</th>
                    <th scope="col">Status</th><th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((ad) => (
                    <tr key={ad.id}>
                      <td><strong>{ad.title}</strong>{ad.body && <><br /><span style={{ color: 'var(--slate)' }}>{ad.body}</span></>}</td>
                      <td>{titleCase(ad.placement || '')}</td>
                      <td>{fmtNum(ad.impressions || 0)}</td>
                      <td>{fmtNum(ad.clicks || 0)}</td>
                      <td>
                        <span className={`status-pill ${ad.active === false ? 'archived' : 'active'}`}>
                          {ad.active === false ? 'Paused' : 'Active'}
                        </span>
                      </td>
                      <td>
                        <span className="row-actions">
                          <button type="button" className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setEditingId(ad.id);
                              setForm({
                                title: ad.title || '', body: ad.body || '', cta: ad.cta || '',
                                placement: ad.placement || 'home', image: imgSrc(ad.image) || '',
                              });
                              window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
                            }}>
                            <Pencil size={14} aria-hidden="true" /> Edit
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleActive(ad)}>
                            {ad.active === false ? 'Activate' : 'Pause'}
                          </button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
    </>
  );
}

function NewsletterStudio() {
  const { toast, confirm } = useNF();
  const { data, loading, error, reload } = useAsync(() => get('/admin/newsletter'), []);
  const [form, setForm] = useState({ subject: '', body: '', template: '' });
  const [busy, setBusy] = useState(false);
  const subscribers = data?.subscribers || [];
  const campaigns = data?.campaigns || [];
  const templates = data?.templates || [];
  const send = async (e) => {
    e.preventDefault();
    const ok = await confirm({
      title: 'Send this campaign?',
      message: `“${form.subject}” will go to ${fmtNum(subscribers.length)} subscribers.`,
      confirmLabel: 'Send campaign',
    });
    if (!ok) return;
    setBusy(true);
    try {
      await post('/admin/newsletter/campaigns', form);
      toast('Campaign queued for delivery.', 'success');
      setForm({ subject: '', body: '', template: '' });
      reload();
    } catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <>
      <h2>Newsletter Studio</h2>
      <p className="page-sub">Subscribers, templates and Morning Briefing campaigns.</p>
      {loading && !data ? <LoadingRow label="Loading newsletter data…" />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : (
            <>
              <div className="stat-grid">
                <div className="stat-card">
                  <Users className="stat-icon" size={20} aria-hidden="true" />
                  <span className="stat-value">{fmtNum(subscribers.length)}</span>
                  <span className="stat-label">Subscribers</span>
                </div>
                <div className="stat-card">
                  <Send className="stat-icon" size={20} aria-hidden="true" />
                  <span className="stat-value">{fmtNum(campaigns.length)}</span>
                  <span className="stat-label">Campaigns sent</span>
                </div>
                <div className="stat-card">
                  <FileText className="stat-icon" size={20} aria-hidden="true" />
                  <span className="stat-value">{fmtNum(templates.length)}</span>
                  <span className="stat-label">Templates</span>
                </div>
              </div>
              <form className="panel" onSubmit={send}>
                <h3><Mail size={18} aria-hidden="true" /> New campaign</h3>
                <div className="field">
                  <label htmlFor="nf-camp-subject">Subject line</label>
                  <input id="nf-camp-subject" required value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                </div>
                {templates.length > 0 && (
                  <div className="field">
                    <label htmlFor="nf-camp-template">Template</label>
                    <select id="nf-camp-template" value={form.template}
                      onChange={(e) => setForm({ ...form, template: e.target.value })}>
                      <option value="">No template</option>
                      {templates.map((tp, i) => (
                        <option key={tp.id || i} value={tp.id || tp.name}>
                          {tp.name || tp.title || `Template ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="field">
                  <label htmlFor="nf-camp-body">Email body</label>
                  <textarea id="nf-camp-body" required value={form.body}
                    onChange={(e) => setForm({ ...form, body: e.target.value })}
                    style={{ minHeight: '9rem' }} />
                </div>
                <button type="submit" className="btn btn-navy btn-sm" disabled={busy}>
                  <Send size={15} aria-hidden="true" /> {busy ? 'Sending…' : 'Send campaign'}
                </button>
              </form>
              <div className="grid-2">
                <div className="panel">
                  <h3><Users size={18} aria-hidden="true" /> Recent subscribers</h3>
                  {subscribers.length === 0
                    ? <p style={{ color: 'var(--slate)' }}>No subscribers yet.</p>
                    : subscribers.slice(0, 10).map((s, i) => (
                      <div className="toggle-row" key={s.id || s.email || i}>
                        <span>
                          <span className="t-label">{s.name || s.email}</span>
                          {s.name && <><br /><span className="t-desc">{s.email}</span></>}
                        </span>
                        <span style={{ color: 'var(--slate)', fontSize: '0.82rem' }}>
                          {s.createdAt ? timeAgo(s.createdAt) : ''}
                        </span>
                      </div>
                    ))}
                  <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: '0.9rem' }}
                    onClick={() => { downloadJSON('newsflow-subscribers.json', subscribers); toast('Subscriber list exported.', 'success'); }}>
                    <Download size={14} aria-hidden="true" /> Export subscribers
                  </button>
                </div>
                <div className="panel">
                  <h3><Send size={18} aria-hidden="true" /> Past campaigns</h3>
                  {campaigns.length === 0
                    ? <p style={{ color: 'var(--slate)' }}>No campaigns sent yet.</p>
                    : campaigns.slice(0, 10).map((c, i) => (
                      <div className="toggle-row" key={c.id || i}>
                        <span>
                          <span className="t-label">{c.subject || c.title || 'Campaign'}</span>
                          <br />
                          <span className="t-desc">
                            {c.sentAt || c.createdAt ? fmtDateTime(c.sentAt || c.createdAt) : ''}
                            {c.recipients != null ? ` · ${fmtNum(c.recipients)} recipients` : ''}
                          </span>
                        </span>
                        {c.status && <span className={`status-pill ${c.status}`}>{titleCase(c.status)}</span>}
                      </div>
                    ))}
                </div>
              </div>
            </>
          )}
    </>
  );
}

function UsersPanel() {
  const { toast, user: me } = useNF();
  const { data, loading, error, reload } = useAsync(
    () => get('/admin/users').then((d) => d.users || d.items || []), []
  );
  const [filter, setFilter] = useState('');
  const users = (data || []).filter((u) =>
    !filter || `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(filter.toLowerCase()));
  const update = async (u, patchObj, label) => {
    try {
      await patch(`/admin/users/${u.id}`, patchObj);
      toast(`${u.name}: ${label}.`, 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <>
      <h2>Users &amp; Roles</h2>
      <p className="page-sub">Reader and staff accounts. Role changes take effect on next sign-in.</p>
      <div className="filter-bar">
        <Search size={16} aria-hidden="true" style={{ color: 'var(--accent-ink)' }} />
        <label className="sr-only" htmlFor="nf-user-filter">Filter users</label>
        <input id="nf-user-filter" type="search" className="grow" value={filter}
          onChange={(e) => setFilter(e.target.value)} />
        <span style={{ color: 'var(--slate)', fontSize: '0.88rem' }}>{users.length} accounts</span>
      </div>
      {loading && !data ? <LoadingRow label="Loading accounts…" />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : users.length === 0 ? (
            <StateBox icon={Users} title="No accounts match" message="Try a different search." />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th scope="col">User</th><th scope="col">Role</th>
                    <th scope="col">Status</th><th scope="col">Joined</th><th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <span className="byline">
                          <span className="avatar" style={{ width: '2.2rem', height: '2.2rem', fontSize: '0.85rem' }} aria-hidden="true">
                            {initials(u.name)}
                          </span>
                          <span>
                            <strong>{u.name}</strong>{u.id === me.id ? ' (you)' : ''}
                            <br /><span style={{ color: 'var(--slate)', fontSize: '0.83rem' }}>{u.email}</span>
                          </span>
                        </span>
                      </td>
                      <td>
                        <label className="sr-only" htmlFor={`role-${u.id}`}>Role for {u.name}</label>
                        <select id={`role-${u.id}`} value={u.role} disabled={u.id === me.id}
                          onChange={(e) => update(u, { role: e.target.value }, `role set to ${titleCase(e.target.value)}`)}>
                          {['reader', 'journalist', 'editor', 'eic', 'admin', 'super_admin'].map((r) => (
                            <option key={r} value={r}>{titleCase(r)}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span className={`status-pill ${u.status || 'active'}`}>
                          {titleCase(u.status || 'active')}
                        </span>
                      </td>
                      <td>{u.createdAt ? fmtDate(u.createdAt) : '—'}</td>
                      <td>
                        <button type="button" className="btn btn-ghost btn-sm" disabled={u.id === me.id}
                          onClick={() => update(
                            u,
                            { status: u.status === 'suspended' ? 'active' : 'suspended' },
                            u.status === 'suspended' ? 'reactivated' : 'suspended'
                          )}>
                          {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
    </>
  );
}

function CommentsPanel() {
  const { toast, openArticle } = useNF();
  const { data, loading, error, reload } = useAsync(
    () => get('/admin/comments').then((d) => d.comments || d.items || []), []
  );
  const [filter, setFilter] = useState('all');
  const comments = (data || []).filter((c) => filter === 'all' || (c.status || 'visible') === filter
    || (filter === 'reported' && (c.reports || 0) > 0));
  const moderate = async (c, status) => {
    try {
      await patch(`/admin/comments/${c.id}`, { status });
      toast(`Comment ${status}.`, 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <>
      <h2>Comments Moderation</h2>
      <p className="page-sub">Keep discussion civil: approve, hide or remove reported comments.</p>
      <span className="seg" role="group" aria-label="Filter comments" style={{ marginBottom: '1.2rem' }}>
        {[['all', 'All'], ['reported', 'Reported'], ['visible', 'Visible'], ['hidden', 'Hidden']]
          .map(([key, label]) => (
            <button key={key} type="button" aria-pressed={filter === key}
              onClick={() => setFilter(key)}>{label}</button>
          ))}
      </span>
      {loading && !data ? <LoadingRow label="Loading comments…" />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : comments.length === 0 ? (
            <StateBox icon={MessageCircle} title="Nothing to moderate"
              message="Comments matching this filter will appear here." />
          ) : (
            <div className="panel">
              {comments.map((c) => (
                <div key={c.id} style={{ paddingBlock: '1rem', borderBottom: '1px solid var(--border)' }}>
                  <div className="comment-head">
                    <span className="name">{c.authorName || 'Reader'}</span>
                    <time dateTime={c.createdAt}>{timeAgo(c.createdAt)}</time>
                    {(c.reports || 0) > 0 && (
                      <span className="badge badge-breaking">
                        <Flag size={11} aria-hidden="true" /> {c.reports} reports
                      </span>
                    )}
                    <span className={`status-pill ${c.status || 'visible'}`}>{titleCase(c.status || 'visible')}</span>
                  </div>
                  <p className="comment-body">{c.body}</p>
                  {(c.articleHeadline || c.articleSlug) && (
                    <p style={{ color: 'var(--slate)', fontSize: '0.85rem' }}>
                      On: {c.articleHeadline || c.articleSlug}
                    </p>
                  )}
                  <span className="row-actions" style={{ marginTop: '0.5rem' }}>
                    <button type="button" className="btn btn-ghost btn-sm"
                      onClick={() => moderate(c, 'approved')}>
                      <Check size={14} aria-hidden="true" /> Approve
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm"
                      onClick={() => moderate(c, 'hidden')}>
                      Hide
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm"
                      onClick={() => moderate(c, 'removed')}>
                      <Trash2 size={14} aria-hidden="true" /> Remove
                    </button>
                    {(c.articleSlug || c.slug) && (
                      <button type="button" className="btn btn-ghost btn-sm"
                        onClick={() => openArticle(c.articleSlug || c.slug)}>
                        <Eye size={14} aria-hidden="true" /> View story
                      </button>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
    </>
  );
}

function AuditPanel() {
  const { data, loading, error, reload } = useAsync(
    () => get('/admin/audit').then((d) => d.entries || d.audit || d.items || []), []
  );
  return (
    <>
      <h2>Audit Log</h2>
      <p className="page-sub">Who changed what in the newsroom, and when.</p>
      {loading && !data ? <LoadingRow label="Loading audit log…" />
        : error ? <ErrorBox error={error} onRetry={reload} />
          : !data || data.length === 0 ? (
            <StateBox icon={ScrollText} title="No audit entries yet"
              message="Editorial and admin actions will be recorded here." />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr><th scope="col">When</th><th scope="col">Actor</th><th scope="col">Action</th><th scope="col">Detail</th></tr>
                </thead>
                <tbody>
                  {data.map((entry, i) => (
                    <tr key={entry.id || i}>
                      <td style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(entry.createdAt || entry.time)}</td>
                      <td>{entry.actorName || entry.actor || entry.user || 'System'}</td>
                      <td><span className="status-pill">{titleCase(entry.action || 'update')}</span></td>
                      <td>{entry.detail || entry.message || entry.target || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
    </>
  );
}

function SettingsPanel() {
  const { boot, toast, reloadBoot } = useNF();
  const settings = boot?.settings || {};
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [newCat, setNewCat] = useState({ slug: '', name: '', nameUr: '', description: '', color: '#E9B949' });
  useEffect(() => {
    setForm({
      siteName: settings.siteName || 'NewsFlow',
      tagline: settings.tagline || 'The World. In Focus.',
      contactEmail: settings.contactEmail || '',
      defaultEdition: settings.defaultEdition || 'pakistan',
      commentsEnabled: settings.commentsEnabled !== false,
      newsletterEnabled: settings.newsletterEnabled !== false,
      breakingTickerEnabled: settings.breakingTickerEnabled !== false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boot]);
  if (!form) return <LoadingRow label="Loading settings…" />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await patch('/admin/settings', form);
      toast('Site settings saved.', 'success');
      reloadBoot();
    } catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  };
  const addCategory = async (e) => {
    e.preventDefault();
    try {
      await post('/admin/categories', {
        ...newCat,
        slug: newCat.slug.trim().toLowerCase().replace(/\s+/g, '-'),
      });
      toast(`Section “${newCat.name}” created.`, 'success');
      setNewCat({ slug: '', name: '', nameUr: '', description: '', color: '#E9B949' });
      reloadBoot();
    } catch (err) { toast(err.message, 'error'); }
  };
  const editCategory = async (cat, patchObj) => {
    try {
      await patch(`/admin/categories/${cat.slug}`, patchObj);
      toast(`Section “${cat.name}” updated.`, 'success');
      reloadBoot();
    } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <>
      <h2>Settings</h2>
      <p className="page-sub">Site identity, reader features and sections.</p>
      <form className="panel" onSubmit={save}>
        <h3><Settings size={18} aria-hidden="true" /> Site</h3>
        <div className="field">
          <label htmlFor="nf-set-name">Site name</label>
          <input id="nf-set-name" value={form.siteName} onChange={set('siteName')} />
        </div>
        <div className="field">
          <label htmlFor="nf-set-tagline">Tagline</label>
          <input id="nf-set-tagline" value={form.tagline} onChange={set('tagline')} />
        </div>
        <div className="field">
          <label htmlFor="nf-set-email">Newsroom contact email</label>
          <input id="nf-set-email" type="email" value={form.contactEmail} onChange={set('contactEmail')} />
        </div>
        <div className="field">
          <label htmlFor="nf-set-edition">Default edition</label>
          <select id="nf-set-edition" value={form.defaultEdition} onChange={set('defaultEdition')}>
            {EDITIONS.map((e) => <option key={e} value={e}>{titleCase(e)}</option>)}
          </select>
        </div>
        <Toggle label="Reader comments" desc="Allow signed-in readers to comment on stories."
          checked={form.commentsEnabled}
          onChange={(v) => setForm({ ...form, commentsEnabled: v })} />
        <Toggle label="Newsletter signup" desc="Show Morning Briefing signup blocks."
          checked={form.newsletterEnabled}
          onChange={(v) => setForm({ ...form, newsletterEnabled: v })} />
        <Toggle label="Breaking news ticker" desc="Rotating breaking headlines under the navigation."
          checked={form.breakingTickerEnabled}
          onChange={(v) => setForm({ ...form, breakingTickerEnabled: v })} />
        <button type="submit" className="btn btn-navy btn-sm" style={{ marginTop: '1rem' }} disabled={busy}>
          <Save size={15} aria-hidden="true" /> {busy ? 'Saving…' : 'Save settings'}
        </button>
      </form>
      <div className="panel">
        <h3><Layers size={18} aria-hidden="true" /> Sections</h3>
        {(boot?.categories || []).map((cat) => (
          <div className="homepage-row" key={cat.slug}>
            <span className="swatch" aria-hidden="true"
              style={{ width: '0.8rem', height: '0.8rem', borderRadius: 3, background: cat.color || 'var(--gold)' }} />
            <span className="grow">
              <strong>{cat.name}</strong>
              {cat.nameUr && <span className="urdu" style={{ marginInlineStart: '0.5rem' }}>{cat.nameUr}</span>}
              <br /><span style={{ color: 'var(--slate)', fontSize: '0.82rem' }}>
                /{cat.slug}{cat.description ? ` · ${cat.description}` : ''}
              </span>
            </span>
            <label style={{ fontSize: '0.85rem' }}>
              Colour{' '}
              <input type="color" aria-label={`Colour for ${cat.name}`}
                defaultValue={cat.color || '#E9B949'}
                onChange={(e) => editCategory(cat, { color: e.target.value })} />
            </label>
          </div>
        ))}
        <form onSubmit={addCategory} style={{ marginTop: '1.2rem' }}>
          <h4 style={{ fontFamily: 'var(--font-ui)', fontWeight: 800, marginBottom: '0.7rem' }}>Add a section</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(10rem,1fr))', gap: '0.9rem' }}>
            <div className="field">
              <label htmlFor="nf-cat-name">Name</label>
              <input id="nf-cat-name" required value={newCat.name}
                onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="nf-cat-slug">Slug</label>
              <input id="nf-cat-slug" required value={newCat.slug}
                onChange={(e) => setNewCat({ ...newCat, slug: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="nf-cat-ur">Urdu name</label>
              <input id="nf-cat-ur" className="urdu" value={newCat.nameUr}
                onChange={(e) => setNewCat({ ...newCat, nameUr: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="nf-cat-color">Colour</label>
              <input id="nf-cat-color" type="color" value={newCat.color}
                onChange={(e) => setNewCat({ ...newCat, color: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="nf-cat-desc">Description</label>
            <input id="nf-cat-desc" value={newCat.description}
              onChange={(e) => setNewCat({ ...newCat, description: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-gold btn-sm">
            <Plus size={15} aria-hidden="true" /> Create section
          </button>
        </form>
      </div>
    </>
  );
}

function BackupPanel() {
  const { toast, confirm } = useNF();
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState(null);
  const run = async () => {
    const ok = await confirm({
      title: 'Export a full backup?',
      message: 'A JSON file with site data will download to this device. Store it somewhere safe.',
      confirmLabel: 'Export backup',
    });
    if (!ok) return;
    setBusy(true);
    try {
      const data = await get('/admin/backup');
      const stamp = new Date().toISOString().slice(0, 10);
      downloadJSON(`newsflow-backup-${stamp}.json`, data);
      const counts = Object.entries(data || {})
        .filter(([, v]) => Array.isArray(v))
        .map(([k, v]) => [k, v.length]);
      setSummary(counts);
      toast('Backup downloaded.', 'success');
    } catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <>
      <h2>Backup Export</h2>
      <p className="page-sub">Download a complete JSON snapshot of NewsFlow data for safekeeping.</p>
      <div className="panel">
        <h3><Database size={18} aria-hidden="true" /> Full site backup</h3>
        <p style={{ color: 'var(--slate)', marginBottom: '1.1rem' }}>
          Includes articles, sections, users, comments, newsletter subscribers and settings
          as provided by the server. Keep the file private — it contains account data.
        </p>
        <button type="button" className="btn btn-navy" disabled={busy} onClick={run}>
          <Download size={16} aria-hidden="true" /> {busy ? 'Preparing…' : 'Download backup JSON'}
        </button>
        {summary && (
          <div style={{ marginTop: '1.2rem' }}>
            <h4 style={{ fontFamily: 'var(--font-ui)', fontWeight: 800, marginBottom: '0.5rem' }}>
              Exported records
            </h4>
            <ul>
              {summary.map(([key, count]) => (
                <li key={key} style={{ paddingBlock: '0.3rem', borderBottom: '1px solid var(--border)' }}>
                  {titleCase(key)}: <strong>{fmtNum(count)}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}

/* ---------------- command palette, toasts, confirm ---------------- */
function CommandPalette({ onClose }) {
  const { navigate, openArticle, user, setAuthModal, toggleTheme, theme, boot, t } = useNF();
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const timer = useRef(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  const isStaff = user && STAFF_ROLES.includes(user.role);
  const actions = [
    { label: 'Go to front page', sub: 'Home', icon: Home, run: () => navigate('home') },
    { label: 'Latest headlines', sub: 'News', icon: Zap, run: () => navigate('latest') },
    { label: 'Live coverage', sub: 'News', icon: Radio, run: () => navigate('live') },
    { label: 'Trending stories', sub: 'News', icon: TrendingUp, run: () => navigate('trending') },
    { label: "Today's e-paper", sub: 'Read', icon: Newspaper, run: () => navigate('epaper') },
    { label: 'Browse archives', sub: 'Read', icon: Archive, run: () => navigate('archives') },
    { label: 'All authors', sub: 'Newsroom', icon: Users, run: () => navigate('authors') },
    ...(boot?.categories || []).slice(0, 8).map((c) => ({
      label: `${c.name} section`, sub: 'Section', icon: Layers,
      run: () => navigate('category', { slug: c.slug }),
    })),
    user
      ? { label: 'My dashboard', sub: 'Account', icon: Gauge, run: () => navigate('dashboard') }
      : { label: 'Sign in', sub: 'Account', icon: LogIn, run: () => setAuthModal('login') },
    ...(isStaff
      ? [{ label: 'Open newsroom', sub: 'Staff', icon: PenLine, run: () => navigate('newsroom') },
        { label: 'Write a new story', sub: 'Staff', icon: FilePlus2, run: () => navigate('newsroom', { tab: 'create' }) }]
      : []),
    {
      label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
      sub: 'Appearance', icon: theme === 'dark' ? Sun : Moon, run: () => toggleTheme(),
    },
  ];
  const filteredActions = q.trim()
    ? actions.filter((a) => a.label.toLowerCase().includes(q.trim().toLowerCase()))
    : actions;
  const items = [
    ...results.map((r) => ({
      label: r.headline, sub: titleCase(r.category || 'Story'), icon: FileText,
      run: () => openArticle(r.slug), group: 'Stories',
    })),
    ...filteredActions.map((a) => ({ ...a, group: 'Quick actions' })),
  ];
  const onChange = (v) => {
    setQ(v); setActive(0);
    clearTimeout(timer.current);
    if (v.trim().length < 2) { setResults([]); return; }
    timer.current = setTimeout(() => {
      get(`/search/suggest${qs({ q: v.trim() })}`)
        .then((d) => setResults(d.suggestions || []))
        .catch(() => setResults([]));
    }, 200);
  };
  const choose = (item) => { if (item) { item.run(); onClose(); } };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[active]) choose(items[active]);
      else if (q.trim()) { navigate('search', { q: q.trim() }); onClose(); }
    } else if (e.key === 'Escape') onClose();
  };
  let lastGroup = '';
  return (
    <div className="modal-backdrop palette-backdrop"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="palette-input-row">
          <Search size={19} aria-hidden="true" style={{ color: 'var(--accent-ink)' }} />
          <label className="sr-only" htmlFor="nf-palette-q">{t.searchNews}</label>
          <input id="nf-palette-q" ref={inputRef} type="search" value={q}
            onChange={(e) => onChange(e.target.value)} onKeyDown={onKey} />
          <kbd>ESC</kbd>
        </div>
        <div className="palette-list" role="listbox" aria-label="Commands and stories">
          {items.length === 0 && (
            <p className="suggest-empty">
              No matches. Press Enter to search NewsFlow for “{q.trim()}”.
            </p>
          )}
          {items.map((item, i) => {
            const showGroup = item.group !== lastGroup;
            lastGroup = item.group;
            return (
              <React.Fragment key={`${item.group}-${item.label}-${i}`}>
                {showGroup && <div className="palette-group">{item.group}</div>}
                <button type="button" role="option" aria-selected={i === active}
                  className={`palette-item${i === active ? ' active' : ''}`}
                  onMouseEnter={() => setActive(i)} onClick={() => choose(item)}>
                  <item.icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                  <span className="sub">{item.sub}</span>
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
function Toasts({ toasts, dismiss }) {
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type || ''}`} role="status">
          {toast.type === 'error'
            ? <CircleAlert size={18} aria-hidden="true" style={{ flex: 'none' }} />
            : toast.type === 'success'
              ? <CircleCheck size={18} aria-hidden="true" style={{ flex: 'none' }} />
              : <Info size={18} aria-hidden="true" style={{ flex: 'none' }} />}
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => dismiss(toast.id)}>
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
function ConfirmDialog({ state, resolve }) {
  if (!state) return null;
  return (
    <Modal title={state.title} sub={state.message} onClose={() => resolve(false)}>
      <div className="modal-actions" style={{ marginTop: 0 }}>
        <button type="button" className="btn btn-ghost" onClick={() => resolve(false)}>Cancel</button>
        <button type="button" className="btn btn-navy" onClick={() => resolve(true)}>
          {state.confirmLabel || 'Confirm'}
        </button>
      </div>
    </Modal>
  );
}

/* ---------------- view wrappers ---------------- */
function CategoryView({ slug }) {
  const { boot, lang } = useNF();
  const cat = (boot?.categories || []).find((c) => c.slug === slug);
  return (
    <ListingView
      title={cat ? (lang === 'ur' && cat.nameUr ? cat.nameUr : cat.name) : titleCase(slug)}
      sub={cat?.description || `The latest ${titleCase(slug)} reporting from NewsFlow correspondents.`}
      params={{ category: slug }}
      followKind="category"
      followId={slug}
      icon={Layers}
    />
  );
}
const TYPE_VIEWS = {
  opinion: ['Opinion', 'Argument, analysis and columns from NewsFlow writers and guest contributors.', Quote],
  investigative: ['Investigative', 'Long-form reporting that follows documents, data and money.', Search],
  video: ['Video', 'Reports, explainers and interviews from the NewsFlow studio.', Clapperboard],
  photo: ['Photos', 'The day in pictures, from our photographers and wire partners.', Camera],
  live: ['Live', 'Rolling coverage of developing stories.', Radio],
  feature: ['Features', 'People, places and ideas, explored in depth.', BookOpen],
  analysis: ['Analysis', 'What the news means, from senior correspondents.', BarChart3],
};
function TypeView({ type }) {
  const [title, sub, Icon] = TYPE_VIEWS[type] || [titleCase(type), '', FileText];
  return <ListingView title={title} sub={sub} params={{ type }} icon={Icon} />;
}

/* ---------------- app root ---------------- */
export default function App() {
  const [theme, setThemeState] = useState(() => {
    try {
      return localStorage.getItem('nf-theme')
        || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    } catch { return 'light'; }
  });
  const [lang, setLangState] = useState(() => {
    try { return localStorage.getItem('nf-lang') || 'en'; } catch { return 'en'; }
  });
  const [edition, setEditionState] = useState(() => {
    try { return localStorage.getItem('nf-edition') || 'pakistan'; } catch { return 'pakistan'; }
  });
  const [view, setView] = useState(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '';
    if (['latest', 'live', 'epaper'].includes(hash)) return { name: hash, params: {} };
    return { name: 'home', params: {} };
  });
  const [user, setUser] = useState(null);
  const [authModal, setAuthModal] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [compactTitle, setCompactTitle] = useState('');
  const confirmResolver = useRef(null);

  const bootState = useAsync(() => get(`/bootstrap${qs({ edition })}`), [edition]);
  const boot = bootState.data;

  const toast = useCallback((message, type) => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list.slice(-3), { id, message, type }]);
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 4600);
  }, []);
  const confirm = useCallback((opts) => new Promise((resolve) => {
    confirmResolver.current = resolve;
    setConfirmState(opts);
  }), []);
  const resolveConfirm = useCallback((value) => {
    setConfirmState(null);
    confirmResolver.current?.(value);
    confirmResolver.current = null;
  }, []);

  const setTheme = useCallback((next) => {
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('nf-theme', next); } catch { /* private mode */ }
  }, []);
  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);
  const setLang = useCallback((next) => {
    setLangState(next);
    document.documentElement.lang = next === 'ur' ? 'ur' : 'en';
    document.documentElement.dir = next === 'ur' ? 'rtl' : 'ltr';
    try { localStorage.setItem('nf-lang', next); } catch { /* private mode */ }
  }, []);
  const setEdition = useCallback((next) => {
    setEditionState(next);
    try { localStorage.setItem('nf-edition', next); } catch { /* private mode */ }
  }, []);

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    document.documentElement.lang = lang === 'ur' ? 'ur' : 'en';
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  const navigate = useCallback((name, params = {}) => {
    setView({ name, params });
    setDrawer(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);
  const openArticle = useCallback((slug) => {
    if (slug) navigate('article', { slug });
  }, [navigate]);

  useEffect(() => {
    let alive = true;
    get('/auth/me')
      .then((data) => {
        if (!alive || !data?.user) return;
        setUser(data.user);
        const prefs = data.user.preferences || {};
        if (prefs.theme && !localStorage.getItem('nf-theme')) setTheme(prefs.theme);
        if (prefs.language && !localStorage.getItem('nf-lang')) setLang(prefs.language);
        if (prefs.edition && !localStorage.getItem('nf-edition')) setEdition(prefs.edition);
      })
      .catch(() => { /* signed out */ });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((open) => !open);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const titles = {
      home: 'NewsFlow — The World. In Focus.',
      latest: 'Latest News — NewsFlow',
      live: 'Live Coverage — NewsFlow',
      trending: 'Trending — NewsFlow',
      epaper: 'E-Paper — NewsFlow',
      archives: 'Archives — NewsFlow',
      authors: 'Authors — NewsFlow',
      search: 'Search — NewsFlow',
      dashboard: 'My Dashboard — NewsFlow',
      newsroom: 'Newsroom — NewsFlow',
    };
    document.title = titles[view.name]
      || (view.name === 'category' ? `${titleCase(view.params.slug)} — NewsFlow`
        : view.name === 'type' ? `${titleCase(view.params.type)} — NewsFlow`
          : 'NewsFlow — The World. In Focus.');
  }, [view]);

  const signOut = useCallback(async () => {
    try { await post('/auth/logout'); } catch { /* session already gone */ }
    setUser(null);
    toast('Signed out. See you at the next edition.');
    navigate('home');
  }, [toast, navigate]);

  const catColor = useCallback((slug) => {
    const cat = (boot?.categories || []).find((c) => c.slug === slug);
    return cat?.color || '#E9B949';
  }, [boot]);

  const ctx = {
    t: STR[lang] || STR.en,
    lang, setLang, edition, setEdition, theme, setTheme, toggleTheme,
    view, navigate, openArticle, user, setUser, signOut,
    authModal, setAuthModal, drawer, setDrawer, palette, setPalette,
    toast, confirm, boot, bootLoading: bootState.loading, bootError: bootState.error,
    reloadBoot: bootState.reload, catColor, compactTitle, setCompactTitle,
  };

  let content;
  switch (view.name) {
    case 'home': content = <HomeView />; break;
    case 'category': content = <CategoryView slug={view.params.slug} />; break;
    case 'latest':
      content = (
        <ListingView title={ctx.t.latest} icon={Zap} params={{ sort: 'latest' }}
          sub="Every story as it is published, newest first." />
      );
      break;
    case 'trending':
      content = (
        <ListingView title={ctx.t.trending} icon={TrendingUp} params={{ sort: 'mostread' }}
          sub="The stories NewsFlow readers are opening most right now." />
      );
      break;
    case 'type': content = <TypeView type={view.params.type} />; break;
    case 'article': content = <ArticleView slug={view.params.slug} />; break;
    case 'search': content = <SearchView key={view.params.q || ''} initialQ={view.params.q || ''} />; break;
    case 'archives': content = <SearchView archives />; break;
    case 'live': content = <LiveView />; break;
    case 'authors': content = <AuthorsView />; break;
    case 'author': content = <AuthorView id={view.params.id} />; break;
    case 'epaper': content = <EpaperView />; break;
    case 'page': content = <StaticPage slug={view.params.slug} />; break;
    case 'dashboard': content = <ReaderDashboard initialTab={view.params.tab || 'overview'} />; break;
    case 'newsroom': content = <Newsroom initialTab={view.params.tab || 'overview'} />; break;
    default: content = <NotFoundView />;
  }

  return (
    <NF.Provider value={ctx}>
      <a className="skip-link" href="#main">Skip to main content</a>
      <Header />
      {drawer && <Drawer />}
      {content}
      <Footer />
      <BottomNav />
      {authModal && (
        <AuthModal mode={authModal} setMode={setAuthModal} onClose={() => setAuthModal(null)} />
      )}
      {palette && <CommandPalette onClose={() => setPalette(false)} />}
      <ConfirmDialog state={confirmState} resolve={resolveConfirm} />
      <Toasts toasts={toasts}
        dismiss={(id) => setToasts((list) => list.filter((x) => x.id !== id))} />
    </NF.Provider>
  );
}
