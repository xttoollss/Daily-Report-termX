import{SUPABASE_URL as U,SUPABASE_ANON_KEY as K}from'./config.js';
import{STEPS,SLOTS,FORMS,LIGHTS,blank,report,checks,carry,upgrade,brief,move,touched,t2,bdText,tanker,TANKERS,reset}from'./report.js';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cloud=!U.includes('YOUR-PROJECT');let db,term='T1',step=0,d=blank(),base=null,key,timer,seq=0,ready=false,open='',more=new Set();
const get=p=>p.split('.').reduce((o,k)=>o?.[k],d),set=(p,v)=>{const a=p.split('.'),k=a.pop();a.reduce((o,x)=>o[x]??={},d)[k]=v};
const lsKey=k=>`tdr2:${k.t}:${k.date}`,status=(t,bad)=>{$('#status').textContent=t;$('#status').className=bad?'bad':''};
// Own question box. Answers 'yes', 'no', or '' when closed with Back or Esc. One question at a time.
const box=document.body.appendChild(document.createElement('dialog'));box.id='ask';box.tabIndex=-1;box.setAttribute('aria-labelledby','ask-t');let asking=Promise.resolve();
const ask=(title,text,yes,no='Cancel')=>asking=asking.then(()=>new Promise(done=>{
 box.innerHTML=`<h2 id="ask-t">${esc(title)}</h2><p>${esc(text)}</p><div><button type="button">${no}</button><button type="button" class="main">${yes}</button></div>`;
 const[n,y]=box.querySelectorAll('button');n.onclick=()=>box.close('no');y.onclick=()=>box.close('yes');box.returnValue='';box.onclose=()=>done(box.returnValue);
 // Focus on the box, so a key pressed while typing does not answer
 box.showModal();box.focus()}));
