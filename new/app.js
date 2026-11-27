'use strict';
const form=document.getElementById('orderForm'),button=document.getElementById('submitBtn'),statusText=document.getElementById('formStatus');
const num=n=>new Intl.NumberFormat('ar-EG').format(n),normalize=s=>s.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s()-]/g,'');
function summary(){const cost=Number(form.elements.package.value);document.getElementById('sumBooks').textContent=num(cost)+' ج';document.getElementById('sumTotal').textContent=num(cost+60)+' ج';}
form.querySelectorAll('[name="package"]').forEach(x=>x.addEventListener('change',summary));
document.getElementById('custPhone').addEventListener('input',e=>e.target.setCustomValidity(''));
let busy=false,pendingOrder=null;
form.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;const phoneEl=document.getElementById('custPhone');const phone=normalize(phoneEl.value);if(!/^(?:0|\+?20)1[0125]\d{8}$/.test(phone)){phoneEl.setCustomValidity('اكتب رقم موبايل مصري صحيح، ١١ رقم يبدأ بـ01');phoneEl.reportValidity();return;}if(!form.reportValidity())return;
busy=true;button.disabled=true;button.textContent='جاري تجهيز طلبك…';statusText.textContent='';
const cost=Number(form.elements.package.value),deposit=100,gov=document.getElementById('governorateSelect'),data={orderId:'JS-'+(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2)),name:form.elements.name.value.trim(),childName:form.elements.childName.value.trim(),phone,governorate:gov.options[gov.selectedIndex].text,address:form.elements.address.value.trim(),package:cost===299?'كتاب واحد (299 ج.م)':'3 كتب (599 ج.م)',totalPrice:(cost+60)+' ج.م',notes:form.elements.notes.value.trim()||'لا يوجد',deposit,remaining:cost+60-deposit,bookCount:cost===599?3:1};
const fingerprint=JSON.stringify({...data,orderId:null}).split('').reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261).toString(16);try{pendingOrder=JSON.parse(sessionStorage.getItem('jumpsnap-pending-order')||'null');}catch{}if(pendingOrder?.fingerprint===fingerprint){data.orderId=pendingOrder.orderId;}else{pendingOrder={fingerprint,orderId:data.orderId};try{sessionStorage.setItem('jumpsnap-pending-order',JSON.stringify(pendingOrder));}catch{}}
const msg=`أهلاً، سجلت طلب جديد لكتاب تلوين البطل! 🦸‍♂️\n\n📌 *بيانات الطلب:*\n- *اسم ولي الأمر:* ${data.name}\n- *اسم الطفل:* ${data.childName}\n- *الموبايل:* ${phone}\n- *المحافظة:* ${data.governorate}\n- *العنوان:* ${data.address}\n- *الباقة المطلوبة:* ${cost===299?"باقة كتاب واحد (299 ج)":"عرض الـ 3 كتب (599 ج)"}\n- *الإجمالي:* ${data.totalPrice}\n\nمستعد لإرسال صور الطفل وتأكيد الديبوزيت. 🚀`;
const wa='https://wa.me/201121465104?text='+encodeURIComponent(msg),link=document.getElementById('continueWa');
try{const cfg=await fetch('config.json',{signal:AbortSignal.timeout(5000)}).then(r=>{if(!r.ok)throw Error('config');return r.json()});const response=await fetch(cfg.endpoint,{method:'POST',mode:'cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(data),keepalive:true,signal:AbortSignal.timeout(5000)});if(!response.ok)throw Error('Order endpoint failed');const receipt=(await response.text()).trim();if(receipt!=='Saved '+data.orderId)throw Error('Order not confirmed');
// Attempt the existing backend first; always open WhatsApp, including on timeout or backend failure, per user instruction.
if(typeof fbq==='function'){fbq('track','Lead');fbq('track','Purchase',{value:cost+60,currency:'EGP'});}try{sessionStorage.removeItem('jumpsnap-pending-order');}catch{}pendingOrder=null;link.href=wa;link.hidden=false;statusText.textContent='كمّل على واتساب لإرسال الصور وتأكيد الطلب.';
}catch(err){statusText.textContent='لم نتلقَّ تأكيد تسجيل الطلب. بياناتك ما زالت موجودة؛ يمكنك المحاولة مجددًا بنفس رقم الطلب أو التواصل معنا على واتساب.';link.href=wa;link.hidden=false;}finally{link.href=wa;link.hidden=false;busy=false;button.disabled=false;button.textContent='تأكيد البيانات والمتابعة على واتساب ←';location.assign(wa);}});
summary();
// Shuffle both galleries on each visit; remember only the previous first media ID.
const resetGalleryStart=rail=>{rail.scrollTo({left:0,behavior:'instant'});rail.dispatchEvent(new Event('scroll'));};
const shuffleGalleries=()=>document.querySelectorAll('.media-rail').forEach(rail=>{
 rail.style.scrollSnapType='none';
 const items=[...rail.children],key='jumpsnap-first-'+rail.id;let previous=null;
 try{previous=localStorage.getItem(key);}catch{}
 const mediaId=el=>el.querySelector('source')?.getAttribute('src')||el.querySelector('img')?.getAttribute('src');
 for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}
 if(items.length>1&&mediaId(items[0])===previous){const j=1+Math.floor(Math.random()*(items.length-1));[items[0],items[j]]=[items[j],items[0]];}
 rail.querySelectorAll('video').forEach(v=>v.pause());
 rail.replaceChildren(...items);resetGalleryStart(rail);
 requestAnimationFrame(()=>{resetGalleryStart(rail);requestAnimationFrame(()=>{resetGalleryStart(rail);rail.style.scrollSnapType='';});});
 try{localStorage.setItem(key,mediaId(items[0]));}catch{}
});
shuffleGalleries();
window.addEventListener('pageshow',e=>{if(e.persisted)shuffleGalleries();else document.querySelectorAll('.media-rail').forEach(resetGalleryStart);});
document.querySelectorAll('.media-rail').forEach(rail=>{
 const kind=rail.id.replace('-rail',''),count=document.getElementById(kind+'-count');let active=0,scrollTimer;
 const update=()=>{const items=[...rail.children],edge=rail.getBoundingClientRect().right;active=items.reduce((best,el,i)=>Math.abs(el.getBoundingClientRect().right-edge)<Math.abs(items[best].getBoundingClientRect().right-edge)?i:best,0);count.textContent=num(active+1)+' / '+num(items.length);items.forEach((el,i)=>{if(i!==active)el.querySelector('video')?.pause();});};
 const go=step=>{const items=[...rail.children],visible=Math.max(1,Math.floor((rail.clientWidth+22)/(items[0].getBoundingClientRect().width+22)));const positions=items.length-visible+1;active=(active+step+positions)%positions;items[active].scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest',inline:'start'});setTimeout(update,400);};
 document.querySelectorAll('[data-rail="'+kind+'"]').forEach(btn=>btn.addEventListener('click',()=>go(Number(btn.dataset.step))));
 rail.addEventListener('keydown',e=>{if(e.target!==rail)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(e.key==='ArrowLeft'?1:-1);}});
 rail.addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(update,120);},{passive:true});
 rail.querySelectorAll('video').forEach(v=>{v.addEventListener('play',()=>document.querySelectorAll('video').forEach(other=>{if(v!==other)other.pause();}));v.addEventListener('ended',()=>go(1));});update();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)document.querySelectorAll('video').forEach(v=>v.pause());});
new IntersectionObserver(entries=>{document.querySelector('.sticky').hidden=entries.some(e=>e.isIntersecting);},{threshold:.08}).observe(form);

document.getElementById('chooseFamily').addEventListener('click',()=>{form.querySelector('[name=package][value="599"]').checked=true;summary();});
