import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
(async()=>{
 // Run against a locally served production export. Never request real ads.
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const base=process.argv[2];
 assert(/^http:\/\/(localhost|127\.0\.0\.1):[0-9]+$/.test(base), 'Pass a local static release origin, without a trailing slash');
 for(const width of [375,1280]){
 const p=await browser.newPage({viewport:{width,height:820}});
 p.setDefaultTimeout(15000);
 let scripts=0;
 await p.route('**/*',r=>{
   const url=r.request().url();
   if(new URL(url).origin===base)return r.continue();
   if(url.includes('adsbygoogle.js')){
    scripts++;
    return r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:`const queue=window.adsbygoogle||[];window.adsbygoogle={push(){let el=document.querySelector('ins.adsbygoogle:not([data-adsbygoogle-status])');if(!el)throw Error("no slot");el.dataset.adsbygoogleStatus="done";el.dataset.adStatus="filled";el.style.background="#456";}};queue.forEach(()=>window.adsbygoogle.push({}));`})
   }
   return r.abort();
 });
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const check=async (key,id)=>{
 const el=p.locator('.placement-'+key+' ins');await el.scrollIntoViewIfNeeded();
 await p.locator('.placement-'+key+' ins[data-ad-status=filled]').waitFor();
 assert.equal(await el.getAttribute('data-ad-slot'),id);
 let box=await el.boundingBox();assert.equal(box.height,100);assert(box.x>=0&&box.x+box.width<=width+1);console.log(width,key,box.width);
 };
 await p.goto(base+'/');await check('home','1285768601');
 await p.locator('.country-select-trigger:enabled').waitFor();await p.locator('#name').fill('はると');await p.locator('form button[type=submit]').click();
 await p.locator('.rank-context').waitFor();
 const checkResults = async () => {
   await check('footer','1094196919');
   assert.equal(await p.locator('.display-placement').count(),1);
   assert.equal(await p.locator('.match-grid ins').count(),0);
   const ad = await p.locator('.placement-footer').boundingBox();
   for (const item of await p.locator('.match-card, .result-actions, .status').all()) {
     const box = await item.boundingBox();
     if (box) assert(box.y + box.height <= ad.y - 20, 'Keep all results and actions above the advertisement');
   }
   assert.equal(scripts,1);
 };
 await checkResults();
 const summary=p.locator('.result-country-picker summary');
 await summary.click();
 await p.locator('.result-country-options input:checked').first().evaluate(x=>x.click());
 await p.waitForFunction(()=>document.querySelectorAll('.result-country-options input:checked').length===4);
 await summary.click();
 await checkResults();
 await summary.click();
 for(let n=5;n<=8;n++){
   await p.locator('.result-country-options input:not(:checked):enabled').first().evaluate(x=>x.click());
   await p.waitForFunction(n=>document.querySelectorAll('.result-country-options input:checked').length===n,n);
 }
 await summary.click();
 await checkResults();
 await p.locator('.placement-footer ins').evaluate(el=>el.dataset.adStatus='unfilled');
 assert(!await p.locator('.placement-footer').isVisible());
 assert.deepEqual(errors,[]);
 await p.goto(base+'/result/');assert.equal(await p.locator('.display-placement').count(),0);
 await p.close();
 }
 }finally{await browser.close()}
})()