const inp=(l,p,x='')=>`<label class="row"><span>${l}</span><input data-p="${p}" value="${esc(get(p))}" ${x}></label>`;
const num=(l,p)=>inp(l,p,'inputmode="decimal"');
const chip=(p,v,on,multi)=>`<button type="button" data-chip="${p}" data-v="${v}" ${multi?'data-multi':''} aria-pressed="${on}">${v}</button>`;
const chips=(l,p,o,multi)=>`<div class="row"><span>${l}</span><span class="chips">${o.map(v=>chip(p,v,multi?!!get(p)?.includes(v):get(p)===v,multi)).join('')}</span></div>`;
// Tap one or more, or "Other" to type
const pick=(l,p,o)=>{const x=get(p+'X');return`<div class="pick"><span>${l}</span><span class="chips">${o.map(v=>chip(p,v,!!get(p)?.includes(v),1)).join('')}<button type="button" data-other="${p}X" aria-pressed="${x!==undefined}">Other</button></span>${x!==undefined?`<input data-p="${p}X" value="${esc(x)}" placeholder="Type here" aria-label="${l}, other">`:''}</div>`};
const sel=(l,p,o)=>`<label class="row"><span>${l}</span><select data-p="${p}">${o.map(v=>`<option value="${v}" ${(get(p)??o[0])===v?'selected':''}>${v||'-'}</option>`).join('')}</select></label>`;
const time=(l,p)=>`<div class="row time"><span>${l}</span><input data-p="${p}" value="${esc(get(p))}" placeholder="e.g. 0830" inputmode="numeric" aria-label="${l}"><button type="button" data-now="${p}">Now</button></div>`;
const times=p=>time('Start',p+'.start')+time('Stop',p+'.stop')+`<details data-more="${p}" ${get(p+'.resume')||get(p+'.etc')||more.has(p)?'open':''}><summary>Resume / ETC</summary>${time('Resume',p+'.resume')}${time('ETC',p+'.etc')}</details>`;
const TANKS={T1:[],T2:['T-101','T-201','T-301','TK-5140B','Wilmar TK-1802,1502& 1501'],T3:[]};
const PROD={T1:['Naphtha','RPG','C9'],T2:['RPG','C2','C3'],T3:['Naphtha','Benzene','Toluene','C5+NA','TBA']};
const del=(a,i)=>`<button type="button" class="link" data-del="${a}" data-i="${i}">Remove</button>`;
const moves=a=>d[a].map((m,i)=>{const p=`${a}.${i}`;return`<div class="item">${sel('Type',p+'.type',a==='jetty'?['Pipeline','Transfer']:['Transfer','S/out feed','Rundown','Pipeline','Pump back','Circulation'])}${inp('Product',p+'.product','list="prod"')}${inp('From',p+'.from','list="tanks"')}${inp('To',p+'.to','list="tanks"')}${inp('Via pump',p+'.via')}${times(p)}${chips('Status',p+'.status',['i/p','Done'])}${del(a,i)}</div>`}).join('')+`<button type="button" class="link" data-add="${a}">+ Movement</button>`;
const form=k=>{const s=SLOTS[k];return d[k].map((m,i)=>{const p=`${k}.${i}`;return`<div class="item">${s.from?pick('From',p+'.from',s.from):''}${pick(s.toLabel||(s.from?'To':'Into'),p+'.to',s.to)}${s.via?pick('Via pump',p+'.via',s.via):''}${times(p)}${chips('Status',p+'.status',['i/p','Done',...(s.none?['No movement']:[]),'NIL'])}${i?del(k,i):''}</div>`}).join('')+(s.more?`<button type="button" class="link" data-add="${k}">${s.more}</button>`:'')};
const nc=k=>{const c=d[k];return[c.pump,c.suction&&`Suction ${c.suction}`,c.header&&`Header ${c.header}`,c.amp&&`${c.amp}A`].filter(Boolean).join(' · ')};
const joined=a=>a.filter(Boolean).join(' · ');
// [id, title, one-line summary, fields]
function sections(s){
 if(s==='NC')return[['NC-1','nc1','GH'],['NC-2','nc2','EF']].map(([n,k,l])=>[k,n,()=>nc(k),()=>chips('Duty pump',k+'.pump',[...l].map(c=>'2P-5101'+c))+num('Suction (kg/cm²)',k+'.suction')+num('Header (kg/cm²)',k+'.header')+num('Amp (A)',k+'.amp')]);
 if(s==='Movement'){const f=FORMS[term].map(k=>[k,SLOTS[k].title,()=>joined(d[k].map(m=>brief(k,m))),()=>form(k)]),L=k=>t2(d)[k];
  const other=['mov','Other movement',()=>joined(d.mov.map(move)),()=>moves('mov')];
  if(term==='T1')return d.mov.length?[...f,other]:f;
  if(term==='T3'){const t=['','nil','1','2','3','4','5'];return[...f,...(d.mov.length?[other]:[]),
   ['lt','BZ, TL, TBA, C5',()=>joined(LIGHTS.map(k=>d.lt[k]&&`${k} ${d.lt[k].toLowerCase()}`)),()=>LIGHTS.map(k=>chips(k,'lt.'+k,['No movement','Rundown i/p'])).join('')],
   ['bd','BD',()=>bdText(d),()=>chips('Rundown','bd.run',['2TK-A','2TK-B'],1)+chips('Circulation','bd.circ',['2TK-A','2TK-B'],1)],
   ['tk','Tanker',()=>joined([d.tk.syn&&`Synthomer ${tanker(d,'syn')}`,d.tk.tg&&`Top Glove ${tanker(d,'tg')}`,d.tk.tl&&`TL ${tanker(d,'tl')}`]),()=>Object.entries(TANKERS).map(([k,n])=>sel(n,'tk.'+k,t)+num(n+' total (MT)',`tk.${k}Mt`)).join('')]]}
  const st=p=>times(p)+chips('Status',p+'.status',['i/p','Done']);
  return[['c2','C2 send out',()=>L('c2'),()=>inp('To','c2.to')+chips('Pump','c2.pump',['P-101A','P-101B'])+num('Flow (mt/hr)','c2.flow')+st('c2')],
   ['vap','C2 vapor',()=>L('vap'),()=>num('E-102 (kg/h)','e102')+num('E-102NB (kg/h)','e102nb')],
   ['e1','PK301, P01, vapour return, K-101',()=>joined([L('pk'),L('vret'),L('k101')]),()=>chips('PK301','eq.pk',['A','B'],1)+chips('P01','eq.p01',['A','B'],1)+num('C2 vapour return (mt/hr)','vret')+chips('K-101','eq.k101',['A','B','C'],1)],
   ['c3','C3 blending',()=>L('c3'),()=>inp('To','c3.to')+chips('Pump','c3.pump',['P-201A','P-201B'])+num('Flow (mt/hr)','c3.flow')+st('c3')],
   ['e2','K-201, P-401',()=>joined([L('k201'),L('p401')]),()=>chips('K-201','eq.k201',['A','B','NC'],1)+chips('K-201 max load','eq.max',['Yes'],1)+chips('P-401','eq.p401',['A','B','C'],1)],other]}
 if(s==='Jetty')return[['jetty','Jetty / OSBL',()=>joined(d.jetty.map(move)),()=>moves('jetty')]];
 return[['work','Maintenance / Contractor',()=>joined(d.work.map(w=>w.who||w.desc)),()=>d.work.map((w,i)=>`<div class="item">${inp('Contractor / dept',`work.${i}.who`,'list="who"')}<textarea data-p="work.${i}.desc" rows="2" aria-label="Work description" placeholder="Work description">${esc(w.desc)}</textarea>${chips('Status',`work.${i}.status`,['Done','In progress'])}${del('work',i)}</div>`).join('')+'<button type="button" class="link" data-add="work">+ Work</button>']]}
