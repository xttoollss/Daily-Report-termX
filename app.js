import{SUPABASE_URL as U,SUPABASE_ANON_KEY as K}from'./config.js';
import{STEPS,blank,report,checks,carry}from'./report.js';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cloud=!U.includes('YOUR-PROJECT');let db,user,term='T1',step=0,d=blank(),base=null,key,timer,seq=0,ready=false;
const get=p=>p.split('.').reduce((o,k)=>o?.[k],d),set=(p,v)=>{const a=p.split('.'),k=a.pop();a.reduce((o,x)=>o[x]??={},d)[k]=v};
const lsKey=k=>`tdr2:${k.t}:${k.date}`,status=t=>$('#status').textContent=t;
const inp=(l,p,x='')=>`<label class="row"><span>${l}</span><input data-p="${p}" value="${esc(get(p))}" ${x}></label>`;
const num=(l,p)=>inp(l,p,'inputmode="decimal"');
const chips=(l,p,o,multi)=>`<div class="row"><span>${l}</span><span class="chips">${o.map(v=>`<button type="button" data-chip="${p}" data-v="${v}" ${multi?'data-multi':''} aria-pressed="${multi?!!get(p)?.includes(v):get(p)===v}">${v}</button>`).join('')}</span></div>`;
const sel=(l,p,o)=>`<label class="row"><span>${l}</span><select data-p="${p}">${o.map(v=>`<option value="${v}" ${(get(p)??o[0])===v?'selected':''}>${v||'-'}</option>`).join('')}</select></label>`;
const time=(l,p)=>`<div class="row"><span>${l}</span><input data-p="${p}" value="${esc(get(p))}" placeholder="0830hrs" aria-label="${l}"><button type="button" data-now="${p}">Now</button></div>`;
const times=p=>time('Start',p+'.start')+time('Stop',p+'.stop')+`<details ${get(p+'.resume')||get(p+'.etc')?'open':''}><summary>Masa lain</summary>${time('Resume',p+'.resume')}${time('ETC',p+'.etc')}</details>`+sel('Status',p+'.status',['','i/p','Done']);
const TANKS={T1:['TK-5100A','TK-5100B','TK-5100C','TK-5100D','TK-5140A','TK-5140B','2TK-F','2TK-H'],T2:['T-101','T-201','T-301','TK-5140B','Wilmar TK-1802,1502& 1501'],T3:['2TK-E','2TK-F','2TK-G','2TK-H','TK-D']};
const PROD={T1:['Naphtha','RPG','C9'],T2:['RPG','C2','C3'],T3:['Naphtha','Benzene','Toluene','C5+NA','TBA']};
const moves=a=>d[a].map((m,i)=>{const p=`${a}.${i}`;return`<fieldset>${sel('Jenis',p+'.type',a==='jetty'?['Pipeline','Transfer']:['Transfer','S/out feed','Rundown','Pipeline','Pump back','Circulation'])}${inp('Produk',p+'.product','list="prod"')}${inp('Dari',p+'.from','list="tanks"')}${inp('Ke',p+'.to','list="tanks"')}${inp('Via pump',p+'.via')}${times(p)}<button type="button" class="link" data-del="${a}" data-i="${i}">Buang</button></fieldset>`}).join('')+`<button type="button" class="link" data-add="${a}">+ Movement</button>`;
function body(s){
 if(s==='NC')return[['NC-1','nc1','GH'],['NC-2','nc2','EF']].map(([n,k,l])=>`<h2>${n}</h2>${chips('Duty pump',k+'.pump',[...l].map(c=>'2P-5101'+c))}${num('Suction (kg/cm²)',k+'.suction')}${num('Header (kg/cm²)',k+'.header')}${num('Amp (A)',k+'.amp')}`).join('');
 if(s==='Jetty')return moves('jetty');
 if(s==='Maintenance')return d.work.map((w,i)=>`<fieldset>${inp('Siapa',`work.${i}.who`,'list="who"')}<textarea data-p="work.${i}.desc" rows="2" aria-label="Kerja" placeholder="Kerja">${esc(w.desc)}</textarea>${sel('Status',`work.${i}.status`,['','Done','In progress'])}<button type="button" class="link" data-del="work" data-i="${i}">Buang</button></fieldset>`).join('')+'<button type="button" class="link" data-add="work">+ Kerja</button>';
 if(term==='T2')return`<h2>C2 send out</h2>${inp('Ke','c2.to')}${chips('Pump','c2.pump',['P-101A','P-101B'])}${num('Flow (mt/hr)','c2.flow')}${times('c2')}<h2>C2 vapor (kg/h)</h2>${num('E-102','e102')}${num('E-102NB','e102nb')}<h2>Equipment on duty</h2>${chips('PK301','eq.pk',['A','B'],1)}${chips('P01','eq.p01',['A','B'],1)}${num('C2 vapour return (mt/hr)','vret')}${chips('K-101','eq.k101',['A','B','C'],1)}<h2>C3 Blending</h2>${inp('Ke','c3.to')}${chips('Pump','c3.pump',['P-201A','P-201B'])}${num('Flow (mt/hr)','c3.flow')}${times('c3')}<h2>Equipment</h2>${chips('K-201','eq.k201',['A','B','NC'],1)}${chips('K-201 max load','eq.max',['Ya'],1)}${chips('P-401','eq.p401',['A','B','C'],1)}<h2>Movement lain</h2>${moves('mov')}`;
 if(term==='T3'){const t=['','nil','1','2','3','4','5'];return moves('mov')+`<h2>BD</h2>${chips('Rundown','bd.run',['2TK-A','2TK-B'],1)}${chips('Circulation','bd.circ',['2TK-A','2TK-B'],1)}${chips('Tiada movement','bd.none',['BZ','TL','TBA','C5'],1)}<h2>Tanker</h2>${sel('BD Synthomer','tk.syn',t)}${sel('BD Top Glove','tk.tg',t)}${sel('TL','tk.tl',t)}`}
 return moves('mov')}
