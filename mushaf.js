/* عرض المصحف بتخطيط الأسطر + إدخال الأخطاء بالكلمة. وحدة مستقلة: أي عطل فيها لا يعطّل التطبيق. */
(function(){try{
const AB=["نس","تر","إب","زن","تق","خل","لج","لخ"],ab=t=>AB[T.indexOf(t)]||t.slice(0,2),dg=n=>String(n).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
const st0=document.createElement("style");st0.textContent=`
@font-face{font-family:UH;src:url(UthmanicHafs.otf)}
.mbar{position:sticky;top:0;z-index:5;background:var(--card);padding:6px 0;display:flex;flex-direction:column;gap:7px;align-items:stretch}.mty{display:flex;flex-wrap:wrap;gap:6px}.mbar .mty button{padding:7px 12px;font-size:14px}.mr2{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.mbar button{flex:none}.mgl{flex:none;font-size:12px;color:var(--mut);padding:0 2px}.mseg{display:flex;flex:none;border:1px solid var(--bd);border-radius:9px;overflow:hidden}.mseg button,.mbar .mseg button{border:0;border-radius:0;padding:5px 11px;background:var(--bg);color:var(--tx);font:inherit;font-size:13px;cursor:pointer}.mseg button.on2,.mbar .mseg button.on2{background:var(--ac);color:#fff}
.mbar button{padding:5px 9px;border:1px solid var(--bd);border-radius:9px;background:var(--bg);color:var(--tx);font:inherit;font-size:13px;cursor:pointer}
.mbar button.on{background:var(--rd);border-color:var(--rd);color:#fff}.mbar button.on2{background:var(--ac);border-color:var(--ac);color:#fff}
.mpg{direction:rtl;font-family:UH,serif;font-size:22px;line-height:1;margin-top:6px}
.ml{display:flex;justify-content:space-between;align-items:center;height:2.15em;white-space:nowrap}.ml.sh{justify-content:center;gap:.45em}
.mh,.mb{display:flex;align-items:center;justify-content:center;height:2.15em}
.mh{border:1px solid var(--bd);border-radius:.4em;background:var(--ac2);font-size:.85em}
.mw{cursor:pointer;border-radius:.2em;padding:0 .04em}.mw.sv{box-shadow:0 1px 0 var(--bl)}
.mw.ev{background:var(--rd2)}.mw.er{color:var(--rd);background:var(--rd2);font-weight:700}
.mw.er::after{content:attr(data-t);font:700 .38em system-ui;vertical-align:super;margin-inline-start:.15em}
.ae{display:inline-flex;align-items:center;justify-content:center;min-width:1.45em;height:1.45em;border:1px solid var(--bd);border-radius:50%;font:.5em system-ui;cursor:pointer;margin:0 .2em;color:var(--mut)}
.ae.ms{background:var(--bl);border-color:var(--bl);color:#fff}`;
document.head.appendChild(st0);
let L=null;
fetch("quran_lines.json").then(r=>r.json()).then(j=>{L=j.pages;if(typeof cur!=="undefined"&&cur)R()}).catch(()=>{});
window.mushafView=function(c,p){
 if(!L||!L[p]||c.mold)return null;
 const a=L[p],nx=L[p+1]?[L[p+1][1],L[p+1][2]]:[V.length,0],ls={};
 for(let k=0;k<a.length;k+=3)ls[a[k+1]*1e4+a[k+2]]=a[k];
 const ee=new Map(),vv=new Set();c.errs.forEach(e=>{if(e.w==null)vv.add(e.a);else ee.set(e.a+"-"+e.w,e.t)});
 const lines={};let vi=a[1],wi=a[2],ln=0;
 while(vi<nx[0]||(vi===nx[0]&&wi<nx[1])){
  const ws=V[vi][3].split(" "),i=vi+1,k=vi*1e4+wi;if(ls[k]!=null)ln=ls[k];
  const t=ee.get(i+"-"+wi),cl="mw"+(t?" er":"")+(vv.has(i)?" ev":"")+(MI[i]?" sv":"");
  let h=`<span class="${cl}" data-m="w" data-i="${i}" data-w="${wi}"${t?` data-t="${ab(t)+(t==="خلط متشابه"&&!MI[i]?"*":"")}"`:""}>${esc(ws[wi])}</span>`;
  const last=wi===ws.length-1;
  if(last)h+=`<span class="ae${MI[i]?" ms":""}" data-m="a" data-i="${i}">${dg(V[vi][1])}</span>`;
  (lines[ln]??={h:"",s:V[vi][1]===1&&wi===0?V[vi][0]:0,end:false}).h+=h;
  if(last&&V[vi+1]&&V[vi+1][0]!==V[vi][0])lines[ln].end=true;
  if(last){vi++;wi=0}else wi++;
 }
 let out="",gap=0;
 for(let n=1;n<=15;n++){
  const l=lines[n];
  if(!l){gap++;continue}
  if(l.s){if(gap>=1)out+=`<div class="mh">سورة ${esc(D.n[l.s-1])}</div>`;if(gap>=2)out+=`<div class="mb">${esc(V[0][3])}</div>`;for(let g=l.s?(gap>=2?2:1):0;g<gap;g++)out+=`<div class="ml"></div>`}
  else for(let g=0;g<gap;g++)out+=`<div class="ml"></div>`;
  gap=0;out+=`<div class="ml${l.end?" sh":""}">${l.h}</div>`;
 }
 const bar='<div class="mty">'+T.map(t=>`<button data-m="t" data-ty="${esc(t)}" class="${(c.mt||T[0])===t?"on":""}">${esc(t)}</button>`).join("")+'</div><div class="mr2">'+`<div class="mseg" title="يسجَّل الخطأ على"><button data-m="k" class="${c.mv?"":"on2"}">الكلمة</button><button data-m="v" class="${c.mv?"on2":""}">الآية كاملة</button></div><span class="mgl">الشدة</span>`+`<div class="mseg" title="شدة الخطأ">${["تلقائي","خفيف","متوسط","شديد"].map((s,k)=>`<button data-m="s" data-sv="${k}" class="${(c.sv||0)===k?"on2":""}">${s}</button>`).join("")}</div></div>`;
 const mc=[...c.mc].map(i=>`<div class="ay"><b>${esc(lab(i))}</b>${mcard(i)}<button class="btn sm" data-act="mc" data-i="${i}">إغلاق</button></div>`).join("");
 return`<div class="card"><div class="row" style="justify-content:space-between"><h2>الصفحة</h2><div class="mseg" title="طريقة العرض"><button class="on2" data-m="n">المصحف</button><button data-m="o">آية بآية</button></div></div><div class="m">اختر نوع الخطأ ثم اضغط الكلمة. الضغط مرة ثانية يزيل الخطأ. «خلط متشابه» على آية خارج القائمة يُسجَّل «غير مدرج» (علامة *)، ويمكنك ذكر الآية المخلوط بها في قائمة الأخطاء أسفل الصفحة. الشدة «تلقائي» تُحدَّد بحسب نوع الخطأ، ويمكنك تعديلها لكل خطأ من القائمة. العلامة الزرقاء ⇄ عند رقم الآية: آية متشابهة، اضغطها لتظهر بطاقتها.</div><div class="mbar">${bar}</div><div class="mpg" id="mpg" data-p="${p}">${out}</div></div>${mc?`<div class="card"><h2>المتشابهات</h2>${mc}</div>`:""}`};
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-m]");if(!b||typeof cur==="undefined"||!cur)return;
 const c=cur,m=b.dataset.m,i=+b.dataset.i;
 if(m==="t"){c.mt=b.dataset.ty;mark(c);return}
 if(m==="s"){c.sv=+b.dataset.sv||0;mark(c);return}
 if(m==="v"||m==="k"){c.mv=m==="v";mark(c);return}
 if(m==="o")c.mold=true;
 else if(m==="n")c.mold=false;
 else if(m==="a"){if(MI[i])c.mc.has(i)?c.mc.delete(i):c.mc.add(i);else{tog(c,i,null,"");paint(c,i);upd(c);return}}
 else if(m==="w"){const n=c.mc.size;tog(c,i,c.mv?null:+b.dataset.w,b.textContent);if(c.mc.size===n){paint(c,i);upd(c);return}}
 else return;
 R()});
