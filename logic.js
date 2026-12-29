(function(root){
const p2=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const dt=s=>new Date(s+'T12:00:00');
const addD=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((dt(a)-dt(b))/864e5);
const lastDay=(y,m)=>new Date(y,m,0).getDate();
const monthDay=(ym,day)=>ym+'-'+p2(Math.min(day,lastDay(+ym.slice(0,4),+ym.slice(5,7))));
const nextMonth=ym=>{const d=new Date(+ym.slice(0,4),+ym.slice(5,7),1);return d.getFullYear()+'-'+p2(d.getMonth()+1)};
const num=v=>v==null||v===''?0:+v;

/* ---- merchant dictionary → category (names must exist in settings.cats) ---- */
const DICT=[
[/שופרסל|רמי לוי|יוחננוף|ויקטורי|מגה|אושר עד|טיב טעם|חצי חינם|יינות ביתן|סופר|מינימרקט|am:?pm|אמ פם|שוק|מאפיה|מכולת|קשת טעמים|נטו מרקט/i,'מכולת ומזון'],
[/ארומה|קפה|גרג|מקדונלד|דומינו|פיצה|וולט|wolt|תן ביס|10bis|סושי|בורגר|מסעדת|שווארמה|פלאפל|בר\b|קפה/i,'מסעדות וקפה'],
[/סופר.?פארם|בי פארם|בית מרקחת|רופא|מכבי|כללית|מאוחדת|לאומית שירותי|שיניים|קופת חולים|מרפאה|פארם/i,'בריאות'],
[/בייבי|ילדים|טיטולים|פמפרס|חיתולים|גן\b|צהרון|טויס|toys|אימהות|אמא/i,'ילדה'],
[/זארה|zara|h&m|קסטרו|פוקס|גולף|renuar|רנואר|טרמינל|shein|שיין|אופנה/i,'ביגוד'],
[/נטפליקס|netflix|ספוטיפיי|spotify|disney|youtube|apple\.com|google|prime|יס\b|סינמה|קולנוע|הוט\s?(?!מובייל)/i,'בידור ומנויים'],
[/סלקום|פרטנר|פלאפון|012|019|בזק|אינטרנט|גולן טלקום|הוט מובייל|רמי לוי תקשורת/i,'תקשורת'],
[/חברת החשמל|חשמל|מקורות|ארנונה|עירייה|עיריית|גז\b|ועד בית|סופרגז|אמישראגז|מים\b/i,'חשבונות בית'],
[/הראל|הפניקס|מגדל|כלל ביטוח|מנורה|איילון|ביטוח|שירביט|ליברה|הכשרה/i,'ביטוחים'],
[/שכירות|שכר דירה|שיק|צ'ק/i,'שכירות'],
[/הלוואה|משכנתא/i,'הלוואות'],
[/עמלה|ריבית|דמי כרטיס|דמי ניהול/i,'עמלות'],
[/פז\b|סונול|דלק|דור אלון|\bten\b|חניה|פנגו|כביש 6|מוסך|טסט/i,'רכב ודלק']];
const SETTLE=/כאל|מקס\b|ישראכרט|ויזה|isracard|\bcal\b|\bmax\b|כרטיס אשראי|לאומי קארד|דיינרס|אמריקן אקספרס/i;
const keyOf=d=>String(d||'').toLowerCase().replace(/[0-9٠-٩.,\-_*#/\\()'"]/g,' ').replace(/\s+/g,' ').trim().split(' ').slice(0,2).join(' ');

const tok=s=>String(s||'').toLowerCase().replace(/[0-9\u0660-\u0669.,\-_*#/\\()'"]/g,' ').split(/\s+/).filter(w=>w.length>1);
function nbTrain(rows,labelOf,featOf){const cl={},tot={},n={},voc=new Set();for(const r of rows){const y=labelOf(r);if(!y)continue;n[y]=(n[y]||0)+1;cl[y]=cl[y]||{};tot[y]=tot[y]||0;for(const w of featOf(r)){cl[y][w]=(cl[y][w]||0)+1;tot[y]++;voc.add(w)}}return{cl,tot,n,V:voc.size,N:Object.values(n).reduce((a,b)=>a+b,0)}}
function nbPredict(m,feats,minN=6){if(!m||m.N<minN||!feats.length)return null;const sc={};for(const y in m.n){let s=Math.log(m.n[y]/m.N);for(const w of feats)s+=Math.log(((m.cl[y][w]||0)+1)/(m.tot[y]+m.V+1));sc[y]=s}
 const e=Object.entries(sc).sort((a,b)=>b[1]-a[1]),mx=e[0][1];let z=0;for(const [,v] of e)z+=Math.exp(v-mx);return{label:e[0][0],p:1/z}}
let _mc={k:'',m:null};
function models(st){const k=st.tx.length+'|'+st.tx.filter(t=>t.urgency&&!t.urgency_auto).length;if(_mc.k===k)return _mc.m;
 const ex=st.tx.filter(t=>t.kind==='expense');
 _mc={k,m:{cat:nbTrain(ex,t=>t.cat,t=>tok(t.descr)),urg:nbTrain(ex.filter(t=>t.urgency&&!t.urgency_auto),t=>t.urgency,t=>[...tok(t.descr),'cat:'+t.cat])}};return _mc.m}
function suggestUrgency(t,st){const r=nbPredict(models(st).urg,[...tok(t.descr),'cat:'+t.cat],4);return r&&r.p>0.65?r.label:null}
function classify(desc,st){const k=keyOf(desc);
 for(const r of st.rules||[]){if(r.pattern&&(k.includes(r.pattern)||String(desc).toLowerCase().includes(r.pattern))&&r.cat)return{cat:r.cat,urgency:r.urgency||null,fromRule:true}}
 for(const [re,c] of DICT){if(re.test(desc)&&(st.settings.cats||[]).includes(c))return{cat:c,urgency:null}}
 const r=nbPredict(models(st).cat,tok(desc));if(r&&r.p>0.7&&(st.settings.cats||[]).includes(r.label))return{cat:r.label,urgency:null,ai:true};
 return{cat:null,urgency:null}}
function urgencyFor(cat,desc,st){const k=keyOf(desc);
 for(const r of st.rules||[])if(r.urgency&&r.pattern&&(k.includes(r.pattern)))return r.urgency;
 return (st.settings.urgency_default||{})[cat]||null}

function parseQ(t){t=String(t).trim();let kind='expense';if(/^\+/.test(t)||/^הכנסה\s/.test(t)){kind='income';t=t.replace(/^\+|^הכנסה\s*/,'')}
 const ns=[...t.matchAll(/\d+(?:[.,]\d+)?/g)];if(!ns.length)return{kind,desc:t.trim(),amt:0};const l=ns[ns.length-1];
 return{kind,amt:parseFloat(l[0].replace(',','.')),desc:(t.slice(0,l.index)+' '+t.slice(l.index+l[0].length)).replace(/₪|ש"ח|שח/g,'').replace(/\s+/g,' ').trim()}}

/* ---- balance + forecast ---- */
function bankDelta(tx,after){let b=0;for(const t of tx){if(t.date<=after)continue;const a=num(t.amt);
 if(t.kind==='income'&&t.via!=='cash')b+=a;else if(t.kind==='expense'&&(t.via==='bank'||t.via==='check'))b-=a;else if(t.kind==='settle')b-=a}return b}
function pendingCard(tx){const settles=tx.filter(t=>t.kind==='settle').sort((a,b)=>b.date.localeCompare(a.date));const cut=settles[0]?.date||'0000-00-00';
 let s=0,n=0;const by={};for(const t of tx)if(t.kind==='expense'&&t.via==='card'&&t.date>cut){s+=num(t.amt);n++;by[t.card||'']=(by[t.card||'']||0)+num(t.amt)}return{sum:s,n,by,cut:settles[0]?.date||null}}
// יולי-אוגוסט: אין הכנסה מכדורסל, אז לא מניחים העברה ולא מתריעים
const offSeason=d=>['07','08'].includes(d.slice(5,7));
// יעד המשותף: המחזור הוא מיום ההעברה עד היום שלפניה. כמה יישאר אז (1,500-2,000) וכמה נכנס
function goal(st,today){const fc=forecast(st,today);if(!fc)return null;const S=st.settings,day=num(S.transfer_day)||11;
 let next=monthDay(today.slice(0,7),day);if(next<=today)next=monthDay(nextMonth(today.slice(0,7)),day);
 const on=addD(next,-1),bal=fc.series.find(x=>x.date===on).bal,lo=num(S.target_min??1500),hi=num(S.target_max??2000);
 // ההעברה יכולה להיכנס עד שבוע לפני יום ההעברה
 const ref=addD(today,7);let start=monthDay(ref.slice(0,7),day);if(start>ref)start=monthDay(addD(ref.slice(0,7)+'-01',-1).slice(0,7),day);
 const from=addD(start,-7),p=S.income_patterns||[];
 const got=st.tx.filter(t=>t.kind==='income'&&t.via!=='cash'&&t.date>=from&&t.date<=today&&(!p.length||p.some(x=>t.descr.includes(x)))).reduce((a,t)=>a+num(t.amt),0);
 return{on,bal,lo,hi,gap:Math.max(0,lo-bal),got,want:num(S.transfer_est),quiet:offSeason(today)}}
// אילו קבצים של החודש עוד לא הועלו
function missingFiles(S,ym){const done=S.uploads?.[ym]||[],cards=S.cards||[],m=[];if(!done.includes('bank'))m.push('עו״ש');
 for(const c of cards)if(!done.includes(c))m.push('כרטיס '+c);
 const want=num(S.card_count)||1,known=new Set([...cards,...done.filter(x=>x!=='bank')]).size;if(known<want)m.push(known?'עוד '+(want-known)+' כרטיסי אשראי':'כרטיסי אשראי');return m}
function forecast(st,today,horizon=45){const S=st.settings,a=S.balance;if(!a||a.amt==null)return null;
 let bal=num(a.amt)+bankDelta(st.tx,a.date);const items={};const add=(d,l,x)=>{(items[d]=items[d]||[]).push({l,x})};
 const ym0=today.slice(0,7),end=addD(today,horizon);
 const months=[];for(let m=ym0;m<=end.slice(0,7);m=nextMonth(m))months.push(m);
 for(const r of st.recurring||[]){if(r.status!=='active'||(r.via||'bank')!=='bank')continue;
  for(const m of months){const d=monthDay(m,r.day||1);if(d<today||d>end||(r.end_date&&d>r.end_date))continue;
   const hit=st.tx.some(t=>t.kind==='expense'&&t.date.slice(0,7)===m&&keyOf(t.descr)===r.match_key);if(!hit)add(d,r.name,-num(r.amt))}}
 for(const c of st.checks||[])if(c.status==='open'&&c.due>=today&&c.due<=end)add(c.due,'צ׳ק '+(c.payee||'')+(c.no?' '+c.no:''),-num(c.amt));
 const pc=pendingCard(st.tx);let cd=monthDay(ym0,S.card_day||2);if(cd<today)cd=monthDay(nextMonth(ym0),S.card_day||2);
 if(cd<=end)for(const [c,x] of Object.entries(pc.by))add(cd,(c?'כרטיס '+c:'חיוב אשראי')+' (משוער, לפי מה שנקלט)',-x);
 let td=monthDay(ym0,S.transfer_day||11);if(td<today)td=monthDay(nextMonth(ym0),S.transfer_day||11);
 const arrived=st.tx.some(t=>t.kind==='income'&&t.date.slice(0,7)===td.slice(0,7));
 if(td<=end&&!arrived&&!offSeason(td)&&num(S.transfer_est))add(td,'העברה חודשית (משוערת)',num(S.transfer_est));
 const series=[];let b=bal,min=null;
 for(let i=0;i<=horizon;i++){const d=addD(today,i);for(const it of items[d]||[])b+=it.x;series.push({date:d,bal:b,items:items[d]||[]});if(!min||b<min.bal)min={date:d,bal:b}}
 return{start:bal,series,min,floor:num(S.floor),below:min.bal<num(S.floor),cardKnown:pc.n>0,cardPending:pc.sum,anchorDate:a.date}}

/* ---- alerts (shared by app + push job) ---- */
function nextOcc(e,today){if(!e.repeat||e.repeat==='none')return e.date;let d=e.date;
 while(d<today){const x=dt(d);if(e.repeat==='monthly')x.setMonth(x.getMonth()+1);else x.setFullYear(x.getFullYear()+1);d=iso(x)}return d}
function alerts(st,today){const L=[],S=st.settings,tx=st.tx;const add=(o)=>L.push(o);
 for(const e of st.events||[]){if(e.done)continue;const d=nextOcc(e,today),n=diff(d,today),lead=e.lead_days||0;
  const inWin=n<=lead&&n>=-400;if(!inWin)continue;
  const txt=n<0?`באיחור של ${-n} ימים`:n===0?'היום':`בעוד ${n} ימים (${d.slice(8)}/${d.slice(5,7)})`;
  add({id:'ev_'+e.id,level:n<=0?'bad':'warn',title:e.title,body:txt+(e.note?' · '+e.note:''),push:true,hours:[9,16],ref:{type:'event',id:e.id}})}
 for(const r of st.recurring||[]){if(!r.benefit_until||r.benefit_done)continue;const n=diff(r.benefit_until,today);if(n<=30)add({id:'ben_'+r.id,level:n<=7?'bad':'warn',title:`${r.name}: הטבה / הסכם מסתיימים`,body:(n<0?`פג לפני ${-n} ימים`:`בעוד ${n} ימים (${r.benefit_until.slice(8)}/${r.benefit_until.slice(5,7)})`)+(r.note?' · '+r.note:''),push:true,hours:[9,16],ref:{type:'benefit',id:r.id}})}
 const fc=forecast(st,today);
 if(fc&&fc.below&&!offSeason(today))add({id:'floor',level:'bad',title:'צפי: מתחת לרצפת העו״ש',body:`ב-${fc.min.date.slice(8)}/${fc.min.date.slice(5,7)} צפוי ${Math.round(fc.min.bal).toLocaleString('he-IL')} ₪ מול רצפה ${fc.floor.toLocaleString('he-IL')} ₪. להעביר כ-${Math.ceil(fc.floor-fc.min.bal).toLocaleString('he-IL')} ₪ מהפרטי.`,push:true,hours:[9,16]});
 const dd=+today.slice(8),ym=today.slice(0,7);
 const ud=num(S.upload_day)||3;if(dd>=ud){const m=missingFiles(S,ym);
  if(m.length)add({id:'upload',level:'warn',title:'להעלות את פירוטי החודש',body:'חסר: '+m.join(', '),push:(dd-ud)%2===0,hours:[9]})}
 for(const c of st.checks||[]){if(c.status!=='open')continue;const n=diff(c.due,today);if(n>=0&&n<=3)add({id:'chk_'+c.id,level:'info',title:`צ׳ק ${c.payee||''} יורד בעוד ${n} ימים`,body:`${num(c.amt).toLocaleString('he-IL')} ₪`,push:n===3})}
 for(const r of st.recurring||[]){if(r.status!=='active')continue;
  const last=tx.filter(t=>t.kind==='expense'&&keyOf(t.descr)===r.match_key).sort((a,b)=>b.date.localeCompare(a.date))[0];
  if(last&&Math.abs(num(last.amt)-num(r.amt))>0.5&&diff(today,last.date)<=40&&!(st.acks||{})['p_'+last.id])
   add({id:'price_'+r.id,level:'warn',title:`${r.name}: שינוי מחיר`,body:`חויב ${num(last.amt)} ₪ במקום ${num(r.amt)} ₪ הקבוע. לבדוק מה הסיבה.`,push:true,hours:[9,16],ref:{type:'price',rec:r.id,tx:last.id,amt:num(last.amt)}});
  if(!last||last.date.slice(0,7)<ym){if(dd>(r.day||1)+3&&(r.via||'bank')==='bank')add({id:'miss_'+r.id,level:'info',title:`${r.name}: לא ירד החודש`,body:'קבוע שעדיין לא הופיע. אולי הקובץ לא עודכן, או שהחיוב בוטל.',push:false})}}
 const pend=(st.recurring||[]).filter(r=>r.status==='pending').length;if(pend)add({id:'pend',level:'info',title:`${pend} חיובים חוזרים מחכים לאישור`,body:'קבוע, עד תאריך, או לא קבוע?',push:false,ref:{type:'queue'}});
 const un=tx.filter(t=>t.kind==='expense'&&!t.urgency).length;if(un)add({id:'urg',level:'info',title:`${un} הוצאות מחכות לסיווג דחיפות`,body:'',push:false,ref:{type:'queue'}});
 for(const c of st.claims||[]){if(c.state==='received')continue;const n=diff(today,c.state==='sent'&&c.sent_on||c.opened);if(n>=14)add({id:'cl_'+c.id,level:'warn',title:`החזר "${c.descr}" מחכה ${n} ימים`,body:c.state==='todo'?'עוד לא נשלח':'נשלח, לא התקבל',push:(n-14)%7===0})}
 return L}
// תחילת המחזור (11 עד 10) שבו נמצא today
const cycleStart=(today,day)=>{const s=monthDay(today.slice(0,7),day);return s<=today?s:monthDay(addD(today.slice(0,7)+'-01',-1).slice(0,7),day)};
// היתרה בסוף יום d, מחושבת מהעוגן (גם אחורה)
const balanceOn=(st,d)=>{const a=st.settings.balance;return num(a.amt)+bankDelta(st.tx,a.date)-bankDelta(st.tx,d)};
const catSpend=(tx,from,to)=>{const c={};for(const t of tx)if(t.kind==='expense'&&t.date>=from&&t.date<=to){const k=t.cat||'ללא קטגוריה';c[k]=(c[k]||0)+num(t.amt)}return c};
// n מחזורים אחרונים, מהחדש לישן
const cycles=(tx,today,day,n=12)=>{const out=[];let from=cycleStart(today,day),to=today;
 for(let i=0;i<n;i++){const list=tx.filter(t=>t.date>=from&&t.date<=to),sm=k=>list.reduce((a,t)=>a+(t.kind===k?num(t.amt):0),0);
  out.push({m:from.slice(0,7),from,to,list,inc:sm('income'),out:sm('expense'),bank:list.some(t=>t.via==='bank'||t.via==='check'),card:list.some(t=>t.via==='card')});
  to=addD(from,-1);from=cycleStart(to,day)}return out};
// בודק קובץ גיבוי מול המצב הנוכחי; null = לא גיבוי תקין. drop = מה שנוסף אחרי הגיבוי
const restorePlan=(b,cur,tables)=>{
 if(!b||typeof b!=='object'||!b.settings||typeof b.settings!=='object'||Array.isArray(b.settings)||isNaN(Date.parse(b.at)))return null;
 if(tables.some(t=>!Array.isArray(b[t])||b[t].some(r=>!r||!r.id)))return null;
 const drop={};for(const t of tables){const keep=new Set(b[t].map(r=>r.id));drop[t]=cur[t].filter(r=>!keep.has(r.id)).map(r=>r.id)}
 return{drop,rows:tables.reduce((n,t)=>n+b[t].length,0),dropped:tables.reduce((n,t)=>n+drop[t].length,0)}};
const api={restorePlan,cycles,cycleStart,balanceOn,catSpend,missingFiles,tok,suggestUrgency,classify,iso,addD,diff,monthDay,nextMonth,keyOf,urgencyFor,parseQ,forecast,goal,alerts,pendingCard,bankDelta,SETTLE,DICT,num,nextOcc};
root.HFLogic=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
