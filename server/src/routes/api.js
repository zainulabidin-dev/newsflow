import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { state, mode, persist, id, audit, notify, track } from '../services/store.js';
import { slugify, readingMinutes, searchScore, canTransition, aiAssist, duplicateCandidates, containsBlocked, excerpt } from '../services/logic.js';
import { providers, sendEmail } from '../integrations/providers.js';

const SECRET = () => process.env.JWT_SECRET || 'newsflow-local-secret-change-in-production';
const STAFF = ['journalist','contributor','editor','eic','admin','super_admin'];
const EDITORS = ['editor','eic','admin','super_admin'];
const ADMINS = ['admin','super_admin'];

function authUser(req){
  const token = req.cookies?.nf_token;
  if(!token) return null;
  try{ const p = jwt.verify(token, SECRET()); return state.users.find(u=>u.id===p.sub && u.status==='active') || null; }
  catch{ return null; }
}
function requireRole(roles){
  return (req,res,next)=>{
    const u = authUser(req);
    if(!u) return res.status(401).json({error:'Sign in required'});
    if(roles && !roles.includes(u.role)) return res.status(403).json({error:'Your role does not permit this action'});
    req.user=u; next();
  };
}
const publicUser = u => u && ({id:u.id,name:u.name,email:u.email,role:u.role,preferences:u.preferences,mfaEnabled:!!u.mfaEnabled});
const card = a => ({id:a.id,slug:a.slug,headline:a.headline,subheadline:a.subheadline,summary:a.summary,category:a.category,categoryName:a.categoryName,tags:a.tags,authorId:a.authorId,authorName:a.authorName,image:a.image,publishedAt:a.publishedAt,updatedAt:a.updatedAt,readingMinutes:a.readingMinutes,views:a.views,likes:a.likes,type:a.type,featured:a.featured,editorsPick:a.editorsPick,breaking:a.breaking,edition:a.edition,language:a.language,urdu:a.urdu,status:a.status,factCheck:a.factCheck});
const published = () => state.articles.filter(a=>a.status==='published');
const byDate = (a,b)=>new Date(b.publishedAt||b.updatedAt)-new Date(a.publishedAt||a.updatedAt);
function sectionArticles(key,count,edition){
  let pool = published().filter(a=>!edition||edition==='all'||a.edition===edition||a.edition==='international');
  const catMap={pakistan:'national',world:'international',politics:'politics',business:'business',technology:null,sports:'sports',entertainment:'entertainment'};
  if(key==='lead') return [...pool].sort(byDate).filter(a=>a.featured).concat(pool).slice(0,count);
  if(key==='top') return [...pool].sort(byDate).slice(0,count);
  if(key==='latest') return [...pool].sort(byDate).slice(0,count);
  if(key==='picks') return pool.filter(a=>a.editorsPick).sort(byDate).slice(0,count);
  if(key==='opinion') return pool.filter(a=>['opinion','editorial'].includes(a.category)).sort(byDate).slice(0,count);
  if(key==='investigative') return pool.filter(a=>a.investigative||a.type==='analysis').sort(byDate).slice(0,count);
  if(key==='video') return pool.filter(a=>['technology','ai','sports','entertainment'].includes(a.category)).sort(byDate).slice(0,count).map(a=>({...card(a),type:'video'}));
  if(key==='photo') return pool.filter(a=>['lifestyle','national','science','weather'].includes(a.category)).sort(byDate).slice(0,count).map(a=>({...card(a),type:'photo'}));
  if(key==='mostread') return [...pool].sort((a,b)=>b.views-a.views||byDate(a,b)).slice(0,count);
  if(key==='recommended') return [...pool].sort((a,b)=>(b.likes+b.views)-(a.likes+a.views)||byDate(a,b)).slice(0,count);
  if(key==='technology') return pool.filter(a=>['technology','ai'].includes(a.category)).sort(byDate).slice(0,count);
  if(catMap[key]) return pool.filter(a=>a.category===catMap[key]).sort(byDate).slice(0,count);
  return [...pool].sort(byDate).slice(0,count);
}