function tog(c,i,w,txt){
 const k=c.errs.findIndex(x=>x.a===i&&(x.w==null?w==null:x.w===w));
 if(k>=0){c.errs.splice(k,1);return}
 const t=c.mt||T[0];c.errs.push({a:i,t,n:w==null?"":txt,w,s:c.sv||dsev(t)});
 if(t==="خلط متشابه"&&MI[i])c.mc.add(i)}
const FZ={};
function fit(){const g=document.getElementById("mpg");if(!g)return;const key=g.dataset.p+"|"+g.clientWidth;if(FZ[key]){g.style.fontSize=FZ[key]+"px";return}
 let s=Math.min(30,g.clientWidth/12);g.style.fontSize=s+"px";
 for(let k=0;k<40&&[...g.querySelectorAll(".ml")].some(x=>x.scrollWidth>x.clientWidth+1);k++){s-=.7;g.style.fontSize=s+"px"}FZ[key]=s}
function mark(c){document.querySelectorAll('[data-m="s"]').forEach(x=>x.classList.toggle("on2",+x.dataset.sv===(c.sv||0)));document.querySelectorAll('[data-m="t"]').forEach(x=>x.classList.toggle("on",x.dataset.ty===(c.mt||T[0])));document.querySelectorAll('[data-m="k"],[data-m="v"]').forEach(x=>x.classList.toggle("on2",(x.dataset.m==="v")===!!c.mv))}
function paint(c,i){const vv=c.errs.some(e=>e.a===i&&e.w==null);document.querySelectorAll('.mw[data-i="'+i+'"]').forEach(s=>{const e=c.errs.find(x=>x.a===i&&x.w===+s.dataset.w);s.classList.toggle("er",!!e);s.classList.toggle("ev",vv);if(e)s.dataset.t=ab(e.t)+(e.t==="خلط متشابه"&&!MI[i]?"*":"");else s.removeAttribute("data-t")})}
function upd(c){const h=[...document.querySelectorAll("#app h2")].find(x=>x.textContent.startsWith("أخطاء هذه المراجعة"));if(!h)return R();h.textContent="أخطاء هذه المراجعة ("+c.errs.length+")";while(h.nextElementSibling&&h.nextElementSibling.nextElementSibling)h.nextElementSibling.remove();h.insertAdjacentHTML("afterend",c.errs.map(errItem).join("")||'<p class="m">لا أخطاء: تُعدّ الصفحة سليمة.</p>')}
new MutationObserver(fit).observe(document.getElementById("app"),{childList:true});
}catch(x){console.error("mushaf.js",x)}})();
