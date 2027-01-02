export const STEPS={T1:['NC','Movement','Maintenance'],T2:['Movement','Maintenance','Jetty'],T3:['Movement','Maintenance']};
const T1N=['TK-5100A','TK-5100B','TK-5100C','TK-5100D'],XF=['TK-A','TK-B','TK-C','TK-D','2TK-E','2TK-F','2TK-G','2TK-H'],PUMPS=['2P-5101E','2P-5101F','2P-5101G','2P-5101H'];
// Fixed movement forms, in report order
export const SLOTS={
 feed:{title:'Naphtha send out feed',from:T1N,to:[...T1N,'NC-1','NC-2'],via:PUMPS},
 rpg:{title:'RPG rundown',to:['TK-5140B'],none:true},
 pipe:{title:'Pipeline transfer to Wilmar',from:['TK-5140B'],to:['TK-1501','TK-1502','TK-1802'],toLabel:'To Wilmar'},
 xfer:{title:'Naphtha transfer',from:XF,to:XF,more:'+ Another transfer'},
 c9:{title:'C9 pump back',from:['TK-5140A'],to:['NC-1','NC-2'],via:['P-5142']}};
export const FORMS={T1:['feed','rpg','pipe','xfer','c9'],T2:[],T3:['xfer']};
export const LIGHTS=['BZ','TL','TBA','C5'];
export const TANKERS={syn:'BD Synthomer',tg:'BD Top Glove',tl:'TL'};
export const blank=()=>({nc1:{},nc2:{},c2:{to:'NC2'},c3:{to:'TPP'},eq:{},bd:{},lt:{},tk:{},feed:[{}],rpg:[{}],pipe:[{}],xfer:[{}],c9:[{}],mov:[],jetty:[],work:[],extra:{}});
const j=a=>(a||[]).join('/'),and=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const hr=v=>{v=String(v??'').trim();return/^\d{1,2}[:.]?\d{2}$/.test(v)?v.replace(/\D/g,'').padStart(4,'0')+'hrs':v};
// TK-5100A + TK-5100B -> TK-5100A+B ; Wilmar TK-1501 + TK-1502 -> TK-1501, 1502
export function tanks(m,f){const sep=f==='to'&&m._k==='pipe'?', ':'+';let last='';const a=(m[f]||[]).map(v=>{const p=/^\D+$|^2?TK-\d*(?=[A-Z]$)/.exec(v)?.[0]===v?'':(/^(2?TK-\d*)[A-Z]$/.exec(v)?.[1]??/^TK-(?=\d+$)/.exec(v)?.[0]??'');const s=p&&p===last?v.slice(p.length):v;last=p;return s});
 return[a.join(sep),(m[f+'X']||'').trim()].filter(Boolean).join(sep)}
export function times(m){const[s,e,r,c]=['start','stop','resume','etc'].map(k=>hr(m[k]));let o='';if(s)o+=` start at ${s}`;if(e)o+=`${s?' &':''} stop at ${e}`;if(r)o+=`${e?' and':''} resume at ${r}`;if(c)o+=`, ETC : ${c}`;return o}
export const running=m=>m.status==='i/p'||(!m.status&&!m.stop&&!m.resume);
const ongoing=m=>m.status==='i/p'||(!m.status&&(!m.stop||!!m.resume));
const tail=m=>times(m)+(m.status==='Done'?' Done':running(m)?`${m.start||m.etc?',':''} i/p`:'');
export const touched=m=>Object.entries(m).some(([k,v])=>k!=='type'&&(Array.isArray(v)?v.length:String(v??'').trim()));
const XNIL='Naphtha transfer : Nil';
export function slot(k,m){m={...m,_k:k};if(m.status==='NIL')return k==='xfer'?XNIL:'';if(m.status==='No movement')return'RPG no movement';
 const f=tanks(m,'from'),t=tanks(m,'to'),v=tanks(m,'via');if(!f&&!t)return'';const F=f?` from ${f}`:'',T=t?` to ${t}`:'',V=v?` via ${v}`:'';
 return{feed:`Naphtha s/out feed${F}${T}${V}`,rpg:`RPG rundown into ${t}`,pipe:`Pipeline transfer RPG${F} to Wilmar${t?' '+t:''}`,xfer:`Naphtha transfer${F}${T}`,c9:`C9 pump back${F}${T}${V}`}[k]+tail(m)}
export function brief(k,m){if(m.status==='NIL')return k==='xfer'?'Nil':'NIL (not in report)';if(m.status==='No movement')return'No movement';const x={...m,_k:k},s=[tanks(x,'from'),tanks(x,'to')].filter(Boolean).join(' → ');return s?s+' ·'+tail(m).replace(/^,/,''):touched(m)?'No tank selected':''}
export function move(m){const{type='Transfer',product:p='',from:f='',to:t='',via:v=''}=m;if(!f&&!t)return'';const V=v?` via ${v}`:'',F=f?` from ${f}`:'',T=t?` to ${t}`:'';
 const s={'Transfer':`${p} transfer${F}${T}${V}`,'S/out feed':`${p} s/out feed${F}${T}${V}`,'Rundown':`${p} rundown into ${t||f}`,'Pipeline':`${p} pipeline transfer${F}${T}${V}`,'Pump back':`${p} pump back${F}${T}${V}`,'Circulation':`${p} circulation on ${f||t}`}[type];return s.trim()+tail(m)}