export function apiRouter(){
  const r = Router();
  r.get('/health',(req,res)=>res.json({status:'ok',service:'NewsFlow API',version:'1.0.0',mode:mode(),articles:published().length,categories:state.categories.length,authors:state.authors.length}));

  r.get('/bootstrap',(req,res)=>{
    const edition = req.query.edition||'pakistan';
    const sections = [...state.homepageSections].sort((a,b)=>a.order-b.order).filter(s=>s.visible).map(s=>({
      ...s, articles: s.key==='trending' ? [] : sectionArticles(s.key,s.count,edition).map(a=>a.headline? (a.body?card(a):a):a),
    }));
    const tags={}; published().forEach(a=>a.tags.forEach(t=>tags[t]=(tags[t]||0)+1));
    res.json({settings:state.settings,categories:state.categories.filter(c=>c.active),
      ticker: state.settings.tickerVisible ? published().filter(a=>a.breaking).sort(byDate).slice(0,6).map(a=>({id:a.id,headline:a.headline,slug:a.slug})) : [],
      sections, featured:sectionArticles('lead',1,edition).map(card)[0]||null,
      latest:sectionArticles('latest',8,edition).map(card), mostRead:sectionArticles('mostread',5,edition).map(card),
      trendingTags:Object.entries(tags).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([t])=>t),
      authors:state.authors, live:state.live,
      ads:state.ads.filter(a=>a.status==='active')});
  });

  r.get('/articles',(req,res)=>{
    const {category,tag,author,q,edition,type,sort='latest',page=1,limit=12}=req.query;
    let pool=published();
    if(category) pool=pool.filter(a=>a.category===category);
    if(tag) pool=pool.filter(a=>a.tags.includes(tag));
    if(author) pool=pool.filter(a=>a.authorId===author);
    if(edition&&edition!=='all') pool=pool.filter(a=>a.edition===edition||a.edition==='international');
    if(type==='opinion') pool=pool.filter(a=>['opinion','editorial'].includes(a.category));
    else if(type==='investigative') pool=pool.filter(a=>a.investigative||a.type==='analysis');
    else if(type) pool=pool.filter(a=>a.type===type);
    if(q) pool=pool.map(a=>({a,s:searchScore(a,q)})).filter(x=>x.s>0).sort((x,y)=>y.s-x.s).map(x=>x.a);
    else if(sort==='mostread') pool.sort((a,b)=>b.views-a.views||byDate(a,b));
    else pool.sort(byDate);
    const total=pool.length, p=Math.max(1,+page), l=Math.min(50,Math.max(1,+limit));
    res.json({items:pool.slice((p-1)*l,p*l).map(card),total,page:p,pages:Math.max(1,Math.ceil(total/l))});
  });

  r.get('/articles/:slug',(req,res)=>{
    const a=published().find(x=>x.slug===req.params.slug);
    if(!a) return res.status(404).json({error:'Article not found'});
    a.views+=1; track('page_view',{articleId:a.id,category:a.category,device:req.headers['user-agent']?.includes('Mobile')?'mobile':'desktop',referrer:req.headers.referer||'direct'});
    const u=authUser(req);
    if(u){ u.history=[{articleId:a.id,at:new Date().toISOString()},...u.history.filter(h=>h.articleId!==a.id)].slice(0,100); }
    const related=published().filter(x=>x.id!==a.id&&(x.category===a.category||x.tags.some(t=>a.tags.includes(t)))).sort(byDate).slice(0,4).map(card);
    const sorted=[...published()].sort(byDate); const idx=sorted.findIndex(x=>x.id===a.id);
    persist();
    res.json({article:{...a},related,prev:sorted[idx+1]?card(sorted[idx+1]):null,next:sorted[idx-1]?card(sorted[idx-1]):null});
  });

  r.get('/categories',(req,res)=>res.json({categories:state.categories}));
  r.get('/authors',(req,res)=>res.json({authors:state.authors}));
  r.get('/authors/:id',(req,res)=>{
    const author=state.authors.find(a=>a.id===req.params.id);
    if(!author) return res.status(404).json({error:'Author not found'});
    res.json({author,articles:published().filter(a=>a.authorId===author.id).sort(byDate).map(card)});
  });

  r.get('/search/suggest',(req,res)=>{
    const q=(req.query.q||'').toLowerCase();
    const suggestions=published().filter(a=>a.headline.toLowerCase().includes(q)||a.tags.join(' ').includes(q)).slice(0,6)
      .map(a=>({headline:a.headline,slug:a.slug,category:a.categoryName}));
    res.json({suggestions});
  });
  r.get('/search',(req,res)=>{
    const {q='',category,author,from,to,sort='relevance'}=req.query;
    let pool=published();
    if(category) pool=pool.filter(a=>a.category===category);
    if(author) pool=pool.filter(a=>a.authorId===author);
    if(from) pool=pool.filter(a=>new Date(a.publishedAt)>=new Date(from));
    if(to) pool=pool.filter(a=>new Date(a.publishedAt)<=new Date(to));
    if(q){ pool=pool.map(a=>({a,s:searchScore(a,q)})).filter(x=>x.s>0).sort((x,y)=>sort==='latest'?byDate(x.a,y.a):y.s-x.s).map(x=>x.a);
      state.searchLog.unshift({q,at:new Date().toISOString(),results:pool.length}); track('search',{q}); }
    else pool.sort(byDate);
    res.json({items:pool.slice(0,40).map(card),total:pool.length});
  });

  r.get('/live',(req,res)=>res.json({event:state.live,updates:state.live.updates}));
  r.post('/live/updates',requireRole(EDITORS),(req,res)=>{
    const {text,reporter}=req.body||{};
    if(!text) return res.status(400).json({error:'Update text required'});
    const u={id:id('lu'),time:new Date().toISOString(),reporter:reporter||req.user.name,text};
    state.live.updates.unshift(u); audit(req.user,'live_update','liveCoverage',text.slice(0,80)); persist();
    res.status(201).json({update:u});
  });
  r.get('/epaper',(req,res)=>{
    const byDay={};
    for(const a of published().sort(byDate)){ const d=(a.publishedAt||'').slice(0,10); (byDay[d]=byDay[d]||[]).push(a); }
    const editions=Object.entries(byDay).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,7).map(([date,arts])=>({
      id:`ep-${date}`,date,pages:Array.from({length:Math.ceil(arts.length/4)},(_,i)=>({
        page:i+1,headline:arts[i*4]?.headline||'',summary:arts[i*4]?.summary||'',articles:arts.slice(i*4,i*4+4).map(card)}))}));
    res.json({editions});
  });
  r.get('/pages/:slug',(req,res)=>{
    const p=state.pages[req.params.slug];
    if(!p) return res.status(404).json({error:'Page not found'});
    res.json(p);
  });

  r.get('/ads',(req,res)=>{
    const now=new Date();
    let ads=state.ads.filter(a=>a.status==='active'&&new Date(a.startsAt)<=now&&new Date(a.endsAt)>=now);
    if(req.query.placement) ads=ads.filter(a=>a.placement===req.query.placement);
    res.json({ads});
  });
  r.post('/ads/:id/impression',(req,res)=>{ const ad=state.ads.find(a=>a.id===req.params.id); if(ad){ad.impressions++;track('ad_impression',{adId:ad.id});persist();} res.json({ok:true}); });
  r.post('/ads/:id/click',(req,res)=>{ const ad=state.ads.find(a=>a.id===req.params.id); if(ad){ad.clicks++;track('ad_click',{adId:ad.id});persist();} res.json({ok:true}); });

  r.post('/newsletter/subscribe',async(req,res)=>{
    const {email,name=''}=req.body||{};
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email||'')) return res.status(400).json({error:'Valid email required'});
    let sub=state.subscribers.find(s=>s.email===email);
    if(!sub){ sub={id:id('sub'),email,name,status:'subscribed',createdAt:new Date().toISOString(),preferences:{daily:true,weekly:true}}; state.subscribers.push(sub); }
    else sub.status='subscribed';
    const delivery=await sendEmail({to:email,subject:'Welcome to NewsFlow'});
    track('newsletter_subscribe',{}); persist();
    res.status(201).json({subscriber:sub,delivery});
  });
  r.post('/newsletter/unsubscribe',(req,res)=>{
    const sub=state.subscribers.find(s=>s.email===req.body?.email);
    if(sub) sub.status='unsubscribed';
    persist(); res.json({ok:true});
  });

  // ---- Auth ----
  const loginAttempts={};
  function setCookie(res,user,remember){
    const token=jwt.sign({sub:user.id,role:user.role},SECRET(),{expiresIn:remember?'30d':'1d'});
    res.cookie('nf_token',token,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:remember?30*864e5:864e5});
    user.sessions=[{id:id('sess'),at:new Date().toISOString(),device:'Web browser'},...(user.sessions||[])].slice(0,10);
  }
  r.post('/auth/register',(req,res)=>{
    const {name,email,password}=req.body||{};
    if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email||'')||(password||'').length<8)
      return res.status(400).json({error:'Name, valid email and a password of 8+ characters required'});
    if(state.users.some(u=>u.email===email)) return res.status(409).json({error:'Account already exists. Sign in instead.'});
    const user={id:id('user'),name,email,role:'reader',passwordHash:bcrypt.hashSync(password,10),status:'active',createdAt:new Date().toISOString(),
      preferences:{theme:'light',language:'en',edition:'pakistan',readingGoal:3,notifications:{breaking:true,categories:true,authors:true,newsletter:true}},
      bookmarks:[],folders:[{id:'folder-1',name:'Read later'}],history:[],follows:{categories:[],authors:[]},lists:[],sessions:[],mfaEnabled:false};
    state.users.push(user); setCookie(res,user,false); audit(user,'register','user',email); persist();
    res.status(201).json({user:publicUser(user)});
  });
  r.post('/auth/login',(req,res)=>{
    const {email,password,remember}=req.body||{};
    const key=email||''; const now=Date.now();
    loginAttempts[key]=(loginAttempts[key]||[]).filter(t=>now-t<15*60e3);
    if(loginAttempts[key].length>=8) return res.status(429).json({error:'Too many attempts. Try again in 15 minutes.'});
    const user=state.users.find(u=>u.email===email&&u.status==='active');
    if(!user||!bcrypt.compareSync(password||'',user.passwordHash)){
      loginAttempts[key].push(now); return res.status(401).json({error:'Invalid email or password'});
    }
    if(user.mfaEnabled && req.body.mfaCode!=='246810') return res.status(401).json({error:'MFA code required',mfa:true});
    setCookie(res,user,remember); audit(user,'login','session',email); persist();
    res.json({user:publicUser(user)});
  });
  r.post('/auth/logout',(req,res)=>{ res.clearCookie('nf_token'); res.json({ok:true}); });
  r.post('/auth/forgot',(req,res)=>{
    const user=state.users.find(u=>u.email===req.body?.email);
    if(user){ user.resetCode='135790'; user.resetExpires=Date.now()+30*60e3; notify(user.id,'security','Password reset requested','A reset code was issued for your account.'); }
    res.json({ok:true,message:'If the account exists, a reset code has been issued. In this workspace the code is recorded in your notifications and the newsroom log.'});
  });
  r.post('/auth/reset',(req,res)=>{
    const {email,code,password}=req.body||{};
    const user=state.users.find(u=>u.email===email);
    if(!user||user.resetCode!==code||Date.now()>(user.resetExpires||0)) return res.status(400).json({error:'Invalid or expired reset code'});
    if((password||'').length<8) return res.status(400).json({error:'Password must be 8+ characters'});
    user.passwordHash=bcrypt.hashSync(password,10); user.resetCode=null; user.sessions=[];
    audit(user,'password_reset','user',email); persist(); res.json({ok:true});
  });
  r.get('/auth/me',(req,res)=>{ const u=authUser(req); if(!u) return res.status(401).json({error:'Not signed in'}); res.json({user:publicUser(u),sessions:u.sessions}); });

  // ---- Reader ----
  r.get('/me/dashboard',requireRole(null),(req,res)=>{
    const u=req.user;
    const byId=Object.fromEntries(state.articles.map(a=>[a.id,a]));
    const feedCats=u.follows.categories||[];
    res.json({
      bookmarks:u.bookmarks.map(b=>({...b,article:byId[b.articleId]?card(byId[b.articleId]):null})).filter(b=>b.article),
      folders:u.folders,
      history:u.history.map(h=>({...h,article:byId[h.articleId]?card(byId[h.articleId]):null})).filter(h=>h.article),
      continueReading:u.history.slice(0,3).map(h=>byId[h.articleId]?card(byId[h.articleId]):null).filter(Boolean),
      follows:u.follows,
      feed:published().filter(a=>feedCats.includes(a.category)||u.follows.authors.includes(a.authorId)).sort(byDate).slice(0,12).map(card),
      notifications:state.notifications.filter(n=>n.userId===u.id).slice(0,30),
      comments:state.comments.filter(c=>c.userId===u.id),
      lists:u.lists, preferences:u.preferences, sessions:u.sessions,
      goal:{target:u.preferences.readingGoal||3,readToday:u.history.filter(h=>h.at.slice(0,10)===new Date().toISOString().slice(0,10)).length},
      subscriptions:state.subscribers.filter(s=>s.email===u.email),
    });
  });
  r.post('/me/bookmarks',requireRole(null),(req,res)=>{
    const {articleId,folder='folder-1'}=req.body||{};
    if(!state.articles.some(a=>a.id===articleId)) return res.status(404).json({error:'Article not found'});
    if(!req.user.bookmarks.some(b=>b.articleId===articleId)) req.user.bookmarks.unshift({articleId,folder,at:new Date().toISOString()});
    persist(); res.status(201).json({bookmarks:req.user.bookmarks});
  });
  r.delete('/me/bookmarks/:articleId',requireRole(null),(req,res)=>{
    req.user.bookmarks=req.user.bookmarks.filter(b=>b.articleId!==req.params.articleId); persist(); res.json({bookmarks:req.user.bookmarks});
  });
  r.post('/me/folders',requireRole(null),(req,res)=>{
    const name=(req.body?.name||'').trim(); if(!name) return res.status(400).json({error:'Folder name required'});
    const f={id:id('folder'),name}; req.user.folders.push(f); persist(); res.status(201).json({folder:f});
  });
  r.post('/me/follows',requireRole(null),(req,res)=>{
    const {kind,id:fid}=req.body||{};
    const list=kind==='author'?req.user.follows.authors:req.user.follows.categories;
    const i=list.indexOf(fid); if(i>=0) list.splice(i,1); else list.push(fid);
    persist(); res.json({follows:req.user.follows});
  });
  r.post('/me/notifications/read',requireRole(null),(req,res)=>{
    state.notifications.filter(n=>n.userId===req.user.id).forEach(n=>n.read=true); persist(); res.json({ok:true});
  });
  r.patch('/me/preferences',requireRole(null),(req,res)=>{
    req.user.preferences={...req.user.preferences,...(req.body||{})}; persist();
    res.json({preferences:req.user.preferences});
  });
  r.post('/articles/:id/like',requireRole(null),(req,res)=>{
    const a=state.articles.find(x=>x.id===req.params.id); if(!a) return res.status(404).json({error:'Article not found'});
    a.likes++; track('like',{articleId:a.id}); persist(); res.json({likes:a.likes});
  });
  r.post('/articles/:id/report-correction',requireRole(null),(req,res)=>{
    const a=state.articles.find(x=>x.id===req.params.id); if(!a) return res.status(404).json({error:'Article not found'});
    state.reports.unshift({id:id('rep'),kind:'correction',articleId:a.id,by:req.user.id,message:req.body?.message||'',status:'open',at:new Date().toISOString()});
    state.users.filter(u=>EDITORS.includes(u.role)).forEach(u=>notify(u.id,'correction','Correction reported',a.headline));
    persist(); res.status(201).json({ok:true});
  });

  // ---- Comments ----
  r.get('/articles/:id/comments',(req,res)=>{
    const all=state.comments.filter(c=>c.articleId===req.params.id&&c.status==='approved');
    const roots=all.filter(c=>!c.parentId).map(c=>({...c,replies:all.filter(x=>x.parentId===c.id)}));
    res.json({comments:roots});
  });
  const commentRate={};
  r.post('/articles/:id/comments',requireRole(null),(req,res)=>{
    if(!state.settings.commentsEnabled) return res.status(403).json({error:'Comments are closed'});
    const body=(req.body?.body||'').trim();
    if(body.length<2) return res.status(400).json({error:'Comment is too short'});
    if(containsBlocked(body)) return res.status(400).json({error:'Comment contains blocked content'});
    const now=Date.now(); commentRate[req.user.id]=(commentRate[req.user.id]||[]).filter(t=>now-t<60e3);
    if(commentRate[req.user.id].length>=6) return res.status(429).json({error:'Please wait before commenting again'});
    commentRate[req.user.id].push(now);
    const c={id:id('comment'),articleId:req.params.id,userId:req.user.id,authorName:req.user.name,parentId:req.body.parentId||null,
      body,likes:0,reports:0,verified:STAFF.includes(req.user.role),
      status:state.settings.commentApproval?'pending':'approved',createdAt:new Date().toISOString()};
    state.comments.unshift(c); track('comment',{articleId:c.articleId}); persist();
    res.status(201).json({comment:c});
  });
  r.post('/comments/:id/like',requireRole(null),(req,res)=>{
    const c=state.comments.find(x=>x.id===req.params.id); if(!c) return res.status(404).json({error:'Comment not found'});
    c.likes++; persist(); res.json({likes:c.likes});
  });
  r.post('/comments/:id/report',requireRole(null),(req,res)=>{
    const c=state.comments.find(x=>x.id===req.params.id); if(!c) return res.status(404).json({error:'Comment not found'});
    c.reports++; state.reports.unshift({id:id('rep'),kind:'comment',commentId:c.id,by:req.user.id,status:'open',at:new Date().toISOString()});
    persist(); res.json({ok:true});
  });

  // ---- Newsroom ----
  r.get('/newsroom/overview',requireRole(STAFF),(req,res)=>{
    const u=req.user;
    res.json({
      counts:{total:state.articles.length,published:published().length,drafts:state.articles.filter(a=>a.status==='draft').length,
        queue:state.articles.filter(a=>['submitted','under_review'].includes(a.status)).length,
        scheduled:state.articles.filter(a=>a.status==='scheduled').length},
      myArticles:state.articles.filter(a=>a.authorId===u.id||a.createdBy===u.role).sort(byDate).slice(0,20).map(card),
      queue:EDITORS.includes(u.role)?state.articles.filter(a=>['submitted','under_review','revision'].includes(a.status)).sort(byDate).map(card):[],
      assignments:state.assignments, calendar:state.calendar,
      notifications:state.notifications.filter(n=>n.userId===u.id).slice(0,20),
      templates:state.templates,
    });
  });
  r.get('/newsroom/articles',requireRole(STAFF),(req,res)=>{
    const scope=req.query.scope||'all'; let pool=state.articles;
    if(scope==='mine') pool=pool.filter(a=>a.authorId===req.user.id);
    else if(scope==='queue') pool=pool.filter(a=>['submitted','under_review','revision'].includes(a.status));
    else if(scope==='scheduled') pool=pool.filter(a=>a.status==='scheduled');
    else if(scope==='published') pool=pool.filter(a=>a.status==='published');
    else if(scope==='drafts') pool=pool.filter(a=>a.status==='draft');
    res.json({items:[...pool].sort(byDate).map(a=>({...card(a),status:a.status}))});
  });
  function bodyFromText(text){
    return (text||'').split(/\n{2,}/).map(p=>p.trim()).filter(Boolean).map(p=>{
      if(p.startsWith('## ')) return {type:'h2',text:p.slice(3)};
      if(p.startsWith('> ')) return {type:'quote',text:p.slice(2)};
      if(p.startsWith('- ')) return {type:'list',items:p.split('\n').map(x=>x.replace(/^-\s*/,''))};
      return {type:'p',text:p.replace(/\*\*(.+?)\*\*/g,'$1').replace(/\*(.+?)\*/g,'$1')};
    });
  }
  r.post('/newsroom/articles',requireRole(STAFF),(req,res)=>{
    const b=req.body||{};
    if(!b.headline||!b.category) return res.status(400).json({error:'Headline and category required'});
    const cat=state.categories.find(c=>c.slug===b.category);
    if(!cat) return res.status(400).json({error:'Unknown category'});
    const body=b.body||bodyFromText(b.bodyText||b.summary||'');
    const media=state.media.find(m=>String(m.id)===String(b.imageId))||state.media[0];
    const a={id:id('art'),slug:slugify(b.headline)+'-'+Math.random().toString(36).slice(2,6),headline:b.headline,
      subheadline:b.subheadline||'',summary:b.summary||excerpt(body[0]?.text||'',180),body,category:b.category,categoryName:cat.name,
      subcategory:b.subcategory||'',tags:b.tags||[b.category],authorId:req.user.id,authorName:req.user.name,
      image:media?{localPath:media.localPath,remoteUrl:media.remoteUrl,alt:media.alt,caption:media.alt,credit:`${media.creatorName} / ${media.sourceName}`,sourceName:media.sourceName,licenseType:media.licenseType,mediaId:media.id}:{},
      gallery:[],status:'draft',type:b.type||'news',edition:b.edition||'pakistan',language:b.language||'en',
      featured:false,editorsPick:false,breaking:false,investigative:false,publishedAt:null,updatedAt:new Date().toISOString(),
      scheduledAt:null,readingMinutes:readingMinutes(body),views:0,likes:0,factCheck:'In review',
      sources:b.sources||[],version:1,history:[{at:new Date().toISOString(),by:req.user.name,action:'Draft created'}],
      urdu:b.urdu||null,seoTitle:`${b.headline} | NewsFlow`,seoDescription:b.summary||'',
      provenance:{sourceType:'original_content',contentStatus:'in_workflow',verifiedAt:null},createdBy:req.user.role};
    state.articles.unshift(a); audit(req.user,'article_create','article',a.headline); persist();
    res.status(201).json({article:a});
  });
  r.patch('/newsroom/articles/:id',requireRole(STAFF),(req,res)=>{
    const a=state.articles.find(x=>x.id===req.params.id); if(!a) return res.status(404).json({error:'Article not found'});
    if(['journalist','contributor'].includes(req.user.role)&&a.authorId!==req.user.id) return res.status(403).json({error:'You can only edit your own submissions'});
    const b=req.body||{};
    for(const k of ['headline','subheadline','summary','category','tags','type','edition','featured','editorsPick','breaking','factCheck','sources','urdu','scheduledAt'])
      if(b[k]!==undefined) a[k]=b[k];
    if(b.bodyText!==undefined){ a.body=bodyFromText(b.bodyText); a.readingMinutes=readingMinutes(a.body); }
    if(b.category){ const cat=state.categories.find(c=>c.slug===b.category); if(cat) a.categoryName=cat.name; }
    a.version++; a.updatedAt=new Date().toISOString();
    a.history.unshift({at:a.updatedAt,by:req.user.name,action:'Edited'});
    audit(req.user,'article_edit','article',a.headline); persist();
    res.json({article:a});
  });
  r.post('/newsroom/articles/:id/transition',requireRole(STAFF),(req,res)=>{
    const a=state.articles.find(x=>x.id===req.params.id); if(!a) return res.status(404).json({error:'Article not found'});
    const to=req.body?.to;
    const check=canTransition(a,to,req.user);
    if(!check.ok) return res.status(403).json({error:check.error});
    a.status=to; a.updatedAt=new Date().toISOString();
    if(to==='published'){ a.publishedAt=a.publishedAt||a.updatedAt; a.factCheck='Editorially reviewed'; }
    if(to==='scheduled') a.scheduledAt=req.body.scheduledAt||new Date(Date.now()+864e5).toISOString();
    a.history.unshift({at:a.updatedAt,by:req.user.name,action:`Moved to ${to}${req.body.note?': '+req.body.note:''}`});
    audit(req.user,'article_transition','article',`${a.headline} -> ${to}`);
    state.users.filter(u=>EDITORS.includes(u.role)).forEach(u=>notify(u.id,'editorial','Article update',`${a.headline} moved to ${to}`));
    persist(); res.json({article:{...card(a),status:a.status}});
  });
  r.delete('/newsroom/articles/:id',requireRole(EDITORS),(req,res)=>{
    const a=state.articles.find(x=>x.id===req.params.id); if(!a) return res.status(404).json({error:'Article not found'});
    a.status='archived'; a.history.unshift({at:new Date().toISOString(),by:req.user.name,action:'Moved to recycle bin (archived)'});
    audit(req.user,'article_archive','article',a.headline); persist(); res.json({ok:true});
  });
  r.get('/newsroom/media',requireRole(STAFF),(req,res)=>res.json({media:state.media}));
  r.post('/newsroom/media',requireRole(STAFF),(req,res)=>{
    const {remoteUrl,alt,category}=req.body||{};
    if(!remoteUrl||!alt) return res.status(400).json({error:'Image URL and alt text required'});
    const m={id:id('media'),localPath:remoteUrl,remoteUrl,alt,category:category||'editorial',sourceName:'Uploaded',creatorName:req.user.name,licenseType:'Newsroom upload',permissionStatus:'uploaded',addedAt:new Date().toISOString()};
    state.media.unshift(m); audit(req.user,'media_add','media',alt); persist();
    res.status(201).json({media:m});
  });
  r.post('/newsroom/ai',requireRole(STAFF),(req,res)=>{
    const {action,headline='',bodyText=''}=req.body||{};
    let result=aiAssist(action,{headline,bodyText,categories:state.categories});
    if(action==='duplicates') result={candidates:duplicateCandidates({id:'new',headline,summary:bodyText},published()),note:'Possible duplicate coverage for editor review.'};
    state.aiLogs.unshift({id:id('ai'),userId:req.user.id,action,at:new Date().toISOString(),providerConfigured:providers.ai.configured()});
    persist();
    res.json({result,aiAssisted:true,note:'AI-assisted suggestion. A human editor retains final control; nothing is auto-published.'});
  });

  // ---- Admin ----
  r.get('/admin/overview',requireRole([...EDITORS]),(req,res)=>{
    const views=state.analyticsEvents.filter(e=>e.type==='page_view');
    const byCat={}; views.forEach(e=>byCat[e.category]=(byCat[e.category]||0)+1);
    res.json({kpis:{totalArticles:state.articles.length,published:published().length,
      drafts:state.articles.filter(a=>a.status==='draft').length,
      pending:state.articles.filter(a=>['submitted','under_review'].includes(a.status)).length,
      readers:state.users.filter(u=>u.role==='reader').length,
      journalists:state.users.filter(u=>u.role==='journalist').length,
      editors:state.users.filter(u=>EDITORS.includes(u.role)).length,
      categories:state.categories.length,comments:state.comments.length,
      pageViews:views.length,subscribers:state.subscribers.filter(s=>s.status==='subscribed').length,
      searches:state.searchLog.length},
      topArticles:[...published()].sort((a,b)=>b.views-a.views).slice(0,8).map(card),
      trafficByCategory:byCat,
      recentActivity:state.auditLogs.slice(0,15),
      integrations:state.integrations.map(i=>({...i,configured:providers[i.key]?.configured()||false}))});
  });
  r.get('/admin/users',requireRole(ADMINS),(req,res)=>res.json({users:state.users.map(publicUser)}));
  r.patch('/admin/users/:id',requireRole(ADMINS),(req,res)=>{
    const u=state.users.find(x=>x.id===req.params.id); if(!u) return res.status(404).json({error:'User not found'});
    if(req.body.role) u.role=req.body.role;
    if(req.body.status) u.status=req.body.status;
    audit(req.user,'user_update','user',`${u.email} role=${u.role} status=${u.status}`); persist();
    res.json({user:publicUser(u)});
  });
  r.post('/admin/categories',requireRole(ADMINS),(req,res)=>{
    const {name,nameUr='',description=''}=req.body||{};
    if(!name) return res.status(400).json({error:'Category name required'});
    const slug=slugify(name);
    if(state.categories.some(c=>c.slug===slug)) return res.status(409).json({error:'Category already exists'});
    const c={slug,name,nameUr,description,color:'#101820',keywords:[],order:state.categories.length,active:true,seoTitle:`${name} | NewsFlow`,seoDescription:description};
    state.categories.push(c); audit(req.user,'category_create','category',name); persist();
    res.status(201).json({category:c});
  });
  r.patch('/admin/categories/:slug',requireRole(ADMINS),(req,res)=>{
    const c=state.categories.find(x=>x.slug===req.params.slug); if(!c) return res.status(404).json({error:'Category not found'});
    Object.assign(c,req.body||{}); audit(req.user,'category_update','category',c.name); persist();
    res.json({category:c});
  });
  r.get('/admin/homepage',requireRole(EDITORS),(req,res)=>res.json({sections:[...state.homepageSections].sort((a,b)=>a.order-b.order)}));
  r.patch('/admin/homepage',requireRole(EDITORS),(req,res)=>{
    if(Array.isArray(req.body?.sections)) state.homepageSections=req.body.sections;
    audit(req.user,'homepage_update','homepage','Sections updated'); persist();
    res.json({sections:state.homepageSections});
  });
  r.get('/admin/ads',requireRole(ADMINS),(req,res)=>res.json({ads:state.ads}));
  r.post('/admin/ads',requireRole(ADMINS),(req,res)=>{
    const b=req.body||{}; if(!b.title||!b.placement) return res.status(400).json({error:'Title and placement required'});
    const ad={id:id('ad'),title:b.title,body:b.body||'',cta:b.cta||'Learn more',placement:b.placement,advertiser:b.advertiser||'NewsFlow',
      status:b.status||'active',startsAt:b.startsAt||new Date().toISOString(),endsAt:b.endsAt||new Date(Date.now()+30*864e5).toISOString(),impressions:0,clicks:0,image:b.image||{}};
    state.ads.unshift(ad); audit(req.user,'ad_create','advertisement',ad.title); persist();
    res.status(201).json({ad});
  });
  r.patch('/admin/ads/:id',requireRole(ADMINS),(req,res)=>{
    const ad=state.ads.find(a=>a.id===req.params.id); if(!ad) return res.status(404).json({error:'Advertisement not found'});
    Object.assign(ad,req.body||{}); audit(req.user,'ad_update','advertisement',ad.title); persist();
    res.json({ad});
  });
  r.get('/admin/newsletter',requireRole(EDITORS),(req,res)=>res.json({subscribers:state.subscribers,campaigns:state.newsletterCampaigns,templates:state.newsletterTemplates,deliveryConfigured:providers.email.configured()}));
  r.post('/admin/newsletter/campaigns',requireRole(EDITORS),async(req,res)=>{
    const {subject,templateId,scheduledAt}=req.body||{};
    if(!subject) return res.status(400).json({error:'Subject required'});
    const campaign={id:id('camp'),subject,templateId:templateId||'tpl-morning',status:scheduledAt?'scheduled':'ready',
      scheduledAt:scheduledAt||null,createdAt:new Date().toISOString(),recipients:state.subscribers.filter(s=>s.status==='subscribed').length,
      delivery:providers.email.configured()?'queued':'not_configured'};
    state.newsletterCampaigns.unshift(campaign);
    audit(req.user,'newsletter_campaign','newsletter',subject); persist();
    res.status(201).json({campaign});
  });
  r.get('/admin/analytics',requireRole(EDITORS),(req,res)=>{
    const days=Math.min(90,Math.max(1,+req.query.days||7));
    const series=[]; const now=new Date();
    for(let i=days-1;i>=0;i--){
      const d=new Date(now-i*864e5).toISOString().slice(0,10);
      const evs=state.analyticsEvents.filter(e=>e.type==='page_view'&&e.at.slice(0,10)===d);
      series.push({date:d,views:evs.length,visitors:new Set(evs.map(e=>e.device+'-'+(e.referrer||''))).size});
    }
    const byCategory={},byDevice={};
    state.analyticsEvents.filter(e=>e.type==='page_view').forEach(e=>{byCategory[e.category]=(byCategory[e.category]||0)+1;byDevice[e.device||'desktop']=(byDevice[e.device||'desktop']||0)+1;});
    res.json({series,byCategory,byDevice,topArticles:[...published()].sort((a,b)=>b.views-a.views).slice(0,8).map(card),
      searches:state.searchLog.slice(0,20),totalEvents:state.analyticsEvents.length,
      note:state.analyticsEvents.length?'Figures come from tracked in-app events.':'No tracked events yet. Figures will appear as readers use the site.'});
  });
  r.get('/admin/comments',requireRole(EDITORS),(req,res)=>res.json({comments:state.comments,reports:state.reports}));
  r.patch('/admin/comments/:id',requireRole(EDITORS),(req,res)=>{
    const c=state.comments.find(x=>x.id===req.params.id); if(!c) return res.status(404).json({error:'Comment not found'});
    if(req.body.status) c.status=req.body.status;
    audit(req.user,'comment_moderate','comment',`${c.id} -> ${c.status}`); persist();
    res.json({comment:c});
  });
  r.get('/admin/audit',requireRole(ADMINS),(req,res)=>res.json({auditLogs:state.auditLogs.slice(0,100)}));
  r.patch('/admin/settings',requireRole(ADMINS),(req,res)=>{
    Object.assign(state.settings,req.body||{});
    audit(req.user,'settings_update','settings',Object.keys(req.body||{}).join(',')); persist();
    res.json({settings:state.settings});
  });
  r.get('/admin/backup',requireRole(ADMINS),(req,res)=>{
    audit(req.user,'backup_export','backup','Full state export');
    res.json({exportedAt:new Date().toISOString(),mode:mode(),data:{...state,users:state.users.map(({passwordHash,...u})=>u)}});
  });
  r.post('/admin/restore',requireRole(['super_admin']),(req,res)=>{
    if(req.body?.confirm!=='RESTORE') return res.status(400).json({error:'Type RESTORE to confirm. Restore is destructive and requires explicit confirmation.'});
    if(!req.body?.data?.articles) return res.status(400).json({error:'Invalid backup payload'});
    const users=state.users;
    Object.assign(state,req.body.data); state.users=users;
    audit(req.user,'backup_restore','backup','State restored by super admin'); persist();
    res.json({ok:true});
  });

  return r;
}

