'use strict';
const L=HFLogic,{iso,addD,diff,monthDay,nextMonth,keyOf,classify,urgencyFor,parseQ,forecast,goal,alerts,SETTLE,num}=L;
const $=s=>document.querySelector(s),p2=n=>String(n).padStart(2,'0');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TODAY=()=>iso(new Date());
const ils=n=>`<bdi>${n<0?'-':''}₪${Math.abs(+n||0).toLocaleString('he-IL',{maximumFractionDigits:0})}</bdi>`;
const ils2=n=>`<bdi>${n<0?'-':''}₪${Math.abs(+n||0).toLocaleString('he-IL',{maximumFractionDigits:2})}</bdi>`;
const MON=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const mLabel=m=>MON[+m.slice(5)-1]+' '+m.slice(0,4);
const fmtD=d=>d?d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(2,4):'';
const shiftM=(m,n)=>{const d=new Date(+m.slice(0,4),+m.slice(5,7)-1+n,1);return d.getFullYear()+'-'+p2(d.getMonth()+1)};
const sum=(a,f=x=>x.amt)=>a.reduce((s,x)=>s+(+f(x)||0),0);
const hash=s=>{let h=5381;for(const c of s)h=((h<<5)+h+c.charCodeAt(0))|0;return (h>>>0).toString(36)};
const UL={urgent:'דחוף',deferrable:'סובל דחייה',waste:'מיותר / טעות'},UC={urgent:'u',deferrable:'d',waste:'w'};
const VIA={bank:'בנק',card:'אשראי',cash:'מזומן',check:'צ׳ק'};

const cfg=window.HF,sb=supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const TABLES=['tx','rules','recurring','checks','events','kid_deposits','funds','claims'];
const T=Object.fromEntries(TABLES.map(t=>[t,[]]));let SET={},ME=null,view=location.hash.slice(1)||'overview',month=TODAY().slice(0,7),flt={q:'',cat:''};
const st=()=>({settings:SET,tx:T.tx,rules:T.rules,recurring:T.recurring,checks:T.checks,events:T.events,claims:T.claims,acks:SET.acks||{}});

/* ---------- data ---------- */
async function fetchAll(t){let out=[],from=0;for(;;){const {data,error}=await sb.from(t).select('*').range(from,from+999);if(error)throw error;out=out.concat(data);if(data.length<1000)break;from+=1000}return out}
async function load(t){T[t]=await fetchAll(t);if(t==='tx')T.tx.sort((a,b)=>b.date.localeCompare(a.date))}
async function loadSettings(){const {data}=await sb.from('settings').select('data').eq('id',1).single();SET=data?.data||{}}
async function ins(t,o){const {data,error}=await sb.from(t).insert(o).select();if(error)return toast('שגיאה: '+error.message);return data}
async function upd(t,id,o){const {error}=await sb.from(t).update(o).eq('id',id);if(error)toast('שגיאה: '+error.message)}
async function del(t,id){const {error}=await sb.from(t).delete().eq('id',id);if(error)toast('שגיאה: '+error.message)}
async function saveSet(p){SET={...SET,...p};const {error}=await sb.from('settings').update({data:SET,updated_at:new Date().toISOString()}).eq('id',1);if(error)toast('שגיאה: '+error.message);render()}
let rt=null;function live(){sb.channel('hf').on('postgres_changes',{event:'*',schema:'public'},async p=>{clearTimeout(rt);rt=setTimeout(async()=>{const t=p.table;if(t==='settings')await loadSettings();else if(T[t])await load(t);render()},300)}).subscribe()}

/* ---------- ui helpers ---------- */
let rq=0;function render(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;draw()})}
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',3000)}
function modal(h){$('#mod').innerHTML=`<div class="sheet">${h}</div>`;$('#mod').classList.add('open')}
function closeM(){$('#mod').classList.remove('open');$('#mod').innerHTML=''}
$('#mod').addEventListener('click',e=>{if(e.target.id==='mod')closeM()});
function ask(msg,yes='כן'){return new Promise(r=>{modal(`<p>${esc(msg)}</p><div class=row><button class=btn id=ay>${yes}</button><button class="btn g" id=an>ביטול</button></div>`);$('#ay').onclick=()=>{closeM();r(true)};$('#an').onclick=()=>{closeM();r(false)}})}
const O=a=>a.map(x=>Array.isArray(x)?x:[x,x]);
const catO=()=>O((SET.cats||[]).filter(c=>!(SET.cats_off||[]).includes(c))),urgO=()=>[['','—'],...Object.entries(UL)];
function form(title,F,v,onSave,onDel,extra=''){
 modal(`<h3>${esc(title)}</h3>${F.map(f=>`<label class=fl>${esc(f.l)}${f.t==='select'?`<select id="f_${f.k}">${f.o.map(([a,b])=>`<option value="${esc(a)}" ${String(v[f.k]??'')===String(a)?'selected':''}>${esc(b)}</option>`).join('')}</select>`:f.t==='area'?`<textarea id="f_${f.k}" rows=3>${esc(v[f.k]??'')}</textarea>`:f.t==='check'?`<input id="f_${f.k}" type=checkbox ${v[f.k]?'checked':''} style="width:20px;height:20px">`:`<input id="f_${f.k}" type="${f.t==='date'?'date':'text'}" ${f.t==='number'?'inputmode=decimal':''} value="${esc(v[f.k]??'')}">`}</label>`).join('')}${extra}<div class=row><button class=btn id=fs>שמירה</button>${onDel?'<button class="btn r" id=fd>מחיקה</button>':''}<button class="btn g" id=fc>סגירה</button></div>`);
 $('#fc').onclick=closeM;
 $('#fs').onclick=async()=>{const o={};for(const f of F){const el=$('#f_'+f.k);let x=f.t==='check'?el.checked:el.value;if(f.t==='number'){x=String(x).trim()===''?null:parseFloat(String(x).replace(',','.'));if(x!==null&&isNaN(x))x=null}else if(f.t==='date'&&x==='')x=null;o[f.k]=x}await onSave(o)};
 if(onDel)$('#fd').onclick=async()=>{if(await ask('למחוק?','מחיקה'))await onDel()}}
