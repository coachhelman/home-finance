/* ---------- actions ---------- */
const go=v=>{view=v;ysel=null;history.replaceState(null,'','#'+v);scrollTo(0,0);render()};
async function addRule(pattern,cat,urgency){if(!pattern)return;await sb.from('rules').upsert({pattern,cat:cat||null,urgency:urgency||null},{onConflict:'pattern'});await load('rules')}
const LAST='hf-last-backup',fmtAt=a=>{const d=new Date(a);return fmtD(iso(d))+' '+p2(d.getHours())+':'+p2(d.getMinutes())};
const snapshot=()=>JSON.stringify({at:new Date().toISOString(),settings:SET,...T},null,1);
function saveFile(text,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;a.click()}
async function restoreFrom(b){
 try{await Promise.all([loadSettings(),...TABLES.map(load)])}catch(e){return toast('אין חיבור, לא שוחזר כלום')}
 const p=L.restorePlan(b,T,TABLES);if(!p)return toast('הקובץ הזה הוא לא גיבוי תקין');
 if(!await ask(`לחזור למצב של ${fmtAt(b.at)}? יחזרו ${p.rows} רשומות, ו-${p.dropped} שנוספו אחרי הגיבוי יימחקו. זה משפיע על שני המכשירים. המצב של עכשיו יירד קודם כקובץ.`,'שחזור'))return;
 saveFile(snapshot(),'helmans-finance-before-restore-'+TODAY()+'.json');toast('משחזר...');
 // מוחקים לפני שכותבים: imp_hash ו-pattern ייחודיים. נכשל באמצע? לחיצה חוזרת ממשיכה מאותו מקום
 try{for(const t of TABLES){
   for(let i=0;i<p.drop[t].length;i+=100){const {error}=await sb.from(t).delete().in('id',p.drop[t].slice(i,i+100));if(error)throw error}
   for(let i=0;i<b[t].length;i+=200){const {error}=await sb.from(t).upsert(b[t].slice(i,i+200));if(error)throw error}}
  const {error}=await sb.from('settings').update({data:b.settings,updated_at:new Date().toISOString()}).eq('id',1);if(error)throw error;
  await Promise.all([loadSettings(),...TABLES.map(load)]);render();toast('שוחזר')
 }catch(e){modal(`<p>השחזור נעצר באמצע: ${esc(e.message)}</p><p>לחצו שוב על שחזור כדי להשלים.</p><div class=row><button class=btn id=rx>סגירה</button></div>`);$('#rx').onclick=closeM}}
const A={
 go:e=>go(e.dataset.id),
 ysel:e=>{const {m,c}=e.dataset;ysel=m?{m}:c?{c}:null;scrollTo(0,0);render()},
 add:()=>modal(`<h3>הוספה</h3>${[['addimp',UP,'העלאת קובץ'],['quick',svg('<path d="M4 12h16M14 6l6 6-6 6"/>'),'הוצאה או הכנסה'],['addclaim',svg('<path d="M9 14l-5-5 5-5M4 9h10a6 6 0 010 12h-3"/>'),'החזר'],['evnew',svg('<path d="M5 6h14v14H5zM5 11h14M9 3v5M15 3v5"/>'),'אירוע']].map(([a,i,t])=>`<button class=r data-act=${a}>${i}<span class=m>${t}</span></button>`).join('')}`),
 addimp:()=>{closeM();go('import')},addclaim:()=>A.claimedit({dataset:{}}),mprev:()=>{month=shiftM(month,-1);render()},mnext:()=>{month=shiftM(month,1);render()},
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
 backup(){const j=snapshot();saveFile(j,'helmans-finance-backup-'+TODAY()+'.json');try{localStorage.setItem(LAST,j);toast('הגיבוי ירד')}catch{localStorage.removeItem(LAST);toast('הגיבוי ירד. לשחזור יש לבחור את הקובץ')}},
 restore(){let b=null;try{b=JSON.parse(localStorage.getItem(LAST))}catch{}
  modal(`<h3>שחזור מגיבוי</h3>${b?`<div class=row><button class=btn id=rl>הגיבוי האחרון, ${fmtAt(b.at)}</button></div>`:'<p class=mu>אין גיבוי שמור במכשיר הזה. אפשר לבחור קובץ גיבוי.</p>'}<label class=fl>קובץ גיבוי<input type=file id=rf accept=".json,application/json"></label><div class=row><button class="btn g" id=rc>סגירה</button></div>`);
  $('#rc').onclick=closeM;if(b)$('#rl').onclick=()=>restoreFrom(b);
  $('#rf').onchange=async e=>{let x=null;try{x=JSON.parse(await e.target.files[0].text())}catch{}restoreFrom(x)}},
 logout:async()=>{localStorage.removeItem(LAST);await sb.auth.signOut();location.reload()},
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
 const rows=sel.map(r=>({date:r.date,descr:r.desc,amt:r.amt,kind:r.kind,cat:r.cat,urgency:r.urgency,urgency_auto:!!r.urgency,via:r.via,card:I.kind==='card'?I.card:null,imp_hash:r.hash,check_no:r.check_no,balance_after:r.bal,created_by:ME}));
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
 const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Error('האפליקציה עוד נטענת, נסו שוב')),8000))]);let s=await reg.pushManager.getSubscription();if(!s)s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(cfg.VAPID_PUBLIC_KEY)});
 const {error}=await sb.from('push_subs').upsert({endpoint:s.endpoint,person:ME,sub:s.toJSON()});if(error)throw error;toast('התראות הופעלו במכשיר הזה')}catch(e){toast('שגיאה: '+e.message)}}
function loginUI(msg){$('#nav').innerHTML='';$('#app').innerHTML=`<form class="card login" id=lf><h3>Helman\'s Finance</h3><p class=mu>${msg||'מייל וסיסמה.'}</p><input id=em type=email inputmode=email placeholder="email" autocomplete=username required><label class=fl>סיסמה<input id=pw type=password autocomplete=current-password required></label><div class=row><button class=btn>כניסה</button></div></form>`;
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