const all=()=>{const s=STEPS[term][step],x=()=>d.extra[s]??[];return[...sections(s),['extra','Additional lines',()=>joined(x()),()=>x().map((v,i)=>`<div class="row"><input class="wide" data-p="extra.${s}.${i}" value="${esc(v)}" aria-label="Additional line"><button type="button" data-del="extra.${s}" data-i="${i}">Remove</button></div>`).join('')+`<button type="button" class="link" data-add="extra.${s}">+ Add</button>`]]};
// Optional sections stay blank when empty
const sumTag=(id,s)=>`<small data-sum="${id}" ${s?'':'class="none"'}>${s?esc(s):['extra','mov'].includes(id)?'':'Nothing to report yet'}</small>`;
const list=(id,a)=>`<datalist id="${id}">${a.map(v=>`<option value="${v}">`).join('')}</datalist>`;
function render(){
 $('#terms').innerHTML=Object.keys(STEPS).map(t=>`<button data-term="${t}" aria-pressed="${t===term}">${t}</button>`).join('');
 $('#steps').innerHTML=STEPS[term].map((n,i)=>`<button data-step="${i}" ${i===step?'aria-current="step"':''}>${n}</button>`).join('');
 $('#form').innerHTML=list('tanks',TANKS[term])+list('prod',PROD[term])+list('who',['SANICS','EcoLab','TCSB','Elect','Rotating','Static','Inst'])+all().map(([id,t,sum,f])=>{const o=open===id;return`<section class="sec" id="s-${id}"><h2><button type="button" data-sec="${id}" aria-expanded="${o}"><span><b>${t}</b>${sumTag(id,sum())}</span><svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></h2>${o?`<div class="in">${f()}<button type="button" class="reset" data-reset="${id}" data-title="${t}">Reset</button></div>`:''}</section>`}).join('');
 $('#form').disabled=!ready;preview(!$('#preview').hidden)}
