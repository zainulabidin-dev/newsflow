// Pure editorial logic: slugs, reading time, search relevance, workflow, AI assistance.
export const slugify = (s='') => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,90) || 'story';
export const readingMinutes = (blocks=[]) => {
  const words = blocks.map(b => [b.text||'', ...(b.items||[])].join(' ')).join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words/200));
};
export const excerpt = (s='', n=180) => s.length>n ? s.slice(0,n-1).trim()+'…' : s;

export const WORKFLOW = {
  draft:['submitted','archived','withdrawn'],
  submitted:['under_review','revision','approved','withdrawn'],
  under_review:['revision','approved','rejected','withdrawn'],
  revision:['submitted','withdrawn'],
  approved:['scheduled','published','archived'],
  scheduled:['published','approved','archived'],
  published:['archived','withdrawn'],
  rejected:['draft','archived'],
  archived:['draft'],
  withdrawn:['draft'],
};
// Who may perform a transition TO a state.
export const TRANSITION_ROLES = {
  submitted:['journalist','contributor','editor','eic','admin','super_admin'],
  under_review:['editor','eic','admin','super_admin'],
  revision:['editor','eic','admin','super_admin'],
  approved:['editor','eic','admin','super_admin'],
  rejected:['editor','eic','admin','super_admin'],
  scheduled:['editor','eic','admin','super_admin'],
  published:['editor','eic','admin','super_admin'],
  archived:['editor','eic','admin','super_admin'],
  withdrawn:['journalist','contributor','editor','eic','admin','super_admin'],
  draft:['journalist','contributor','editor','eic','admin','super_admin'],
};
export function canTransition(article, to, user){
  if(!article || !user) return {ok:false,error:'Sign in required'};
  const allowed = WORKFLOW[article.status]||[];
  if(!allowed.includes(to)) return {ok:false,error:`Cannot move from ${article.status} to ${to}`};
  const roles = TRANSITION_ROLES[to]||[];
  if(!roles.includes(user.role)) return {ok:false,error:'Your role cannot perform this editorial step'};
  if(['journalist','contributor'].includes(user.role) && article.authorId!==user.id && to!=='withdrawn')
    return {ok:false,error:'You can only act on your own submissions'};
  return {ok:true};
}

export function searchScore(article, q){
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if(!terms.length) return 0;
  const head = article.headline.toLowerCase(), sum=(article.summary||'').toLowerCase(),
    tags=(article.tags||[]).join(' ').toLowerCase(), cat=(article.categoryName||'').toLowerCase(),
    author=(article.authorName||'').toLowerCase(),
    body=(article.body||[]).map(b=>b.text||'').join(' ').toLowerCase();
  let score=0;
  for(const t of terms){
    if(head.includes(t)) score+=8;
    if(tags.includes(t)) score+=5;
    if(cat.includes(t)) score+=4;
    if(author.includes(t)) score+=4;
    if(sum.includes(t)) score+=3;
    if(body.includes(t)) score+=1;
  }
  return score;
}

const STOP = new Set('the a an and or of to in for on with as by at from is are was were be been it its this that these those how why what when where who will can could should would into over under after before about between through during their they them then than more most other some such only also'.split(' '));
export function keywords(text='', n=8){
  const freq={};
  for(const w of text.toLowerCase().replace(/[^a-z\s-]/g,' ').split(/\s+/)){
    if(w.length<4 || STOP.has(w)) continue;
    freq[w]=(freq[w]||0)+1;
  }
  return Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([w])=>w);
}

// Rule-based editorial assistant. Output is always a suggestion for a human editor;
// it never publishes and never invents sources.
export function aiAssist(action, {headline='', bodyText='', categories=[]}={}){
  const text = `${headline}. ${bodyText}`.trim();
  const sentences = bodyText.split(/(?<=[.!?])\s+/).filter(s=>s.length>40);
  switch(action){
    case 'summary': {
      const picked = sentences.slice(0,3).join(' ');
      return {summary: excerpt(picked || headline, 320), note:'Draft summary from the article text. Edit before use.'};
    }
    case 'headlines': {
      const kw = keywords(text,4);
      const core = headline.replace(/[.:]+$/,'');
      return {headlines:[core, `${core}: what readers need to know`, kw.length?`Inside the ${kw[0]} story: ${core.charAt(0).toLowerCase()+core.slice(1)}`:core].filter((v,i,a)=>a.indexOf(v)===i), note:'Headline options for editor review.'};
    }
    case 'tags': return {tags: keywords(text,8), note:'Suggested tags from article vocabulary.'};
    case 'category': {
      let best=null;
      for(const c of categories){
        const hay = `${c.name} ${(c.keywords||[]).join(' ')}`.toLowerCase();
        const score = keywords(text,20).filter(k=>hay.includes(k)).length;
        if(!best || score>best.score) best={slug:c.slug,name:c.name,score};
      }
      return {category:best, note:'Category suggestion based on keyword overlap.'};
    }
    case 'seo': return {
      seoTitle: excerpt(headline,60),
      metaDescription: excerpt(sentences[0]||headline,155),
      slug: slugify(headline),
      note:'SEO draft. Confirm accuracy before saving.'};
    case 'duplicates': return {note:'Duplicate check runs against published headlines in the newsroom endpoint.'};
    default: return {note:'Unknown assistant action.'};
  }
}
export function duplicateCandidates(article, all){
  const kw = new Set(keywords(`${article.headline} ${article.summary||''}`,12));
  return all.filter(a=>a.id!==article.id).map(a=>{
    const other = keywords(`${a.headline} ${a.summary||''}`,12);
    const overlap = other.filter(k=>kw.has(k)).length;
    return {id:a.id,headline:a.headline,slug:a.slug,overlap};
  }).filter(x=>x.overlap>=4).sort((a,b)=>b.overlap-a.overlap).slice(0,5);
}
export const BLOCKED_WORDS = ['spamlink','free-money-now','casino-bonus'];
export const containsBlocked = (s='') => BLOCKED_WORDS.some(w=>s.toLowerCase().includes(w));
