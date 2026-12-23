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
const svg=p=>`<svg class=i viewBox="0 0 24 24">${p}</svg>`;
const ICON={overview:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',tx:'<path d="M4 7h16M4 12h16M4 17h10"/>',add:'<path d="M12 5v14M5 12h14"/>',year:'<path d="M5 20v-6M12 20V9M19 20V4"/>',more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',bell:'<path d="M6 9a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7M10 20h4"/>',ok:'<path d="M5 12l5 5L20 7"/>'};
const monthTx=m=>T.tx.filter(t=>t.date.slice(0,7)===m);
const mnav=()=>`<div class=mn><button data-act=mprev aria-label="חודש קודם">${BACK}</button><h1>${mLabel(month)}</h1><button data-act=mnext aria-label="חודש הבא">${FWD}</button></div>`;
const kpi=(l,v,c='',sub='')=>`<div class=kpi><small>${l}</small><b class="${c}">${v}</b>${sub?`<br><em>${sub}</em>`:''}</div>`;
const alertsHTML=(list,max)=>list.slice(0,max).map(a=>`<div class="al ${a.level}"><div><b>${esc(a.title)}</b><small>${esc(a.body)}</small>${alertActs(a)}</div></div>`).join('');
function alertActs(a){const r=a.ref;if(!r)return'';
 if(r.type==='event')return `<div class=acts><button class="btn s ok" data-act=evdone data-id="${r.id}">טופל</button><button class="btn s g" data-act=evedit data-id="${r.id}">עריכה</button></div>`;
 if(r.type==='price')return `<div class=acts><button class="btn s" data-act=priceupd data-id="${r.rec}|${r.amt}|${r.tx}">עדכן קבוע ל-${r.amt}</button><button class="btn s g" data-act=ack data-id="p_${r.tx}">בדקתי</button></div>`;
 if(r.type==='queue')return `<div class=acts><button class="btn s" data-act=go data-id=queue>לתור</button></div>`;if(r.type==='benefit')return `<div class=acts><button class="btn s ok" data-act=bendone data-id="${r.id}">טופל</button><button class="btn s g" data-act=recedit data-id="${r.id}">עריכה</button></div>`;return''}