function preview(on){$('#preview').hidden=!on;$('#next').textContent=on?'Share to WhatsApp':step<STEPS[term].length-1?'Next':'Preview'}
function goStep(i){step=i;open=sections(STEPS[term][i]).length===1?sections(STEPS[term][i])[0][0]:'';preview(false);render();scrollTo(0,0)}
function keep(k,data,b,dirty){localStorage.setItem(lsKey(k),JSON.stringify({data,base:b,dirty}))}
function changed(){if(!ready)return;$('#carry').hidden=true;preview(false);keep(key,d,base,true);status('Saving…');clearTimeout(timer);timer=setTimeout(save,800)}
let queue=Promise.resolve();
function save(){clearTimeout(timer);timer=null;const k=key,data=d;return queue=queue.then(()=>push(k,data)).catch(e=>{console.error(e);status('Saved on this phone only',true)})}
async function push(k,data){const local=JSON.parse(localStorage.getItem(lsKey(k))||'null');if(!cloud){status('Saved on this phone');return}if(!local?.dirty)return;
 const snap=JSON.stringify(data),t=()=>db.from('terminal_reports'),row={terminal:k.t,report_date:k.date,data:JSON.parse(snap)};
 let q=local.base?t().update(row).eq('terminal',k.t).eq('report_date',k.date).eq('updated_at',local.base):t().insert(row);
 let{data:r,error}=await q.select('updated_at');
 if(error&&error.code!=='23505')throw error;
 if(!r?.length){let a='';while(!a)a=await ask('Someone else saved this report',`${k.t}, ${new Date(k.date).toLocaleDateString('en-GB',{timeZone:'UTC',day:'2-digit',month:'short',year:'numeric'})}. Only one version can stay. The other one is lost.`,'Replace with mine','Use theirs');
  if(a==='no'){localStorage.removeItem(lsKey(k));if(k===key)await load();return}
  ({data:r,error}=await t().upsert(row).select('updated_at'));if(error)throw error}
 const now=JSON.stringify(data)!==snap;keep(k,data,r[0].updated_at,now);if(k===key){base=r[0].updated_at;status('Saved')}}
async function load(){const n=++seq,k={t:term,date:$('#date').value};ready=false;key=k;d=blank();base=null;preview(false);render();status('Loading…');
 const local=JSON.parse(localStorage.getItem(lsKey(k))||'null');let found=local,msg=local?.dirty&&cloud?'Draft on this phone (not synced yet)':'';
 if(cloud&&!local?.dirty){const{data:r,error}=await db.from('terminal_reports').select('data,updated_at').eq('terminal',k.t).eq('report_date',k.date).maybeSingle();if(error)msg='Offline: using the copy on this phone';else found=r&&{data:r.data,base:r.updated_at}}
 if(n!==seq)return;if(found){d=upgrade(k.t,found.data);base=found.base}ready=true;$('#carry').hidden=!!found;status(msg||(found?'Loaded':'New report'),!!msg);render();if(local?.dirty)save()}
async function previous(){const k=key;let old;
 if(cloud){const{data:r}=await db.from('terminal_reports').select('data').eq('terminal',k.t).lt('report_date',k.date).order('report_date',{ascending:false}).limit(1);old=r?.[0]?.data}
 else{const p=Object.keys(localStorage).filter(x=>x.startsWith(`tdr2:${k.t}:`)&&x<lsKey(k)).sort().pop();if(p)old=JSON.parse(localStorage.getItem(p)).data}
 if(k!==key)return;if(!old)return status('No previous report');d=carry(k.t,old);$('#carry').hidden=true;render();changed()}