// T2 lines, shared by the report and the section summaries
export function t2(d){const c=d.c2,g=d.c3,q=d.eq,on=(n,a)=>a?.length?`${n}${j(a)} on duty.`:'';const pk=[q.pk?.length&&'PK301'+j(q.pk),q.p01?.length&&'P01'+j(q.p01)].filter(Boolean).join(' & ');
 return{c2:(c.pump||c.flow)?`C2 sendout to ${c.to}${c.pump?' via '+c.pump:''}${c.flow?`, flow ${c.flow}mt/hr`:''}.${tail(c)}`:'',
  vap:[d.e102&&`C2 vapor E-102 : ${d.e102} kg/h`,d.e102nb&&`${d.e102?'':'C2 vapor '}E-102NB : ${d.e102nb} kg/h`].filter(Boolean).join(', '),
  pk:pk&&pk+' on duty.',vret:d.vret?`C2 vapour return ${d.vret}mt/hrs`:'',k101:on('K-101',q.k101),
  c3:(g.pump||g.flow)?`C3 Blending with Utility to ${g.to}${g.pump?' via '+g.pump:''}.${g.flow?` flow ${g.flow}mt/hrs`:''}${tail(g)}`:'',
  k201:q.k201?.length?`K-201${j(q.k201)} on ${q.max?.length?'max load':'duty'}.`:'',p401:on('P-401',q.p401)}}
export function report(term,date,d){const[y,m,day]=date.split('-'),dt=[day,m,y].join(term==='T2'?'.':'/'),x=k=>(d.extra[k]||[]).map(s=>s.trim()).filter(Boolean),b=a=>a.filter(Boolean).map(s=>'• '+s);
 const work=d.work.filter(w=>w.desc?.trim()).map(w=>{const s=`${w.who?w.who+(term==='T2'?' - ':'- '):''}${w.desc.trim()}${w.status?' - '+w.status:''}`;return term==='T2'?'• '+s:s}).concat(term==='T2'?b(x('Maintenance')):x('Maintenance'));
 const out=[`*Terminal ${term[1]}*`,term==='T2'?`Date: ${dt}`:`\nDate : ${dt}`];const sec=(h,l,gap=true)=>{if(l.length)out.push((gap?'\n':'')+h+(gap&&term!=='T2'?'\n':''),...l)};
 // Nil only when there is no real transfer next to it
 const mv=[...FORMS[term].flatMap(k=>{const l=d[k].map(m=>slot(k,m)).filter(Boolean),r=l.filter(s=>s!==XNIL);return r.length?r:l.slice(0,1)}),...d.mov.map(move)];
 if(term==='T1'){for(const[n,k]of[['NC-1','nc1'],['NC-2','nc2']]){const c=d[k];if(!c.pump&&!c.suction&&!c.header&&!c.amp)continue;out.push(`*${n}*`);if(c.pump)out.push(`${c.pump} (Feed pump)`);if(c.suction)out.push(`• Suction : ${c.suction} kg/cm²`);if(c.header)out.push(`• Header : ${c.header} kg/cm²`);if(c.amp)out.push(`• Amp : ${c.amp}A`)}out.push(...b(x('NC')));sec('*Chemical movement*',b([...mv,...x('Movement')]))}
 if(term==='T2'){const l=t2(d);sec('*Chemical movement* :',b([l.c2,l.vap,l.pk,l.vret,l.k101,l.c3,l.k201,l.p401,...mv,...x('Movement')]))}
 if(term==='T3'){const no=LIGHTS.filter(k=>d.lt[k]==='No movement'),bd=bdText(d);
  sec('*CHEMICAL MOVEMENT*',b([...mv,no.length&&`${and(no)} no movement.`,...LIGHTS.filter(k=>d.lt[k]==='Rundown i/p').map(k=>`${k} rundown i/p`),bd&&'BD '+bd,d.tk.syn&&`BD tanker Synthomer : ${tanker(d,'syn')}`,d.tk.tg&&`BD Top Glove : ${tanker(d,'tg')}`,d.tk.tl&&`TL Tanker : ${tanker(d,'tl')}`,...x('Movement')]))}
 sec(term==='T2'?'*MAINTENANCE /CONTRACTOR ACTIVITY:*':'*Maintenance/Instrument/Contractors Activity*',work,term!=='T2');
 if(term==='T2')sec('*Jetty/ OSBL*',b([...d.jetty.map(move),...x('Jetty')]),false);
 return out.join('\n')}
