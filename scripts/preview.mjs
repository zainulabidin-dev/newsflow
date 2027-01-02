import { chromium } from 'playwright-core';
import fs from 'node:fs';
const base = 'http://localhost:4500';
const out = process.env.HOME + '/workspace/your_files/newsflow-preview';
fs.mkdirSync(out, { recursive:true });
fs.rmSync('/tmp/newsflow-video', { recursive:true, force:true });
const exe = fs.readdirSync(process.env.HOME+'/.cache/ms-playwright').find(d=>d.startsWith('chromium'));
const execPath = `${process.env.HOME}/.cache/ms-playwright/${exe}/chrome-headless-shell-linux64/chrome-headless-shell`;
const browser = await chromium.launch({ executablePath: fs.existsSync(execPath)?execPath:undefined, args:['--no-sandbox'] });
const ctx = await browser.newContext({ viewport:{width:1440,height:900}, recordVideo:{ dir:'/tmp/newsflow-video', size:{width:854,height:480} } });
const page = await ctx.newPage();
const pause = ms => page.waitForTimeout(ms);
const errors=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()); });
async function clickText(text, timeout=4000){
  try{ await page.getByText(text,{exact:false}).first().click({timeout}); await pause(1600); return true; }
  catch(e){ console.log('click miss:',text); return false; }
}
// Home + ticker
await page.goto(base+'/', { waitUntil:'networkidle' }); await pause(2500);
await page.screenshot({ path:out+'/newsflow-desktop.jpg', type:'jpeg', quality:82 });
await page.mouse.wheel(0,900); await pause(1600);
await page.mouse.wheel(0,900); await pause(1600);
await page.evaluate(()=>window.scrollTo(0,0)); await pause(900);
// Category
await clickText('Technology'); await pause(800);
await page.mouse.wheel(0,600); await pause(1400);
// Article: click first headline-ish link
await page.evaluate(()=>window.scrollTo(0,0)); await pause(600);
try{
  const heads = page.locator('h1, h2, h3');
  await heads.nth(1).click({timeout:4000});
}catch(e){ console.log('article click miss'); }
await pause(2200);
await page.screenshot({ path:out+'/newsflow-article.jpg', type:'jpeg', quality:82 });
await page.mouse.wheel(0,800); await pause(1600);
await page.mouse.wheel(0,800); await pause(1500);
// Search
await page.evaluate(()=>window.scrollTo(0,0)); await pause(600);
try{
  const searchBtn = page.locator('button[aria-label*="earch"], button:has-text("Search")').first();
  await searchBtn.click({timeout:3000}); await pause(900);
  const input = page.locator('input[type="search"], input[placeholder*="earch"]').first();
  await input.fill('inflation'); await pause(1400);
  await input.press('Enter'); await pause(2000);
}catch(e){ console.log('search miss', String(e).slice(0,120)); }
// Login as editor
await clickText('Sign in');
try{
  await page.fill('input[type="email"]','editor@newsflow.pk');
  await page.fill('input[type="password"]','News@1234');
  await page.locator('.modal button[type="submit"], [role="dialog"] button[type="submit"]').first().click(); await pause(2600);
}catch(e){ console.log('login miss', String(e).slice(0,120)); }
// Newsroom / dashboard
await clickText('Newsroom'); await clickText('Dashboard'); await clickText('Review Queue');
await page.mouse.wheel(0,500); await pause(1400);
await clickText('Analytics'); await pause(800);
await page.mouse.wheel(0,500); await pause(1500);
const video = page.video();
await ctx.close();
// Mobile
const mctx = await browser.newContext({ viewport:{width:390,height:844} });
const mpage = await mctx.newPage();
await mpage.goto(base+'/', { waitUntil:'networkidle' }); await mpage.waitForTimeout(2000);
await mpage.screenshot({ path:out+'/newsflow-mobile.jpg', type:'jpeg', quality:82 });
await mctx.close();
await browser.close();
const vpath = await video.path();
fs.copyFileSync(vpath, '/tmp/newsflow-raw.webm');
console.log('video raw:', vpath, 'console/page errors:', errors.slice(0,8));