async function go(t){if(timer)save();term=t;more.clear();goStep(0);await load()}
document.addEventListener('input',e=>{const p=e.target.dataset.p;if(p){set(p,e.target.value);for(const[id,,sum]of all())$(`[data-sum="${id}"]`).outerHTML=sumTag(id,sum());changed()}});
document.addEventListener('toggle',e=>{const p=e.target.dataset?.more;if(p)e.target.open?more.add(p):more.delete(p)},true);
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset;let focus='';
 if(a.term)return go(a.term);if(a.step)return goStep(+a.step);
 if(a.sec){open=open===a.sec?'':a.sec;render();const s=$('#s-'+a.sec);s.querySelector('button').focus({preventScroll:true});if(open){const r=s.getBoundingClientRect(),top=$('#bar').offsetHeight;if(r.top<top||r.bottom>innerHeight-70)s.scrollIntoView({block:'start'})}return}
 if(a.chip){const v=get(a.chip);set(a.chip,'multi'in a?(v?.includes(a.v)?v.filter(x=>x!==a.v):[...(v||[]),a.v].sort()):v===a.v?'':a.v);focus=`[data-chip="${a.chip}"][data-v="${a.v}"]`}
 else if(a.other){if(get(a.other)===undefined){set(a.other,'');focus=`[data-p="${a.other}"]`}else{set(a.other,undefined);focus=`[data-other="${a.other}"]`}}
 else if(a.now){set(a.now,new Date().toTimeString().slice(0,5).replace(':','')+'hrs');focus=`[data-now="${a.now}"]`}
 else if(a.add){const l=get(a.add)??[];l.push(a.add.startsWith('extra')?'':a.add==='jetty'?{type:'Pipeline'}:{});set(a.add,l)}
 else if(a.del){const v=get(a.del)[+a.i];if((typeof v==='string'?v.trim():touched(v))&&await ask('Remove this entry?','It is removed from the shared report.','Remove')!=='yes')return;get(a.del).splice(+a.i,1);more.clear()}
 else if(a.reset){const s=STEPS[term][step];if(!reset(structuredClone(d),a.reset,s))return status('Nothing to reset');
  if(await ask(`Reset ${a.title}?`,'Everything filled in here is cleared from the shared report.','Reset')!=='yes')return;reset(d,a.reset,s);more.clear();focus=`[data-reset="${a.reset}"]`}
 else return;render();if(focus)$(focus)?.focus({preventScroll:true});changed()});
$('#next').onclick=e=>{if(!ready)return;
 // detail>1: a double tap on Preview must not skip straight to WhatsApp
 if(!$('#preview').hidden){if(e.detail<2)window.open('https://wa.me/?text='+encodeURIComponent($('#text').textContent),'_blank');return}
 if(step<STEPS[term].length-1)return goStep(step+1);
 $('#warn').textContent=checks(term,d).join('\n');$('#text').textContent=report(term,key.date,d);preview(true);$('#preview').scrollIntoView()};
$('#copy').onclick=()=>navigator.clipboard.writeText($('#text').textContent).then(()=>status('Copied'),()=>status('Copy is not available in this browser',true));
$('#carry').onclick=previous;$('#date').onchange=e=>{if(!e.target.value)return e.target.value=key.date;go(term)};
addEventListener('online',()=>ready&&save());
const t=new Date();$('#date').value=new Date(t-t.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const tick=()=>{const n=new Date();$('#clock').textContent=n.toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'short',year:'numeric'})+', '+n.toTimeString().slice(0,5)};tick();setInterval(tick,5000);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js');
async function start(){$('#auth').hidden=true;$('#app').hidden=false;await load()}
if(!cloud)start();else try{
 const{createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');db=createClient(U,K);
 $('#auth').onsubmit=async e=>{e.preventDefault();
  // Supabase needs an email, so "operator" becomes operator@daily-report.internal. A full email also works.
  const u=$('#user').value.trim().toLowerCase(),{error}=await db.auth.signInWithPassword({email:u.includes('@')?u:u+'@daily-report.internal',password:$('#pass').value});
  if(error)return $('#msg').textContent=error.message;start()};
 const{data:{session}}=await db.auth.getSession();if(session)start();else $('#auth').hidden=false}
catch(e){console.error(e);$('#auth').hidden=false;$('#msg').textContent='Cannot connect. Check your internet connection and reload the page.'}
