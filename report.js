export const STEPS={T1:['NC','Movement','Maintenance'],T2:['Movement','Maintenance','Jetty'],T3:['Movement','Maintenance']};
export const blank=()=>({nc1:{},nc2:{},c2:{to:'NC2'},c3:{to:'TPP'},eq:{},bd:{},tk:{},mov:[],jetty:[],work:[],extra:{}});
const j=a=>(a||[]).join('/');
export function times(m){let s='';if(m.start)s+=` start at ${m.start}`;if(m.stop)s+=`${m.start?' &':''} stop at ${m.stop}`;if(m.resume)s+=`${m.stop?' and':''} resume at ${m.resume}`;if(m.etc)s+=`, ETC : ${m.etc}`;return s}
export const running=m=>m.status==='i/p'||(!m.status&&!m.stop&&!m.resume);
const tail=m=>times(m)+(m.status==='Done'?' Done':running(m)?`${m.start||m.etc?',':''} i/p`:'');
export function move(m){const{type='Transfer',product:p='',from:f='',to:t='',via:v=''}=m;if(!f&&!t)return'';const V=v?` via ${v}`:'',F=f?` from ${f}`:'',T=t?` to ${t}`:'';
 const s={'Transfer':`${p} transfer${F}${T}${V}`,'S/out feed':`${p} s/out feed${F}${T}${V}`,'Rundown':`${p} rundown into ${t||f}`,'Pipeline':`${p} pipeline transfer${F}${T}${V}`,'Pump back':`${p} pump back${F}${T}${V}`,'Circulation':`${p} circulation on ${f||t}`}[type];return s.trim()+tail(m)}
export function report(term,date,d){const[y,m,day]=date.split('-'),dt=[day,m,y].join(term==='T2'?'.':'/'),x=k=>(d.extra[k]||[]).map(s=>s.trim()).filter(Boolean),b=a=>a.filter(Boolean).map(s=>'• '+s);
 const work=d.work.filter(w=>w.desc).map(w=>{const s=`${w.who?w.who+(term==='T2'?' - ':'- '):''}${w.desc}${w.status?' - '+w.status:''}`;return term==='T2'?'• '+s:s}).concat(term==='T2'?b(x('Maintenance')):x('Maintenance'));
 const out=[`*Terminal ${term[1]}*`,term==='T2'?`Date: ${dt}`:`\nDate : ${dt}`];const sec=(h,l,gap=true)=>{if(l.length)out.push((gap?'\n':'')+h+(gap&&term!=='T2'?'\n':''),...l)};
 let mv=d.mov.map(move);
 if(term==='T1'){for(const[n,k]of[['NC-1','nc1'],['NC-2','nc2']]){const c=d[k];if(!c.pump&&!c.suction&&!c.header&&!c.amp)continue;out.push(`*${n}*`);if(c.pump)out.push(`${c.pump} (Feed pump)`);if(c.suction)out.push(`• Suction : ${c.suction} kg/cm²`);if(c.header)out.push(`• Header : ${c.header} kg/cm²`);if(c.amp)out.push(`• Amp : ${c.amp}A`)}out.push(...b(x('NC')));sec('*Chemical movement*',b([...mv,...x('Movement')]))}
 if(term==='T2'){const c=d.c2,g=d.c3,q=d.eq,on=(n,a)=>a?.length?`${n}${j(a)} on duty.`:'';
  const L=[(c.pump||c.flow)&&`C2 sendout to ${c.to}${c.pump?' via '+c.pump:''}${c.flow?`, flow ${c.flow}mt/hr`:''}.${tail(c)}`,
   [d.e102&&`C2 vapor E-102 : ${d.e102} kg/h`,d.e102nb&&`E-102NB : ${d.e102nb} kg/h`].filter(Boolean).join(', '),
   [q.pk?.length&&'PK301'+j(q.pk),q.p01?.length&&'P0'+'1'+j(q.p01)].filter(Boolean).join(' & ').replace(/(.+)/,'$1 on duty.'),
   d.vret&&`C2 vapour return ${d.vret}mt/hrs`,on('K-101',q.k101),
   (g.pump||g.flow)&&`C3 Blending with Utility to ${g.to}${g.pump?' via '+g.pump:''}.${g.flow?` flow ${g.flow}mt/hrs`:''}${tail(g)}`,
   q.k201?.length&&`K-201${j(q.k201)} on ${q.max?.length?'max load':'duty'}.`,on('P-401',q.p401),...mv,...x('Movement')];
  sec('*Chemical movement* :',b(L))}
 if(term==='T3'){const n=d.bd.none||[],bd=[d.bd.run?.length&&`rundown ${j(d.bd.run)}`,d.bd.circ?.length&&`circulation on ${j(d.bd.circ)}`].filter(Boolean).join(',');
  sec('*CHEMICAL MOVEMENT*',b([...mv,n.length&&`${n.join(', ')} no movement .`,bd&&'BD '+bd,d.tk.syn&&`BD tanker Synthomer : ${d.tk.syn}`,d.tk.tg&&`BD Top Glove : ${d.tk.tg}`,d.tk.tl&&`TL Tanker : ${d.tk.tl}`,...x('Movement')]))}
 sec(term==='T2'?'*MAINTENANCE /CONTRACTOR ACTIVITY:*':'*Maintenance/Instrument/Contractors Activity*',work,term!=='T2');
 if(term==='T2')sec('*Jetty/ OSBL*',b([...d.jetty.map(move),...x('Jetty')]),false);
 return out.join('\n')}
export function checks(term,d){const w=[];if(term==='T1')for(const k of['nc1','nc2']){const c=d[k];if(c.pump&&!(c.suction&&c.header&&c.amp))w.push(`${k.toUpperCase()}: bacaan belum lengkap`)}
 [...d.mov,...d.jetty].forEach((m,i)=>{if(!m.from&&!m.to)w.push(`Movement ${i+1}: tiada tank (tak dimasukkan)`)});return w}
export function carry(old){const d={...blank(),...structuredClone(old)};d.mov=d.mov.filter(running);d.jetty=d.jetty.filter(running);d.work=[];d.extra={};d.tk={};d.e102=d.e102nb=d.vret='';for(const k of['nc1','nc2'])d[k]={pump:d[k].pump};delete d.c2.flow;delete d.c3.flow;return d}