function render(){const s=STEPS[term][step];
 $('#terms').innerHTML=Object.keys(STEPS).map(t=>`<button data-term="${t}" aria-pressed="${t===term}">${t}</button>`).join('');
 $('#steps').innerHTML=STEPS[term].map((n,i)=>`<button data-step="${i}" aria-current="${i===step}">${n}</button>`).join('');
 const x=d.extra[s]??[];
 $('#form').innerHTML=`<datalist id="tanks">${TANKS[term].map(v=>`<option value="${v}">`).join('')}</datalist><datalist id="prod">${PROD[term].map(v=>`<option value="${v}">`).join('')}</datalist><datalist id="who">${['SANICS','EcoLab','TCSB','Elect','Rotating','Static','Inst'].map(v=>`<option value="${v}">`).join('')}</datalist>${body(s)}<h2>Tambahan</h2>${x.map((v,i)=>`<div class="row"><input class="wide" data-p="extra.${s}.${i}" value="${esc(v)}" aria-label="Tambahan"><button type="button" data-del="extra.${s}" data-i="${i}">Buang</button></div>`).join('')}<button type="button" class="link" data-add="extra.${s}">+ Tambah</button>`;
 $('#form').disabled=!ready;$('#next').textContent=step<STEPS[term].length-1?'Seterusnya':'Preview'}
function keep(k,data,b,dirty){localStorage.setItem(lsKey(k),JSON.stringify({data,base:b,dirty}))}
function changed(){if(!ready)return;keep(key,d,base,true);status('Menyimpan…');clearTimeout(timer);timer=setTimeout(save,800)}
let queue=Promise.resolve();
function save(){clearTimeout(timer);timer=null;const k=key,data=d;return queue=queue.then(()=>push(k,data)).catch(e=>{console.error(e);status('Disimpan di phone sahaja')})}
async function push(k,data){const local=JSON.parse(localStorage.getItem(lsKey(k))||'null');if(!cloud){status('Disimpan di phone');return}if(!local?.dirty)return;
 const snap=JSON.stringify(data),t=()=>db.from('terminal_reports'),row={terminal:k.t,report_date:k.date,data:JSON.parse(snap)};
 let q=local.base?t().update(row).eq('terminal',k.t).eq('report_date',k.date).eq('updated_at',local.base):t().insert(row);
 let{data:r,error}=await q.select('updated_at');
 if(error&&error.code!=='23505')throw error;
 if(!r?.length){if(!confirm(`Orang lain dah simpan report ${k.t} ${k.date}. OK = ganti dengan versi awak. Cancel = guna versi mereka.`)){localStorage.removeItem(lsKey(k));if(k===key)await load();return}
  ({data:r,error}=await t().upsert(row).select('updated_at'));if(error)throw error}
 const now=JSON.stringify(data)!==snap;keep(k,data,r[0].updated_at,now);if(k===key){base=r[0].updated_at;status('Disimpan')}}