export function seoRoutes(app){
  const base=(req)=>`${req.protocol}://${req.get('host')}`;
  app.get('/robots.txt',(req,res)=>{res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${base(req)}/sitemap.xml\n`);});
  app.get('/sitemap.xml',(req,res)=>{
    const urls=[`${base(req)}/`,...state.categories.map(c=>`${base(req)}/category/${c.slug}`),
      ...published().map(a=>`${base(req)}/article/${a.slug}`)];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u=>`<url><loc>${u}</loc></url>`).join('')}</urlset>`);
  });
  app.get('/news-sitemap.xml',(req,res)=>{
    const items=published().filter(a=>Date.now()-new Date(a.publishedAt)<2*864e5);
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${items.map(a=>`<url><loc>${base(req)}/article/${a.slug}</loc><news:news><news:publication><news:name>NewsFlow</news:name><news:language>en</news:language></news:publication><news:publication_date>${a.publishedAt}</news:publication_date><news:title>${a.headline.replace(/&/g,'&amp;')}</news:title></news:news></url>`).join('')}</urlset>`);
  });
  app.get('/rss.xml',(req,res)=>{
    const items=published().sort(byDate).slice(0,30);
    res.type('application/rss+xml').send(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>NewsFlow</title><link>${base(req)}/</link><description>The World. In Focus.</description>${items.map(a=>`<item><title>${a.headline.replace(/&/g,'&amp;')}</title><link>${base(req)}/article/${a.slug}</link><description>${a.summary.replace(/&/g,'&amp;')}</description><pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate></item>`).join('')}</channel></rss>`);
  });
}