const ICON={overview:'<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',tx:'<path d="M4 6h16M4 12h16M4 18h10"/>',queue:'<path d="M5 12l5 5L20 7"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',more:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'};
const monthTx=m=>T.tx.filter(t=>t.date.slice(0,7)===m);
const mnav=()=>`<div class=mn><button data-act=mprev>›</button><span>${mLabel(month)}</span><button data-act=mnext>‹</button></div>`;
const kpi=(l,v,c='',sub='')=>`<div class=kpi><small>${l}</small><b class="${c}">${v}</b>${sub?`<br><em>${sub}</em>`:''}</div>`;
const alertsHTML=(list,max)=>list.slice(0,max).map(a=>`<div class="al ${a.level}"><div><b>${esc(a.title)}</b><small>${esc(a.body)}</small>${alertActs(a)}</div></div>`).join('');
function alertActs(a){const r=a.ref;if(!r)return'';
 if(r.type==='event')return `<div class=acts><button class="btn s ok" data-act=evdone data-id="${r.id}">טופל</button><button class="btn s g" data-act=evedit data-id="${r.id}">עריכה</button></div>`;
 if(r.type==='price')return `<div class=acts><button class="btn s" data-act=priceupd data-id="${r.rec}|${r.amt}|${r.tx}">עדכן קבוע ל-${r.amt}</button><button class="btn s g" data-act=ack data-id="p_${r.tx}">בדקתי</button></div>`;
 if(r.type==='queue')return `<div class=acts><button class="btn s" data-act=go data-id=queue>לתור</button></div>`;if(r.type==='benefit')return `<div class=acts><button class="btn s ok" data-act=bendone data-id="${r.id}">טופל</button><button class="btn s g" data-act=recedit data-id="${r.id}">עריכה</button></div>`;return''}
/* ---------- views ---------- */
const V={};
V.overview=()=>{const s=st(),td=TODAY(),al=alerts(s,td),fc=forecast(s,td),g=goal(s,td),mt=monthTx(month);
 const inc=sum(mt.filter(t=>t.kind==='income')),ex=sum(mt.filter(t=>t.kind==='expense'));
 const bySt={urgent:0,deferrable:0,waste:0,none:0};mt.filter(t=>t.kind==='expense').forEach(t=>bySt[t.urgency||'none']+=+t.amt);
 const cats={};mt.filter(t=>t.kind==='expense').forEach(t=>{const c=t.cat||'ללא קטגוריה';cats[c]=(cats[c]||0)+ +t.amt});
 const cl=Object.entries(cats).sort((a,b)=>b[1]-a[1]),mx=cl[0]?.[1]||1;
 const next=fc?fc.series.filter(x=>x.items.length&&x.date<=addD(td,7)):[];
 return `${alertsHTML(al,4)}${al.length>4?`<button class="btn s g" data-act=go data-id=alerts>כל ההתראות (${al.length})</button>`:''}
 <div class=kpis style="margin-top:8px">${fc?kpi('יתרת עו״ש (צפי להיום)',ils(fc.start),fc.start<fc.floor?'bad':'',`נכון לקובץ מ-${fmtD(fc.anchorDate)}`):kpi('יתרת עו״ש','—','','העלו פירוט עו״ש או הזינו יתרה')}
 ${g?kpi('נשאר לפני ההעברה',ils(g.bal),g.quiet?'':g.gap?'bad':'ok',`ב-${fmtD(g.on)} · יעד ${ils(g.lo)}-${ils(g.hi)}${g.gap?' · חסר '+ils(g.gap):''}<br>${g.quiet?'נכנסו '+ils(g.got):'נכנסו '+ils(g.got)+' מתוך '+ils(g.want)}`):kpi('נשאר לפני ההעברה','—','','אחרי העלאת פירוט עו״ש')}
 ${fc?kpi('הנמוך הצפוי ב-45 יום',ils(fc.min.bal),fc.below?'bad':'ok',`${fmtD(fc.min.date)} · רצפה ${ils(fc.floor)}`):kpi('רצפה',ils(num(SET.floor)))}
 ${kpi('הכנסות '+MON[+month.slice(5)-1],ils(inc),'ok')}${kpi('הוצאות '+MON[+month.slice(5)-1],ils(ex))}</div>
 ${mnav()}
 ${fc?`<h2>צפי יתרה ל-45 יום</h2><div class=card>${chart(fc)}<div class=legend><span><i style="background:var(--pr)"></i>יתרה צפויה</span><span><i style="background:var(--bad)"></i>רצפה</span>${fc.cardKnown?'':'<span>⚠ חיוב האשראי הבא לא נכלל (אין פירוט אשראי)</span>'}</div></div>`:''}
 ${next.length?`<h2>ב-7 הימים הקרובים</h2><div class=card>${next.map(x=>x.items.map(i=>`<div class=tr><div class=mid><b>${esc(i.l)}</b><small>${fmtD(x.date)}</small></div><div class="amt ${i.x>0?'inc':''}">${ils(i.x)}</div></div>`).join('')).join('')}</div>`:''}
 <h2>דחיפות הוצאות החודש</h2><div class=card>${ex?`<div class=bar style="height:12px">${['urgent','deferrable','waste','none'].map(k=>`<i style="width:${bySt[k]/ex*100}%;background:${{urgent:'var(--ok)',deferrable:'var(--wa)',waste:'var(--bad)',none:'var(--ln)'}[k]}"></i>`).join('')}</div>
 <div class=legend><span><i style="background:var(--ok)"></i>דחוף ${ils(bySt.urgent)}</span><span><i style="background:var(--wa)"></i>סובל דחייה ${ils(bySt.deferrable)}</span><span><i style="background:var(--bad)"></i>מיותר ${ils(bySt.waste)}</span><span><i style="background:var(--ln)"></i>לא סווג ${ils(bySt.none)}</span></div>`:'<small>אין הוצאות בחודש הזה</small>'}</div>
 <h2>לפי קטגוריה</h2><div class=card>${cl.map(([c,v])=>`<div class=tr style="display:block"><div style="display:flex;justify-content:space-between"><span>${esc(c)}</span><b>${ils(v)}</b></div><div class=bar><i style="width:${v/mx*100}%;background:var(--ac)"></i></div></div>`).join('')||'<small>ריק</small>'}</div>`};
function chart(fc){const W=320,H=110,s=fc.series,vals=s.map(x=>x.bal).concat(fc.floor),mn=Math.min(...vals),mxv=Math.max(...vals),r=mxv-mn||1,X=i=>8+i*(W-16)/(s.length-1),Y=v=>8+(1-(v-mn)/r)*(H-24);
 const pts=s.map((x,i)=>`${X(i)},${Y(x.bal)}`).join(' '),mi=s.findIndex(x=>x.date===fc.min.date);
 return `<svg class=chart viewBox="0 0 ${W} ${H}"><line x1=8 x2=${W-8} y1=${Y(fc.floor)} y2=${Y(fc.floor)} stroke="var(--bad)" stroke-dasharray="4 3"/><polyline points="${pts}" fill="none" stroke="var(--pr)" stroke-width="2"/><circle cx=${X(mi)} cy=${Y(fc.min.bal)} r=4 fill="${fc.below?'var(--bad)':'var(--pr)'}"/><text x=8 y=${H-3} font-size=10 fill="var(--mu)">${fmtD(s[0].date)}</text><text x=${W-8} y=${H-3} font-size=10 text-anchor=end fill="var(--mu)">${fmtD(s[s.length-1].date)}</text></svg>`}

const txRow=t=>{const inc=t.kind==='income',mut=t.kind==='settle'||t.kind==='xfer';
 return `<div class=tr data-act=txedit data-id="${t.id}"><div class=mid><b>${esc(t.descr)}${t.kind==='settle'?'<span class=tag>חיוב כרטיס – לא נספר</span>':''}${t.urgency?`<span class="tag ${UC[t.urgency]}">${UL[t.urgency]}</span>`:t.kind==='expense'?'<span class="tag d" style="background:var(--bad2);color:var(--bad)">לסווג</span>':''}</b><small>${fmtD(t.date)} · ${esc(t.cat||(inc?'הכנסה':''))} · ${VIA[t.via]||''}</small></div><div class="amt ${inc?'inc':mut?'mu':''}">${inc?'+':mut?'':'-'}${ils2(t.amt)}</div></div>`};
V.tx=()=>{let l=monthTx(month);if(flt.q)l=l.filter(t=>(t.descr+(t.cat||'')).includes(flt.q));if(flt.cat)l=l.filter(t=>(t.cat||'')===flt.cat);
 let h='',d='';for(const t of l){if(t.date!==d){d=t.date;h+=`<div class=tr style="padding:6px 2px"><small>${fmtD(d)}</small></div>`}h+=txRow(t)}
 return `${mnav()}<div class=row style="margin-top:0"><input id=q placeholder="חיפוש" value="${esc(flt.q)}" style="flex:2"><select id=fc style="flex:1"><option value="">כל הקטגוריות</option>${catO().map(([a])=>`<option ${flt.cat===a?'selected':''}>${esc(a)}</option>`).join('')}</select></div>
 <div class=row><button class=btn data-act=quick>+ הוצאה/הכנסה ידנית</button><button class="btn g" data-act=go data-id=import>העלאת קובץ</button></div><div class=card>${h||'<small>אין תנועות בחודש הזה</small>'}</div>`};

V.queue=()=>{const pend=T.recurring.filter(r=>r.status==='pending'),ung=T.tx.filter(t=>t.kind==='expense'&&!t.urgency).slice(0,40),unc=T.tx.filter(t=>t.kind==='expense'&&!t.cat).slice(0,30);
 const tot=T.tx.filter(t=>t.kind==='expense'&&!t.urgency).length;
 return `<h2>חיובים חוזרים שזוהו (${pend.length})</h2>${pend.map(r=>`<div class=card><b>${esc(r.name)}</b> <span class=mu>${ils2(r.amt)} · בערך ביום ${r.day}</span><div class=acts><button class="btn s" data-act=recset data-id="${r.id}|active">קבוע</button><button class="btn s g" data-act=recset data-id="${r.id}|until">עד תאריך…</button><button class="btn s g" data-act=recset data-id="${r.id}|dismissed">לא קבוע</button></div></div>`).join('')||'<div class=card><small>אין</small></div>'}
 <h2>קטגוריה חסרה (${T.tx.filter(t=>t.kind==='expense'&&!t.cat).length})</h2>${unc.map(t=>`<div class=card><b>${esc(t.descr)}</b> <span class=mu>${ils2(t.amt)} · ${fmtD(t.date)}</span><div class=row><select data-cat="${t.id}"><option value="">בחר קטגוריה…</option>${catO().map(([a])=>`<option>${esc(a)}</option>`).join('')}</select></div></div>`).join('')||'<div class=card><small>אין</small></div>'}
 <h2>סיווג דחיפות (${tot})</h2><label class=fl style="display:flex;gap:8px;align-items:center"><input id=rem type=checkbox style="width:20px;height:20px"> זכור לעסק הזה (גם להבא)</label><div class=row><button class="btn g s" data-act=sugall>אשר את כל ההצעות</button></div>${ung.map(t=>{const sg=L.suggestUrgency(t,st());return `<div class=card><div style="display:flex;justify-content:space-between"><b>${esc(t.descr)}</b><b>${ils2(t.amt)}</b></div><small>${fmtD(t.date)} · ${esc(t.cat||'')}</small><div class=acts>${Object.entries(UL).map(([k,l])=>`<button class="btn s ${(sg||'')===k?'ok':'g'}" data-act=urg data-id="${t.id}|${k}">${(sg||'')===k?'הצעה: ':''}${l}</button>`).join('')}</div></div>`}).join('')||'<div class=card><small>הכול מסווג</small></div>'}`};

function agenda(){const s=st(),td=TODAY(),end=addD(td,75),out=[];
 for(const e of T.events){if(e.done)continue;const d=L.nextOcc(e,td);if(d<=end)out.push({d,t:e.title,k:'אירוע',id:e.id,ev:1,n:e.note})}
 for(const c of T.checks)if(c.status==='open'&&c.due<=end)out.push({d:c.due,t:'צ׳ק '+(c.payee||'')+(c.no?' '+c.no:''),k:'צ׳ק',x:-c.amt});
 for(const r of T.recurring)if(r.status==='active'&&(r.via||'bank')==='bank'){for(let m=td.slice(0,7);m<=end.slice(0,7);m=nextMonth(m)){const d=monthDay(m,r.day||1);if(d>=td&&d<=end)out.push({d,t:r.name,k:'קבוע',x:-r.amt})}}
 for(let m=td.slice(0,7);m<=end.slice(0,7);m=nextMonth(m)){
  [[SET.card_day||2,'חיוב כרטיסי אשראי','מערכת'],[SET.transfer_day||11,'העברה חודשית מהפרטי (משוערת)','מערכת'],[SET.upload_day||3,'להעלות פירוטי עו״ש ואשראי','תזכורת']].forEach(([day,t,k])=>{const d=monthDay(m,day);if(d>=td&&d<=end)out.push({d,t,k})})}
 return out.sort((a,b)=>a.d.localeCompare(b.d))}
V.cal=()=>{let d='';const rows=agenda().map(a=>{let h='';if(a.d!==d){d=a.d;const n=diff(d,TODAY());h=`<div class=tr style="padding:6px 2px"><small><b>${fmtD(d)}</b> · ${n===0?'היום':n===1?'מחר':'בעוד '+n+' ימים'}</small></div>`}
  return h+`<div class=tr ${a.ev?`data-act=evedit data-id="${a.id}"`:''}><div class=mid><b>${esc(a.t)}</b><small>${a.k}${a.n?' · '+esc(a.n):''}</small></div>${a.x?`<div class=amt>${ils(a.x)}</div>`:''}</div>`}).join('');
 return `<div class=row style="margin-top:0"><button class=btn data-act=evnew>+ אירוע / משימה</button></div><h2>יומן משותף – 75 הימים הקרובים</h2><div class=card>${rows||'<small>ריק</small>'}</div>`};
V.alerts=()=>`<h2>כל ההתראות</h2>${alertsHTML(alerts(st(),TODAY()),99)||'<div class=card>אין</div>'}`;

V.more=()=>`<div class=grid2>${[['import','העלאת קובץ','עו״ש, אשראי, אקסל'],['kid','ילדה','יעד 100,000 ₪'],['funds','קופות גמל','יתרות ושחרור'],['claims','החזרים','קבלות שמחכות'],['checks','צ׳קים','שכירות'],['recs','קבועות','ניהול חיובים חוזרים'],['rules','כללי מיון','מה האפליקציה למדה'],['settings','הגדרות','רצפה, קטגוריות, התראות']].map(([k,t,s])=>`<button class=mi data-act=go data-id=${k}><b>${t}</b><small>${s}</small></button>`).join('')}</div>`;

V.kid=()=>{const k=SET.kid||{},dep=sum(T.kid_deposits),bl=num(k.bl_monthly),tg=num(k.target);let body='';
 if(!k.birth)body='<div class=card><small>הזינו תאריך לידה בהגדרות הילדה כדי לחשב.</small></div>';else{
  const end=addD(k.birth,0).replace(/^(\d{4})/,y=>+y+18),n=Math.max(0,(+end.slice(0,4)-+TODAY().slice(0,4))*12+(+end.slice(5,7)-+TODAY().slice(5,7))),need=Math.max(0,tg-dep),own=n?Math.max(0,(need-bl*n)/n):0;
  let ret='';if(k.return_pct!==''&&k.return_pct!=null&&n){const r=Math.pow(1+num(k.return_pct)/100,1/12)-1,f=Math.pow(1+r,n),ann=r?(f-1)/r:n,pm=n?need/n:0;ret=`<div class=card><b>עם תשואה משוערת ${k.return_pct}% (ההנחה שלכם)</b><br>הפקדה כוללת של ${ils(pm)} בחודש → צפי צבירה ${ils(dep*f+pm*ann)}<br><small>הנחה, לא הבטחה.</small></div>`}
  body=`<div class=kpis>${kpi('מופקד עד היום',ils(dep))}${kpi('יעד הפקדות',ils(tg))}${kpi('חודשים עד גיל 18',n)}${kpi('להפקיד בחודש (שלכם)',bl?ils(own):'—','',bl?`אחרי ביטוח לאומי ${ils(bl)}/חודש`:'הזינו הפקדה חודשית של ביטוח לאומי')}</div><div class=card><div class=bar style="height:10px"><i style="width:${Math.min(100,tg?dep/tg*100:0)}%;background:var(--ac)"></i></div><small>${tg?Math.round(dep/tg*100):0}% מהיעד</small></div>${ret}`}
 return `<h2>${esc(k.name||'חיסכון לילדה')} <button class="btn s g" data-act=kidset>הגדרות</button></h2>${body}<div class=row><button class=btn data-act=kdep>+ הפקדה (כולל ביטוח לאומי)</button></div><h2>היסטוריה</h2><div class=card>${T.kid_deposits.sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<div class=tr data-act=kdep data-id="${x.id}"><div class=mid><b>${esc(x.src)}</b><small>${fmtD(x.date)}</small></div><div class="amt inc">${ils(x.amt)}</div></div>`).join('')||'<small>ריק. התחילו מדוח של מור.</small>'}</div>`};
V.funds=()=>{const net=f=>num(f.bal)*(1-num(f.tax_pct)/100),td=TODAY();return `<h2>קופות <button class="btn s" data-act=fundedit>+ קופה</button></h2><div class=kpis>${kpi('סה״כ צבור',ils(sum(T.funds,f=>f.bal)))}${kpi('נטו משוער',ils(sum(T.funds,net)),'','לפי אחוז מס שהזנתם')}</div>${T.funds.map(f=>`<div class=card data-act=fundedit data-id="${f.id}"><div style="display:flex;justify-content:space-between"><b>${esc(f.name)}</b><b>${ils(f.bal)}</b></div><small>${esc(f.provider||'')} · ${esc(f.owner||'')} · נכון ל-${fmtD(f.asof)}<br>${f.release_date?(f.release_date<=td?'ניתן למשיכה':'משתחררת ב-'+fmtD(f.release_date)):'תאריך שחרור לא הוזן'}</small></div>`).join('')}<small>מס/קנס במשיכה הוא הערכה שלכם. לאימות מול הקופה.</small>`};
V.claims=()=>{const S={todo:'לשלוח קבלה',sent:'נשלח – מחכה',received:'התקבל'};return `<h2>החזרים <button class="btn s" data-act=claimedit>+ החזר</button></h2>${['todo','sent','received'].map(s=>{const a=T.claims.filter(c=>c.state===s);return a.length?`<h2>${S[s]}</h2>${a.map(c=>`<div class=card><div style="display:flex;justify-content:space-between"><b>${esc(c.descr)}</b><b>${c.amt!=null?ils2(c.amt):'—'}</b></div><small>נפתח ${fmtD(c.opened)}${c.sent_on?' · נדרש '+fmtD(c.sent_on):''}</small><div class=acts>${s!=='received'?`<button class="btn s" data-act=claimnext data-id="${c.id}">${s==='todo'?'שלחתי ✓':'התקבל ✓'}</button>`:''}<button class="btn s g" data-act=claimedit data-id="${c.id}">עריכה</button></div></div>`).join('')}`:''}).join('')}<small>כשההעברה נכנסת בקובץ העו״ש, סמנו "התקבל".</small>`};
V.checks=()=>`<h2>פנקס צ׳קים <button class="btn s" data-act=chkedit>+ צ׳ק</button></h2><div class=card>${T.checks.sort((a,b)=>a.due.localeCompare(b.due)).map(c=>`<div class=tr data-act=chkedit data-id="${c.id}"><div class=mid><b>${esc(c.payee||'')} ${esc(c.no||'')}</b><small>${fmtD(c.due)} · ${c.status==='open'?'פתוח':'נפרע'}</small></div><div class=amt>${ils(c.amt)}</div></div>`).join('')||'<small>ריק</small>'}</div><small>צ׳ק שנפרע בקובץ העו״ש יסומן אוטומטית לפי מספר הצ׳ק.</small>`;
V.recs=()=>`<h2>חיובים חוזרים</h2><div class=card>${T.recurring.map(r=>`<div class=tr data-act=recedit data-id="${r.id}"><div class=mid><b>${esc(r.name)}</b><small>${{pending:'מחכה לאישור',active:'קבוע',ended:'הסתיים',dismissed:'לא קבוע'}[r.status]} · יום ${r.day}${r.end_date?' · עד '+fmtD(r.end_date):''}${r.benefit_until?' · הטבה עד '+fmtD(r.benefit_until):''}${r.note?'<br>'+esc(r.note):''}</small></div><div class=amt>${ils2(r.amt)}</div></div>`).join('')||'<small>יזוהו אחרי העלאת קבצים</small>'}</div>`;
V.rules=()=>`<h2>מלמדים את האפליקציה</h2><div class=card><small>כתבו במילים שלכם, למשל: &quot;מסעדות תמיד סובל דחייה&quot;, &quot;ארומה זה מסעדות וקפה&quot;, &quot;נטפליקס מיותר&quot;.</small><div class=row><button class=btn data-act=teach>הסבר לאפליקציה</button></div></div><h2>כללים שנלמדו</h2><div class=card>${T.rules.map(r=>`<div class=tr><div class=mid><b>${esc(r.pattern)}</b><small>${esc(r.cat||'')} · ${r.urgency?UL[r.urgency]:'דחיפות: לשאול'}</small></div><button class="btn s g" data-act=ruledel data-id="${r.id}">מחיקה</button></div>`).join('')||'<small>עדיין אין. כל תיקון שלכם יוצר כלל.</small>'}</div>`;
V.settings=()=>{const c=SET.cats||[];return `<h2>הגדרות</h2><div class=card><div class=grid2>
 <label class=fl>רצפת עו״ש ₪<input id=s_floor inputmode=numeric value="${num(SET.floor)}"></label><label class=fl>העברה חודשית משוערת ₪<input id=s_te inputmode=numeric value="${num(SET.transfer_est)}"></label>
 <label class=fl>יום כניסת ההעברה<input id=s_td inputmode=numeric value="${SET.transfer_day||11}"></label><label class=fl>יום חיוב אשראי<input id=s_cd inputmode=numeric value="${SET.card_day||2}"></label>
 <label class=fl>יום תזכורת להעלאה<input id=s_ud inputmode=numeric value="${SET.upload_day||3}"></label><label class=fl>כרטיסי אשראי (4 ספרות, מופרדים בפסיק)<input id=s_cards inputmode=numeric value="${(SET.cards||[]).join(', ')}"></label></div><div class=row><button class=btn data-act=saveset>שמירה</button></div></div>
 <h2>יתרת עו״ש (עוגן לצפי)</h2><div class=card><small>${SET.balance?`כרגע ${ils(SET.balance.amt)} נכון ל-${fmtD(SET.balance.date)}`:'לא הוגדר'} · מתעדכן לבד מקובץ עו״ש עם עמודת יתרה</small><div class=row><button class="btn g" data-act=setbal>הזנה ידנית</button></div></div>
 <h2>קטגוריות ודחיפות ברירת מחדל</h2><div class=card>${c.map(x=>`<div class=tr><div class=mid><b>${esc(x)}${(SET.cats_off||[]).includes(x)?' <span class=tag>כבויה</span>':''}</b></div><select data-ud="${esc(x)}" style="width:auto">${urgO().map(([k,l])=>`<option value="${k}" ${(SET.urgency_default||{})[x]===k?'selected':''}>${k?l:'לשאול'}</option>`).join('')}</select></div>`).join('')}<div class=row><button class="btn g" data-act=addcat>+ קטגוריה</button></div></div>
 <h2>זיהוי הכנסות (העברות מהחשבון הפרטי)</h2><div class=card><small>טקסט שמופיע בעו״ש בהעברה שנכנסת מכם: ${(SET.income_patterns||[]).map(esc).join(' · ')||'עוד לא הוגדר'}</small><div class=row><button class="btn g" data-act=addpat>+ טקסט</button></div></div>
 <h2>התראות ואפליקציה</h2><div class=card><div class=row><button class=btn data-act=pushon>הפעלת התראות במכשיר הזה</button><button class="btn g" data-act=install>התקנה למסך הבית</button><button class="btn g" data-act=backup>גיבוי: הורדת כל הנתונים</button><button class="btn g" data-act=logout>יציאה</button></div></div>`};

function draw(){const nav=[['overview','סקירה'],['tx','תנועות'],['queue','תור'],['cal','יומן'],['more','עוד']],s=st(),q=T.recurring.filter(r=>r.status==='pending').length+T.tx.filter(t=>t.kind==='expense'&&!t.urgency).length;
 const base=nav.find(n=>n[0]===view)?view:(['alerts'].includes(view)?'overview':'more');
 $('#who').textContent=ME?({alex:'Alex',sapir:'Sapir'}[ME]):'';
 const f=V[view]||V.overview;let h;try{h=f()}catch(e){h=`<div class="card bad">שגיאה: ${esc(e.message)}</div>`;console.error(e)}
 const y=scrollY;$('#app').innerHTML=(base==='more'&&view!=='more'?'<button class="btn s g" data-act=go data-id=more style="margin-bottom:4px">→ חזרה</button>':'')+h;scrollTo(0,y);
 $('#nav').innerHTML=nav.map(([k,l])=>`<button class="${k===base?'on':''}" data-act=go data-id=${k}><svg viewBox="0 0 24 24">${ICON[k==='cal'?'cal':k]}</svg>${l}${k==='queue'&&q?`<b>${q>99?'99+':q}</b>`:''}</button>`).join('')}
/* ---------- actions ---------- */
const go=v=>{view=v;history.replaceState(null,'','#'+v);scrollTo(0,0);render()};
async function addRule(pattern,cat,urgency){if(!pattern)return;await sb.from('rules').upsert({pattern,cat:cat||null,urgency:urgency||null},{onConflict:'pattern'});await load('rules')}
const A={
 go:e=>go(e.dataset.id),mprev:()=>{month=shiftM(month,-1);render()},mnext:()=>{month=shiftM(month,1);render()},
 ack:async e=>{const a={...(SET.acks||{}),[e.dataset.id]:1};await saveSet({acks:a})},
 quick:()=>form('הוספה ידנית',[{k:'t',l:'כמו "שופרסל 340". פלוס בהתחלה להכנסה'},{k:'via',l:'אמצעי',t:'select',o:[['card','אשראי'],['cash','מזומן'],['bank','בנק']]},{k:'date',l:'תאריך',t:'date'}],{via:'card',date:TODAY()},async o=>{
  const p=parseQ(o.t||'');if(!p.amt)return toast('חסר סכום');const c=p.kind==='expense'?classify(p.desc,st()):{cat:null,urgency:null},u=p.kind==='expense'?(c.urgency||(c.cat?urgencyFor(c.cat,p.desc,st()):null)):null;
  await ins('tx',{date:o.date||TODAY(),descr:p.desc||'ללא תיאור',amt:p.amt,kind:p.kind,cat:c.cat,urgency:u,urgency_auto:!!u,via:o.via,created_by:ME});await load('tx');closeM();toast('נשמר')}),
 txedit:e=>{const t=T.tx.find(x=>x.id===e.dataset.id);form('עריכת תנועה',[{k:'descr',l:'תיאור'},{k:'amt',l:'סכום',t:'number'},{k:'date',l:'תאריך',t:'date'},{k:'kind',l:'סוג',t:'select',o:[['expense','הוצאה'],['income','הכנסה'],['settle','חיוב כרטיס (לא נספר)'],['xfer','העברה (לא נספרת)']]},{k:'cat',l:'קטגוריה',t:'select',o:[['','—'],...catO()]},{k:'urgency',l:'דחיפות',t:'select',o:urgO()},{k:'via',l:'אמצעי',t:'select',o:Object.entries(VIA)},{k:'note',l:'הערה'}],t,async o=>{
  if(o.amt==null)return toast('חסר סכום');const patch={...o,cat:o.cat||null,urgency:o.urgency||null,urgency_auto:false};await upd('tx',t.id,patch);
  if(o.kind==='expense'&&o.cat&&o.cat!==t.cat)await addRule(keyOf(t.descr),o.cat,o.urgency||null);await load('tx');closeM()},async()=>{await del('tx',t.id);await load('tx');closeM()})},
 urg:async e=>{const [id,u]=e.dataset.id.split('|'),t=T.tx.find(x=>x.id===id),rem=$('#rem')?.checked;await upd('tx',id,{urgency:u,urgency_auto:false});
  if(rem){const k=keyOf(t.descr);await addRule(k,t.cat,u);const same=T.tx.filter(x=>x.kind==='expense'&&!x.urgency&&keyOf(x.descr)===k).map(x=>x.id);if(same.length)await sb.from('tx').update({urgency:u,urgency_auto:true}).in('id',same)}await load('tx');render()},
 recset:async e=>{const [id,s]=e.dataset.id.split('|');if(s==='until')return form('עד איזה תאריך?',[{k:'d',l:'תאריך סיום',t:'date'}],{},async o=>{if(!o.d)return toast('חסר תאריך');await upd('recurring',id,{status:'active',end_date:o.d});await sb.from('events').insert({title:'סיום: '+T.recurring.find(r=>r.id===id).name,date:o.d,kind:'contract',lead_days:30,daily_until_done:true,created_by:ME});await Promise.all([load('recurring'),load('events')]);closeM();render()});
  await upd('recurring',id,{status:s});await load('recurring');render()},
 priceupd:async e=>{const [r,a,t]=e.dataset.id.split('|');await upd('recurring',r,{amt:+a});await saveSet({acks:{...(SET.acks||{}),['p_'+t]:1}});await load('recurring')},
 evnew:()=>A.evedit({dataset:{}}),
 evedit:e=>{const ev=T.events.find(x=>x.id===e.dataset.id)||{lead_days:30,repeat:'none',date:TODAY(),daily_until_done:true};form(ev.id?'עריכת אירוע':'אירוע חדש',[{k:'title',l:'כותרת'},{k:'date',l:'תאריך',t:'date'},{k:'lead_days',l:'להתחיל להתריע כמה ימים לפני',t:'number'},{k:'daily_until_done',l:'התראה יומית עד שמסמנים טופל',t:'check'},{k:'repeat',l:'חזרה',t:'select',o:[['none','חד פעמי'],['monthly','כל חודש'],['yearly','כל שנה']]},{k:'note',l:'הערה'}],ev,async o=>{if(!o.title||!o.date)return toast('חסר כותרת או תאריך');o.lead_days=o.lead_days||0;if(ev.id)await upd('events',ev.id,o);else await ins('events',{...o,created_by:ME});await load('events');closeM()},ev.id?async()=>{await del('events',ev.id);await load('events');closeM()}:null)},
 evdone:async e=>{const ev=T.events.find(x=>x.id===e.dataset.id),td=TODAY();if(ev.repeat==='none')await upd('events',ev.id,{done:true});else{const cur=L.nextOcc(ev,td);await upd('events',ev.id,{date:L.nextOcc({...ev,date:cur},addD(cur,1))})}await load('events')},
 kidset:()=>form('הגדרות ילדה',[{k:'name',l:'שם'},{k:'birth',l:'תאריך לידה',t:'date'},{k:'target',l:'יעד סך הפקדות ₪',t:'number'},{k:'bl_monthly',l:'הפקדה חודשית של ביטוח לאומי ₪ (מהאישור)',t:'number'},{k:'return_pct',l:'תשואה שנתית משוערת % (אופציונלי)',t:'number'}],SET.kid||{},async o=>{await saveSet({kid:{...o,target:o.target??100000}});closeM()}),
 kdep:e=>{const x=T.kid_deposits.find(y=>y.id===e.dataset.id)||{date:TODAY(),src:'הפקדה'};form('הפקדה',[{k:'amt',l:'סכום',t:'number'},{k:'src',l:'מקור',t:'select',o:O(['הפקדה','ביטוח לאומי','מתנה','תשואה','אחר'])},{k:'date',l:'תאריך',t:'date'}],x,async o=>{if(o.amt==null)return toast('חסר סכום');if(x.id)await upd('kid_deposits',x.id,o);else await ins('kid_deposits',o);await load('kid_deposits');closeM()},x.id?async()=>{await del('kid_deposits',x.id);await load('kid_deposits');closeM()}:null)},
 fundedit:e=>{const f=T.funds.find(x=>x.id===e.dataset.id)||{};form('קופה',[{k:'name',l:'שם'},{k:'provider',l:'חברה'},{k:'owner',l:'של מי'},{k:'bal',l:'יתרה',t:'number'},{k:'asof',l:'נכון לתאריך',t:'date'},{k:'monthly',l:'הפקדה חודשית',t:'number'},{k:'release_date',l:'תאריך שחרור',t:'date'},{k:'tax_pct',l:'מס/קנס במשיכה % (הערכה)',t:'number'}],f,async o=>{if(!o.name)return;if(f.id)await upd('funds',f.id,o);else await ins('funds',o);await load('funds');closeM()},f.id?async()=>{await del('funds',f.id);await load('funds');closeM()}:null)},
 claimedit:e=>{const c=T.claims.find(x=>x.id===e.dataset.id)||{};form('החזר',[{k:'descr',l:'על מה'},{k:'amt',l:'סכום צפוי',t:'number'},{k:'sent_on',l:'תאריך הדרישה',t:'date'}],c,async o=>{if(!o.descr)return;o.sent_on=o.sent_on||null;if(c.id)await upd('claims',c.id,o);else await ins('claims',o);await load('claims');closeM()},c.id?async()=>{await del('claims',c.id);await load('claims');closeM()}:null)},
 claimnext:async e=>{const c=T.claims.find(x=>x.id===e.dataset.id);await upd('claims',c.id,c.state==='todo'?{state:'sent',sent_on:TODAY()}:{state:'received'});await load('claims')},
 chkedit:e=>{const c=T.checks.find(x=>x.id===e.dataset.id)||{payee:'שכירות',status:'open'};form('צ׳ק',[{k:'no',l:'מספר צ׳ק'},{k:'payee',l:'למי'},{k:'amt',l:'סכום',t:'number'},{k:'due',l:'תאריך פירעון',t:'date'},{k:'status',l:'סטטוס',t:'select',o:[['open','פתוח'],['cleared','נפרע']]}],c,async o=>{if(o.amt==null||!o.due)return toast('חסר סכום או תאריך');if(c.id)await upd('checks',c.id,o);else await ins('checks',o);await load('checks');closeM()},c.id?async()=>{await del('checks',c.id);await load('checks');closeM()}:null)},
 recedit:e=>{const r=T.recurring.find(x=>x.id===e.dataset.id);form('חיוב חוזר',[{k:'name',l:'שם'},{k:'amt',l:'סכום',t:'number'},{k:'day',l:'יום בחודש',t:'number'},{k:'cat',l:'קטגוריה',t:'select',o:[['','—'],...catO()]},{k:'via',l:'משולם דרך',t:'select',o:[['bank','בנק'],['card','אשראי']]},{k:'status',l:'סטטוס',t:'select',o:[['pending','מחכה'],['active','קבוע'],['ended','הסתיים'],['dismissed','לא קבוע']]},{k:'end_date',l:'עד תאריך (אופציונלי)',t:'date'},{k:'note',l:'הערות: הסכם, מה סוכם, תנאים'},{k:'benefit_until',l:'תוקף הטבה / הסכם עד (להתראה חודש לפני)',t:'date'}],r,async o=>{await upd('recurring',r.id,{...o,cat:o.cat||null,benefit_done:false});await load('recurring');closeM()},async()=>{await del('recurring',r.id);await load('recurring');closeM()})},
 bendone:async e=>{await upd('recurring',e.dataset.id,{benefit_done:true});await load('recurring')},
 teach:()=>teachUI(),
 ruledel:async e=>{await del('rules',e.dataset.id);await load('rules')},
 saveset:()=>saveSet({floor:+$('#s_floor').value||0,transfer_est:+$('#s_te').value||0,transfer_day:+$('#s_td').value||11,card_day:+$('#s_cd').value||2,upload_day:+$('#s_ud').value||3,cards:$('#s_cards').value.match(/\d{4}/g)||[]}).then(()=>toast('נשמר')),
 setbal:()=>form('יתרת עו״ש',[{k:'amt',l:'יתרה ₪',t:'number'},{k:'date',l:'נכון לתאריך',t:'date'}],SET.balance||{date:TODAY()},async o=>{if(o.amt==null||!o.date)return;await saveSet({balance:o});closeM()}),
 addcat:()=>form('קטגוריה חדשה',[{k:'n',l:'שם'}],{},async o=>{if(o.n&&!(SET.cats||[]).includes(o.n))await saveSet({cats:[...SET.cats,o.n]});closeM()}),
 addpat:()=>form('טקסט שמזהה העברה מהחשבון הפרטי',[{k:'p',l:'כמו שמופיע בתיאור הפעולה בעו״ש'}],{},async o=>{if(o.p)await saveSet({income_patterns:[...(SET.income_patterns||[]),o.p]});closeM()}),
 pushon:enablePush,install:async()=>{if(!window._ip)return toast('פתחו את תפריט הדפדפן ← "הוסף למסך הבית"');_ip.prompt();_ip=null},
 backup(){const b=new Blob([JSON.stringify({at:new Date().toISOString(),settings:SET,...T},null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='helmans-finance-backup-'+TODAY()+'.json';a.click();toast('הגיבוי ירד')},
 logout:async()=>{await sb.auth.signOut();location.reload()},
 impsave:saveImport,imptog:e=>{IMP.rows[+e.dataset.id].inc=e.checked},impkind:e=>{IMP.kind=e.value;IMP.rows=buildRows(IMP.raw,IMP.kind,IMP.kind==='card'?IMP.card:'');render()},impcard:e=>{IMP.card=e.value.trim();const old=IMP.rows;IMP.rows=buildRows(IMP.raw,'card',IMP.card).map((r,i)=>({...r,inc:old[i].inc&&!r.dup}))},
 imppat:e=>{const r=IMP.rows[+e.dataset.id];SET.income_patterns=[...(SET.income_patterns||[]),keyOf(r.desc)||r.desc];saveSet({income_patterns:SET.income_patterns});r.note='';render()}};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el||(el.tagName==='INPUT'&&el.type==='checkbox'))return;const f=A[el.dataset.act];if(f){e.stopPropagation();f(el)}});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.dataset.act==='imptog')return A.imptog(t);if(t.dataset.act==='impkind')return A.impkind(t);if(t.dataset.act==='impcard')return A.impcard(t);
 if(t.id==='fc'){flt.cat=t.value;render()}
 if(t.dataset.cat&&t.value){const x=T.tx.find(y=>y.id===t.dataset.cat);await upd('tx',x.id,{cat:t.value,urgency:x.urgency||urgencyFor(t.value,x.descr,st()),urgency_auto:!x.urgency});await addRule(keyOf(x.descr),t.value,null);await load('tx');render()}
 if(t.dataset.ud!==undefined){const d={...(SET.urgency_default||{})};t.value?d[t.dataset.ud]=t.value:delete d[t.dataset.ud];await saveSet({urgency_default:d})}
 if(t.id==='fi')readFiles([...t.files])});
document.addEventListener('input',e=>{if(e.target.id==='q'){flt.q=e.target.value;clearTimeout(A.t);A.t=setTimeout(()=>{render();$('#q')?.focus()},250)}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();window._ip=e});
addEventListener('hashchange',()=>{view=location.hash.slice(1)||'overview';render()});

/* ---------- import ---------- */
let IMP=null;
V.import=()=>{if(IMP)return impPreview();return `<h2>העלאת קובץ</h2><div class=card><p>פירוט עו״ש או פירוט אשראי (Excel / CSV). בלי כפילויות: שורה שכבר נקלטה לא נקלטת שוב. חיוב כרטיס בעו״ש נשמר בנפרד ולא נספר כהוצאה.</p><input type=file id=fi accept=".xlsx,.xls,.csv" multiple><div id=impmsg></div></div>`};
const toDate=v=>{if(v instanceof Date){v=new Date(v.getTime()+12*36e5);return v.getFullYear()+'-'+p2(v.getMonth()+1)+'-'+p2(v.getDate())}if(typeof v==='number'&&v>20000){const d=new Date(Math.round((v-25569)*864e5));return d.getUTCFullYear()+'-'+p2(d.getUTCMonth()+1)+'-'+p2(d.getUTCDate())}const m=String(v||'').match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);if(!m)return null;let y=+m[3];if(y<100)y+=2000;return y+'-'+p2(+m[2])+'-'+p2(+m[1])};
const numv=v=>{if(typeof v==='number')return v;let s=String(v??'').replace(/[₪,\s]/g,'');const neg=/^\(.*\)$/.test(s)||s.startsWith('-')||s.endsWith('-');s=s.replace(/[()\-]/g,'');const n=parseFloat(s);return isNaN(n)?null:(neg?-n:n)};
function parseSheets(wb){const out=[];let bank=false;for(const name of wb.SheetNames){const rows=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,raw:true,defval:''}),hi=rows.findIndex(r=>r.some(c=>/תאריך/.test(c))&&r.some(c=>/סכום|חיוב|זכות|חובה/.test(c)));if(hi<0)continue;
 const H=rows[hi].map(String),ci=re=>H.findIndex(h=>re.test(h));let dI=ci(/תאריך עסקה|תאריך רכישה|תאריך הפעולה|תאריך ערך/);if(dI<0)dI=ci(/תאריך/);let nI=ci(/שם בית עסק|בית עסק|תיאור|פרטים|הפעולה|תאור/);if(nI<0)nI=dI+1;
 const dbI=ci(/^חובה|בחובה/),crI=ci(/^זכות|בזכות/),bI=ci(/^יתרה/),rI=ci(/אסמכתא|מספר שיק|שיק/);let aI=ci(/סכום חיוב|חיוב בש|סכום בש/);if(aI<0)aI=ci(/סכום/);if(dbI>=0||crI>=0)bank=true;
 for(const r of rows.slice(hi+1)){const date=toDate(r[dI]),desc=String(r[nI]??'').trim();if(!date||!desc)continue;let amt,type='exp';
  if(dbI>=0||crI>=0){const d=numv(r[dbI]),c=numv(r[crI]);if(c){amt=c;type='inc'}else if(d)amt=d;else continue}else{amt=numv(r[aI]);if(!amt)continue;if(amt<0)type='inc'}
  out.push({date,desc,amt:Math.abs(amt),type,bal:bI>=0?numv(r[bI]):null,ref:rI>=0?String(r[rI]||'').replace(/\D/g,''):''})}}
 return{rows:out,kind:bank?'bank':'card'}}
async function readFiles(files){const m=$('#impmsg');m.textContent='קורא…';let rows=[],kind='card';
 try{for(const f of files){const wb=XLSX.read(await f.arrayBuffer(),{cellDates:true,type:'array'}),r=parseSheets(wb);rows=rows.concat(r.rows);kind=r.kind}}catch(e){m.innerHTML=`<p class=bad>${esc(e.message)}</p>`;return}
 if(!rows.length){m.innerHTML='<p class=bad>לא זיהיתי שורות תנועות. שלחו לי את הקובץ ואכוון את הקריאה.</p>';return}
 if(kind==='card'&&files.length>1){m.innerHTML='<p class=bad>קובץ אחד לכל כרטיס.</p>';return}
 IMP={raw:rows,kind,card:''};IMP.rows=buildRows(rows,kind);render()}
function buildRows(raw,kind,card=''){const seen={},ex=new Set(T.tx.map(t=>t.imp_hash)),s0=st();
 return raw.map(r=>{const key=`${kind}${card}|${r.date}|${r.amt}|${r.type}|${r.desc}`;seen[key]=(seen[key]||0)+1;const h=hash(key+'#'+seen[key]);
  let k=r.type==='inc'?'income':'expense',via=kind==='card'?'card':'bank',note='',cat=null,urgency=null,check_no=null;
  if(kind==='bank'&&k==='expense'){if(SETTLE.test(r.desc))k='settle';else if(/שיק|צ'ק|המחאה/.test(r.desc)){via='check';check_no=r.ref||(r.desc.match(/\d{3,}/)||[''])[0]||null}}
  if(k==='expense'){const c=classify(r.desc,s0);cat=c.cat;if(via==='check'&&!cat&&(SET.cats||[]).includes('שכירות'))cat='שכירות';urgency=c.urgency||(cat?urgencyFor(cat,r.desc,s0):null)}
  if(k==='income'&&kind==='bank'&&!(SET.income_patterns||[]).some(p=>r.desc.includes(p)))note='בדקו: הכנסה?';
  const dup=ex.has(h);return{...r,hash:h,kind:k,via,cat,urgency,note,dup,inc:!dup,check_no}})}
function impPreview(){const I=IMP,sel=I.rows.filter(r=>r.inc),card=sel.filter(r=>r.kind==='expense').reduce((a,r)=>a+r.amt,0)-sel.filter(r=>r.kind==='income'&&I.kind==='card').reduce((a,r)=>a+r.amt,0);
 const st0=T.tx.find(t=>t.kind==='settle'&&Math.abs(t.amt-card)<=1);const bal=anchorFrom(I.raw);
 return `<h2>תצוגה מקדימה</h2><div class=card><label class=fl>סוג הקובץ<select data-act=impkind><option value=bank ${I.kind==='bank'?'selected':''}>פירוט עו״ש</option><option value=card ${I.kind==='card'?'selected':''}>פירוט אשראי</option></select></label>${I.kind==='card'?`<label class=fl>4 ספרות אחרונות של הכרטיס<input data-act=impcard inputmode=numeric maxlength=4 value="${esc(I.card||'')}"></label>`:''}
 <p>${I.rows.length} שורות · ${I.rows.filter(r=>r.dup).length} כבר נקלטו · נבחרו ${sel.length}${I.kind==='card'?`<br>סכום חיוב כולל: <b>${ils2(card)}</b>${st0?`<br><span class=ok>תואם חיוב בעו״ש ב-${fmtD(st0.date)}</span>`:''}`:''}${bal&&I.kind==='bank'?`<br>יתרה לפי הקובץ: ${ils2(bal.amt)} ב-${fmtD(bal.date)} (תתעדכן כעוגן לצפי)`:''}</p>
 <div class=row><button class=btn data-act=impsave>שמירת ${sel.length} שורות</button><button class="btn g" onclick="IMP=null;render()">ביטול</button></div></div>
 <div class=card>${I.rows.map((r,i)=>`<div class=tr><input type=checkbox data-act=imptog data-id=${i} ${r.inc?'checked':''} style="width:22px;flex:none"><div class=mid><b>${esc(r.desc)}</b><small>${fmtD(r.date)} · ${r.kind==='settle'?'חיוב כרטיס (לא נספר)':r.kind==='income'?'הכנסה':esc(r.cat||'קטגוריה לא זוהתה')}${r.dup?' · כבר נקלט':''}${r.via==='check'?' · צ׳ק':''}${r.note?` · <span class=bad>${r.note}</span> <a href=# data-act=imppat data-id=${i}>זו הכנסה, זהה תמיד</a>`:''}</small></div><div class="amt ${r.kind==='income'?'inc':''}">${ils2(r.amt)}</div></div>`).join('')}</div>`}
function anchorFrom(raw){const w=raw.filter(r=>r.bal!=null);if(!w.length)return null;const mx=w.reduce((m,r)=>r.date>m?r.date:m,''),t=w.filter(r=>r.date===mx),asc=w[0].date<=w[w.length-1].date,r=asc?t[t.length-1]:t[0];return{amt:r.bal,date:r.date}}
// רושם איזה קובץ הועלה החודש, בשביל התזכורת
const markUploaded=I=>{const id=I.kind==='bank'?'bank':I.card,ym=TODAY().slice(0,7),u=SET.uploads||{};
 return saveSet({uploads:{...u,[ym]:[...new Set([...(u[ym]||[]),id])]},cards:id==='bank'?SET.cards||[]:[...new Set([...(SET.cards||[]),id])]})};
async function saveImport(){const I=IMP,sel=I.rows.filter(r=>r.inc);
 if(I.kind==='card'&&!/^\d{4}$/.test(I.card))return toast('הקלידו 4 ספרות אחרונות של הכרטיס');
 if(!sel.length){if(!I.rows.every(r=>r.dup))return toast('אין מה לשמור');await markUploaded(I);IMP=null;toast('הכל כבר נקלט, הקובץ סומן');return render()}
 toast('שומר…');
 const rows=sel.map(r=>({date:r.date,descr:r.desc,amt:r.amt,kind:r.kind,cat:r.cat,urgency:r.urgency,urgency_auto:!!r.urgency,via:r.via,imp_hash:r.hash,check_no:r.check_no,balance_after:r.bal,created_by:ME}));
 for(let i=0;i<rows.length;i+=200){const {error}=await sb.from('tx').upsert(rows.slice(i,i+200),{onConflict:'imp_hash',ignoreDuplicates:true});if(error)return toast('שגיאה: '+error.message)}
 for(const r of sel)if(r.check_no){const c=T.checks.find(x=>x.status==='open'&&x.no===r.check_no);if(c)await upd('checks',c.id,{status:'cleared'})}
 const a=I.kind==='bank'?anchorFrom(I.raw):null;if(a&&(!SET.balance||a.date>=SET.balance.date))await saveSet({balance:a});
 await markUploaded(I);await Promise.all([load('tx'),load('checks')]);const n=await detectRecurring();IMP=null;toast(`נקלטו ${rows.length} שורות${n?` · זוהו ${n} חיובים חוזרים לאישור`:''}`);go(n?'queue':'tx')}
async function detectRecurring(){const by={},td=TODAY();for(const t of T.tx)if(t.kind==='expense'){const k=keyOf(t.descr);if(k&&k.length>=3)(by[k]=by[k]||[]).push(t)}
 const have=new Set(T.recurring.map(r=>r.match_key)),out=[];
 for(const [k,l] of Object.entries(by)){if(have.has(k))continue;const rc=l.filter(t=>t.date>=addD(td,-130)),ms=new Set(rc.map(t=>t.date.slice(0,7)));if(ms.size<3||rc.length/ms.size>1.5)continue;
  const am=rc.map(t=>+t.amt).sort((a,b)=>a-b),md=am[Math.floor(am.length/2)];if(!rc.every(t=>Math.abs(t.amt-md)<=md*0.25))continue;
  const last=[...rc].sort((a,b)=>b.date.localeCompare(a.date))[0];out.push({name:last.descr,match_key:k,amt:last.amt,day:Math.min(+last.date.slice(8),28),cat:last.cat,via:last.via==='card'?'card':'bank',status:'pending'})}
 if(out.length){await ins('recurring',out);await load('recurring')}return out.length}

/* ---------- push + auth + boot ---------- */
const u8=b=>{const p='='.repeat((4-b.length%4)%4),r=atob((b+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
async function enablePush(){try{if(!('serviceWorker'in navigator)||!('PushManager'in window))return toast('הדפדפן לא תומך בהתראות');
 if(await Notification.requestPermission()!=='granted')return toast('ההתראות נחסמו בהגדרות הדפדפן');
 const reg=await navigator.serviceWorker.ready;let s=await reg.pushManager.getSubscription();if(!s)s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(cfg.VAPID_PUBLIC_KEY)});
 const {error}=await sb.from('push_subs').upsert({endpoint:s.endpoint,person:ME,sub:s.toJSON()});if(error)throw error;toast('התראות הופעלו במכשיר הזה')}catch(e){toast('שגיאה: '+e.message)}}
function loginUI(msg){$('#nav').innerHTML='';$('#app').innerHTML=`<form class="card login" id=lf><h3>כניסה</h3><p class=mu>${msg||'מייל וסיסמה.'}</p><input id=em type=email inputmode=email placeholder="email" autocomplete=username required><label class=fl>סיסמה<input id=pw type=password autocomplete=current-password required></label><div class=row><button class=btn>כניסה</button></div></form>`;
 $('#lf').onsubmit=async e=>{e.preventDefault();const {error}=await sb.auth.signInWithPassword({email:$('#em').value.trim().toLowerCase(),password:$('#pw').value});if(error)return toast('מייל או סיסמה שגויים');boot()}}
async function boot(){const {data:{session}}=await sb.auth.getSession();if(!session)return loginUI();
 const {data:me,error}=await sb.rpc('me');if(error||!me){await sb.auth.signOut();return loginUI('הכתובת הזו לא מורשית לאפליקציה.')}
 ME=me;try{await Promise.all([loadSettings(),...TABLES.map(load)])}catch(e){$('#app').innerHTML=`<div class="card bad">שגיאת טעינה: ${esc(e.message)}</div>`;return}
 live();draw();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js')}

/* ---------- teaching in words ---------- */
function parseTeach(text){const t=String(text).trim();if(!t)return null;
 const U=[[/מיותר|טעות/,'waste'],[/סובל דחייה|לא דחוף|ניתן לדחות|אפשר לדחות/,'deferrable'],[/דחוף/,'urgent']];let urgency=null,rest=t;
 for(const [re,u] of U){if(re.test(rest)){urgency=u;rest=rest.replace(re,' ');break}}
 const cats=SET.cats||[];let cat=null;const m=rest.match(/(?:זה|היא|הוא|קטגוריה|שייך ל)\s+(.+)$/);
 const findCat=s=>cats.find(c=>c===s.trim())||cats.find(c=>s.trim().length>2&&(c.includes(s.trim())||s.trim().includes(c)));
 let subject=rest;if(m){cat=findCat(m[1]);if(cat)subject=rest.slice(0,m.index)}
 subject=subject.replace(/\b(תמיד|כל|הוצאה|הוצאות|של)\b/g,' ').replace(/\s+/g,' ').trim();
 const subjCat=findCat(subject);
 if(subjCat&&!cat&&urgency)return{type:'catUrg',cat:subjCat,urgency,say:`כל הוצאה בקטגוריה "${subjCat}" תסווג אוטומטית: ${UL[urgency]}`};
 if(!subject||(!cat&&!urgency))return null;
 return{type:'merchant',pattern:keyOf(subject)||subject.toLowerCase(),cat,urgency,say:`עסק שמכיל "${subject}"${cat?` ← קטגוריה "${cat}"`:''}${urgency?` ← ${UL[urgency]}`:''}`}}
function teachUI(){modal(`<h3>הסבר לאפליקציה</h3><label class=fl>במילים שלכם<input id=tt placeholder="למשל: ארומה זה מסעדות וקפה, לא דחוף"></label><div id=tp class=mu style="min-height:40px;margin-top:8px"></div><div class=row><button class=btn id=ts>שמירה</button><button class="btn g" id=tc>סגירה</button></div>`);
 $('#tc').onclick=closeM;const upd1=()=>{const p=parseTeach($('#tt').value);$('#tp').innerHTML=p?`הבנתי: ${esc(p.say)}`:'<small>עוד לא הבנתי. כתבו עסק או קטגוריה, ומה לעשות איתם.</small>'};$('#tt').addEventListener('input',upd1);
 $('#ts').onclick=async()=>{const p=parseTeach($('#tt').value);if(!p)return toast('לא הבנתי');
  if(p.type==='catUrg')await saveSet({urgency_default:{...(SET.urgency_default||{}),[p.cat]:p.urgency}});
  else{await addRule(p.pattern,p.cat,p.urgency);const ks=T.tx.filter(x=>x.kind==='expense'&&keyOf(x.descr).includes(p.pattern));for(const x of ks){const patch={};if(p.cat)patch.cat=p.cat;if(p.urgency&&!x.urgency){patch.urgency=p.urgency;patch.urgency_auto=true}if(Object.keys(patch).length)await upd('tx',x.id,patch)}await load('tx')}
  closeM();toast('נלמד ונשמר');render()}}
A.sugall=async()=>{const s=st(),l=T.tx.filter(t=>t.kind==='expense'&&!t.urgency);let n=0;for(const t of l){const g=L.suggestUrgency(t,s);if(g){await upd('tx',t.id,{urgency:g,urgency_auto:true});n++}}await load('tx');toast(n?`אושרו ${n} הצעות`:'אין הצעות עדיין');render()};
boot();