async function load(){const n=++seq,k={t:term,date:$('#date').value};ready=false;key=k;d=blank();base=null;$('#preview').hidden=true;render();status('Memuatkan…');
 const local=JSON.parse(localStorage.getItem(lsKey(k))||'null');let found=local,msg=local?.dirty?'Draft di phone (belum sync)':'';
 if(cloud&&!local?.dirty){const{data:r,error}=await db.from('terminal_reports').select('data,updated_at').eq('terminal',k.t).eq('report_date',k.date).maybeSingle();if(error)msg='Offline: guna simpanan phone';else found=r&&{data:r.data,base:r.updated_at}}
 if(n!==seq)return;if(found){d={...blank(),...found.data};base=found.base}ready=true;$('#carry').hidden=!!found;status(msg||(found?'Dimuatkan':'Report baru'));render();if(local?.dirty)save()}
async function previous(){const k=key;let old;
 if(cloud){const{data:r}=await db.from('terminal_reports').select('data').eq('terminal',k.t).lt('report_date',k.date).order('report_date',{ascending:false}).limit(1);old=r?.[0]?.data}
 else{const p=Object.keys(localStorage).filter(x=>x.startsWith(`tdr2:${k.t}:`)&&x<lsKey(k)).sort().pop();if(p)old=JSON.parse(localStorage.getItem(p)).data}
 if(k!==key)return;if(!old)return status('Tiada report sebelum');d=carry({...blank(),...old});$('#carry').hidden=true;render();changed()}
async function go(t){if(timer)save();term=t;step=0;await load()}
document.addEventListener('input',e=>{const p=e.target.dataset.p;if(p){set(p,e.target.value);changed()}});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset;
 if(a.term)return go(a.term);if(a.step){step=+a.step;$('#preview').hidden=true;return render()}
 if(a.chip){const v=get(a.chip);set(a.chip,'multi'in a?(v?.includes(a.v)?v.filter(x=>x!==a.v):[...(v||[]),a.v].sort()):v===a.v?'':a.v)}
 else if(a.now)set(a.now,new Date().toTimeString().slice(0,5).replace(':','')+'hrs');
 else if(a.add){const l=get(a.add)??[];l.push(a.add.startsWith('extra')?'':a.add==='jetty'?{type:'Pipeline'}:{});set(a.add,l)}
 else if(a.del)get(a.del).splice(+a.i,1);
 else return;render();changed()});
$('#next').onclick=()=>{if(!ready)return;if(step<STEPS[term].length-1){step++;render();scrollTo(0,0);return}
 $('#warn').textContent=checks(term,d).join('\n');$('#text').textContent=report(term,key.date,d);$('#preview').hidden=false;$('#preview').scrollIntoView()};
$('#copy').onclick=()=>navigator.clipboard.writeText($('#text').textContent).then(()=>status('Disalin'),()=>status('Tak boleh copy'));
$('#share').onclick=()=>open('https://wa.me/?text='+encodeURIComponent($('#text').textContent),'_blank');
$('#carry').onclick=previous;$('#date').onchange=()=>go(term);
addEventListener('online',()=>ready&&save());
const t=new Date();$('#date').value=new Date(t-t.getTimezoneOffset()*6e4).toISOString().slice(0,10);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js');
async function start(){$('#auth').hidden=true;$('#app').hidden=false;await load()}
if(!cloud)start();else{
 const{createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');db=createClient(U,K);
 $('#auth').onsubmit=async e=>{e.preventDefault();const c={email:$('#email').value,password:$('#pass').value},up=e.submitter.value==='up';
  const{data,error}=up?await db.auth.signUp(c):await db.auth.signInWithPassword(c);
  if(error||!data.session)return $('#msg').textContent=error?.message||'Sahkan email dulu, kemudian log in.';user=data.user;start()};
 $('#out').hidden=false;$('#out').onclick=async()=>{await db.auth.signOut();location.reload()};
 const{data:{session}}=await db.auth.getSession();if(session){user=session.user;start()}else $('#auth').hidden=false}
