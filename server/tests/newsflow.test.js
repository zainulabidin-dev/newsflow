import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/app.js';
import { canTransition, aiAssist, searchScore } from '../src/services/logic.js';
import { state } from '../src/services/store.js';

const here=path.dirname(fileURLToPath(import.meta.url));
let server, base;
async function req(p,{method='GET',body,cookie}={}){
  const res=await fetch(base+p,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});
  const setCookie=res.headers.get('set-cookie');
  let json=null; try{ json=await res.json(); }catch{}
  return {status:res.status,json,cookie:setCookie?setCookie.split(';')[0]:cookie};
}
test.before(async()=>{
  await new Promise(r=>{ server=createApp().listen(0,r); });
  base=`http://127.0.0.1:${server.address().port}/api/v1`;
});
test.after(()=>server.close());

test('seed integrity: categories, articles, images, no fabricated analytics',()=>{
  assert.equal(state.categories.length,16);
  assert.ok(state.articles.filter(a=>a.status==='published').length>=60);
  assert.ok(state.media.length>=50);
  assert.equal(state.analyticsEvents.length,0);
  assert.ok(state.articles.every(a=>a.image && (a.image.localPath||a.image.remoteUrl)));
  assert.ok(state.articles.filter(a=>a.urdu).length>=5);
});
test('banned UI terms scan',()=>{
  const files=['../../client/src/App.jsx','../../client/src/styles.css','../../client/index.html','../src/services/seed.js'];
  const banned=/\b(demo|dummy|placeholder)\b|sample data|test data/i;
  for(const f of files){
    const p=path.join(here,f);
    if(!fs.existsSync(p)) continue;
    const text=fs.readFileSync(p,'utf8').replace(/::placeholder/g,'');
    // seed.js internal comments may discuss policy; scan only user-facing client files strictly
    if(f.includes('client')) assert.ok(!banned.test(text),`${f} contains banned term`);
  }
});
test('public bootstrap, articles, search, article view records analytics',async()=>{
  const boot=await req('/bootstrap?edition=pakistan');
  assert.equal(boot.status,200); assert.ok(boot.json.sections.length>=15); assert.ok(boot.json.ticker.length>0);
  const list=await req('/articles?category=technology&limit=5');
  assert.ok(list.json.items.length>0);
  const slug=list.json.items[0].slug;
  const before=state.analyticsEvents.length;
  const art=await req('/articles/'+slug);
  assert.equal(art.status,200); assert.ok(art.json.article.body.length>3);
  assert.ok(state.analyticsEvents.length>before);
  const search=await req('/search?q=inflation');
  assert.ok(search.json.total>0);
  const suggest=await req('/search/suggest?q=inf');
  assert.ok(Array.isArray(suggest.json.suggestions));
});
test('auth, reader bookmarks, comments and moderation',async()=>{
  const login=await req('/auth/login',{method:'POST',body:{email:'reader@newsflow.pk',password:'News@1234'}});
  assert.equal(login.status,200);
  const art=(await req('/articles?limit=1')).json.items[0];
  const bm=await req('/me/bookmarks',{method:'POST',body:{articleId:art.id},cookie:login.cookie});
  assert.equal(bm.status,201);
  const dash=await req('/me/dashboard',{cookie:login.cookie});
  assert.ok(dash.json.bookmarks.length>=1);
  const c=await req(`/articles/${art.id}/comments`,{method:'POST',body:{body:'Helpful explainer, thank you.'},cookie:login.cookie});
  assert.equal(c.status,201);
  const comments=await req(`/articles/${art.id}/comments`);
  assert.ok(comments.json.comments.length>=1);
  const bad=await req('/auth/login',{method:'POST',body:{email:'reader@newsflow.pk',password:'wrong'}});
  assert.equal(bad.status,401);
});
test('workflow: journalist cannot publish, editor can',async()=>{
  const j=await req('/auth/login',{method:'POST',body:{email:'journalist@newsflow.pk',password:'News@1234'}});
  const created=await req('/newsroom/articles',{method:'POST',cookie:j.cookie,body:{headline:'Testing the editorial workflow end to end',category:'technology',summary:'A workflow check.',bodyText:'First paragraph.\n\n## Section\n\nSecond paragraph.'}});
  assert.equal(created.status,201);
  const idA=created.json.article.id;
  const submit=await req(`/newsroom/articles/${idA}/transition`,{method:'POST',cookie:j.cookie,body:{to:'submitted'}});
  assert.equal(submit.status,200);
  const publishTry=await req(`/newsroom/articles/${idA}/transition`,{method:'POST',cookie:j.cookie,body:{to:'published'}});
  assert.equal(publishTry.status,403);
  const e=await req('/auth/login',{method:'POST',body:{email:'editor@newsflow.pk',password:'News@1234'}});
  assert.equal((await req(`/newsroom/articles/${idA}/transition`,{method:'POST',cookie:e.cookie,body:{to:'under_review'}})).status,200);
  assert.equal((await req(`/newsroom/articles/${idA}/transition`,{method:'POST',cookie:e.cookie,body:{to:'approved'}})).status,200);
  assert.equal((await req(`/newsroom/articles/${idA}/transition`,{method:'POST',cookie:e.cookie,body:{to:'published'}})).status,200);
  assert.equal(canTransition({status:'draft',authorId:'x'},'published',{id:'x',role:'journalist'}).ok,false);
});
test('newsletter, ads tracking, AI assistant, admin analytics and SEO',async()=>{
  const sub=await req('/newsletter/subscribe',{method:'POST',body:{email:'newreader@example.com',name:'New Reader'}});
  assert.equal(sub.status,201);
  const ads=await req('/ads?placement=home');
  assert.ok(ads.json.ads.length>0);
  const adId=ads.json.ads[0].id; const before=state.ads.find(a=>a.id===adId).impressions;
  await req(`/ads/${adId}/impression`,{method:'POST'});
  assert.ok(state.ads.find(a=>a.id===adId).impressions>before);
  const e=await req('/auth/login',{method:'POST',body:{email:'editor@newsflow.pk',password:'News@1234'}});
  const ai=await req('/newsroom/ai',{method:'POST',cookie:e.cookie,body:{action:'tags',headline:'Inflation and household budgets',bodyText:'Inflation affects food prices, rents and transport costs for households across Pakistan.'}});
  assert.ok(ai.json.result.tags.length>0);
  const analytics=await req('/admin/analytics?days=7',{cookie:e.cookie});
  assert.equal(analytics.status,200); assert.ok(analytics.json.series.length===7);
  const root=base.replace('/api/v1','');
  for(const p of ['/robots.txt','/sitemap.xml','/news-sitemap.xml','/rss.xml']){
    const res=await fetch(root+p); assert.equal(res.status,200,p);
  }
});
test('urdu content and edition filtering',async()=>{
  const urdu=state.articles.filter(a=>a.urdu);
  assert.ok(urdu.length>=5);
  assert.ok(/[\u0600-\u06FF]/.test(urdu[0].urdu.headline));
  const intl=await req('/articles?edition=international&limit=50');
  assert.ok(intl.json.items.every(a=>a.edition==='international'));
});
test('ai logic units',()=>{
  const s=aiAssist('summary',{headline:'Heat',bodyText:'Heat exhaustion can progress quickly for outdoor workers. Hydration and shade reduce risk. Cooling should begin immediately when symptoms appear.'});
  assert.ok(s.summary.length>20);
  assert.ok(searchScore({headline:'Inflation guide',summary:'prices',tags:['inflation'],categoryName:'Business',authorName:'Desk',body:[]},'inflation')>5);
});