const mt=(d,k)=>String(d.tk[k+'Mt']??'').trim(),counted=v=>v&&v!=='nil';
// Tanker count with its total, e.g. 2 (58.048MT)
export const tanker=(d,k)=>{const n=d.tk[k];return counted(n)&&mt(d,k)?`${n} (${mt(d,k)}MT)`:n};
export const bdText=d=>[d.bd.run?.length&&`rundown ${j(d.bd.run)}`,d.bd.circ?.length&&`circulation on ${j(d.bd.circ)}`].filter(Boolean).join(', ');
export function checks(term,d){const w=[];if(term==='T1')for(const[k,n]of[['nc1','NC-1'],['nc2','NC-2']]){const c=d[k];if((c.pump||c.suction||c.header||c.amp)&&!(c.pump&&c.suction&&c.header&&c.amp))w.push(`${n}: pump or readings incomplete`)}
 for(const k of FORMS[term])for(const m of d[k])if(!slot(k,m)&&m.status!=='NIL'&&touched(m))w.push(`${SLOTS[k].title}: no tank selected, so it is not in the report`);
 for(const m of[...d.mov,...(term==='T2'?d.jetty:[])])if(!move(m))w.push('A movement has no tank, so it is not in the report');
 if(term==='T3')for(const k in TANKERS)if(mt(d,k)&&!counted(d.tk[k]))w.push(`${TANKERS[k]}: MT is filled but there is no tanker count, so it is not in the report`);
 if(d.work.some(x=>x.who?.trim()&&!x.desc?.trim()))w.push('A maintenance entry has no work description, so it is not in the report');return w}
// Empties one section of the form. Returns false when it was empty already
const PARTS={vap:['e102','e102nb'],e1:['eq.pk','eq.p01','eq.k101','vret'],e2:['eq.k201','eq.max','eq.p401']};
const filled=v=>JSON.stringify(v,(k,x)=>x===''||(Array.isArray(x)&&!x.length)?undefined:x);
export function reset(d,id,step){const b=blank();let was=false;
 for(const p of id==='extra'?['extra.'+step]:PARTS[id]??[id]){const[k,sub]=p.split('.'),o=sub?d[k]:d,e=sub?b[k]:b,f=sub??k;
  was||=filled(o[f])!==filled(e[f]);if(f in e)o[f]=e[f];else delete o[f]}
 return was}
// Brings a saved report (including ones made with the previous version) to the current shape
export function upgrade(term,old){const o=structuredClone(old||{}),d={...blank(),...o};
 for(const k of Object.keys(SLOTS))if(!d[k]?.length)d[k]=[{}];
 if(o.bd?.none){for(const k of o.bd.none)d.lt[k]??='No movement';delete d.bd.none}
 if(d.eq.max?.length)d.eq.max=['Yes'];
 if(term!=='T2')d.mov=d.mov.filter(m=>{if(!touched(m))return false;const p=(m.product||'').trim(),ty=m.type||'Transfer';
  const k={'S/out feed':p==='Naphtha'&&'feed','Rundown':p==='RPG'&&'rpg','Pipeline':p==='RPG'&&'pipe','Pump back':p==='C9'&&'c9','Transfer':p==='Naphtha'&&'xfer'}[ty];
  if(!k||!FORMS[term].includes(k)||(k==='rpg'&&m.from)||(m.via&&!SLOTS[k].via))return true;
  const n={start:m.start,stop:m.stop,resume:m.resume,etc:m.etc,status:m.status};for(const f of['from','to','via'])if(m[f]){const v=k==='pipe'&&f==='to'?m[f].replace(/^wilmar\s*/i,''):m[f];if(SLOTS[k][f]?.includes(v))n[f]=[v];else n[f+'X']=v}
  if(d[k].length===1&&!touched(d[k][0]))d[k]=[n];else d[k].push(n);return false});
 return d}
const fresh=m=>{const n={...m,status:'i/p'};for(const k of['start','stop','resume','etc'])delete n[k];return n};
export function carry(term,old){const d=upgrade(term,old);for(const k of Object.keys(SLOTS)){d[k]=d[k].filter(m=>slot(k,m)&&m.status!=='No movement'&&ongoing(m)).map(fresh);if(!d[k].length)d[k]=[{}]}
 d.mov=d.mov.filter(m=>move(m)&&ongoing(m)).map(fresh);d.jetty=d.jetty.filter(m=>move(m)&&ongoing(m)).map(fresh);d.work=[];d.extra={};d.tk={};d.e102=d.e102nb=d.vret='';
 for(const k of['nc1','nc2'])d[k]=d[k].pump?{pump:d[k].pump}:{};for(const k of['c2','c3']){const c=d[k];d[k]=ongoing(c)?{to:c.to,pump:c.pump}:{to:c.to}}return d}
