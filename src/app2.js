/* ---------- views ---------- */
const V={};
V.overview=()=>{const s=st(),td=TODAY(),al=alerts(s,td),fc=forecast(s,td),g=goal(s,td),day=num(SET.transfer_day)||11;
 const ym=td.slice(0,7),done=SET.uploads?.[ym]||[],cards=SET.cards||[];
 const files=[['עו״ש',done.includes('bank')],...cards.map(c=>['כרטיס '+esc(c),done.includes(c)])];
 while(files.length<1+(num(SET.card_count)||1))files.push(['כרטיס',false]);
 const miss=files.filter(f=>!f[1]).length,others=al.filter(a=>a.id!=='upload');
 const bar=`<div class=hbar><span>Helman's Finance</span><button class=bell data-act=go data-id=alerts aria-label="${al.length} התראות">${svg(ICON.bell)}${al.length?`<b>${al.length}</b>`:''}</button></div>`;
 const fileCard=miss?`<section><div class=todo><h2>${miss===1?'חסר קובץ אחד':`חסרים ${miss} קבצים`} של ${MON[+ym.slice(5)-1]}</h2><p>בלעדיהם התחזית לא מלאה.</p><div class=files>${files.map(([t,o])=>`<div class="${o?'ok':''}"><i>${o?svg(ICON.ok):''}</i>${t}</div>`).join('')}</div><button class=cta data-act=go data-id=import>העלאת קובץ</button></div></section>`:'';
 const alertSec=others.length?`<section>${alertsHTML(others,3)}${others.length>3?`<button class="btn s g" data-act=go data-id=alerts>כל ההתראות (${al.length})</button>`:''}</section>`:'';
 if(!g)return `<header class=hero>${bar}<p class=state style="margin-top:14px">אין עדיין יתרה</p><p class=q>העלו פירוט עו״ש, או הזינו יתרה בהגדרות, ותראו כמה צפוי להישאר.</p></header>${fileCard}${alertSec}`;
 const start=L.cycleStart(td,day),short=g.bal<g.lo,warn=short&&!g.quiet;
 const state=g.quiet?'פגרה, בלי העברה'+(short?`. חסרים ${ils(g.gap)} עד המינימום`:''):short?`חסרים ${ils(g.gap)} עד המינימום`:g.bal>g.hi?'מעל היעד':`בתוך היעד, בין ${ils(g.lo)} ל-${ils(g.hi)}`;
 const down=fc.series.filter(x=>x.date<=g.on).flatMap(x=>x.items.filter(i=>i.x<0).map(i=>({d:x.date,...i})));
 const cur=L.catSpend(T.tx,start,td),pStart=L.cycleStart(L.addD(start,-1),day),prev=L.catSpend(T.tx,pStart,addD(pStart,diff(td,start)));
 const sorted=Object.entries(cur).filter(c=>c[0]!=='אחר').sort((a,b)=>b[1]-a[1]),top=sorted.slice(0,4),rest=sum(sorted.slice(4),c=>c[1])+(cur['אחר']||0);
 if(rest)top.push(['אחר',rest]);
 const spent=sum(top,c=>c[1]);
 // ההשוואה לאותה נקודה במחזור הקודם, לא למחזור שלם
 const more=([c,v])=>c!=='אחר'&&prev[c]&&v-prev[c]>=200&&v>prev[c]*1.2?`<small class=up>${ils(v-prev[c])} יותר מבאותו זמן בחודש שעבר</small>`:'';
 return `<header class="hero${warn?' short':''}">${bar}
 <p class=q>צפוי להישאר ב-${+g.on.slice(8)} ב${MON[+g.on.slice(5,7)-1]}</p><div class=big>${ils(g.bal)}</div><p class=state>${state}</p>
 ${chart(s,fc,g,start,td,warn)}
 <div class=two><div><span>עכשיו בחשבון</span><strong>${ils(fc.start)}</strong>${fc.anchorDate<td?`<span>לפי קובץ מ-${fmtD(fc.anchorDate)}</span>`:''}</div>
 ${g.quiet||!g.want?'':`<div><span>נכנסו מתוך ${ils(g.want)}</span><strong>${ils(g.got)}</strong><div class=pr><i style="width:${Math.min(100,g.got/g.want*100)}%"></i></div></div>`}</div></header>
 ${fileCard}${alertSec}
 <section><h2>יורד עד ה-${+g.on.slice(8)} <span>${ils(-sum(down,i=>i.x))}</span></h2>${down.map(i=>`<div class=r><span class=day>${+i.d.slice(8)}<small>${MON[+i.d.slice(5,7)-1].slice(0,3)}׳</small></span><span class=m>${esc(i.l)}</span><strong>${ils(-i.x)}</strong></div>`).join('')||'<p class=mu>אין חיובים ידועים עד אז.</p>'}${fc.cardKnown?'':'<p class=mu>חיוב האשראי הבא לא נכלל, אין עדיין פירוט אשראי.</p>'}</section>
 <section><h2>לאן הלך הכסף <span>${spent?`${ils(spent)} מאז ה-${day}`:''}</span></h2>${spent?`<div class=stack>${top.map((c,i)=>`<i style="flex:${c[1]};background:var(--c${i+1})"></i>`).join('')}</div>${top.map((c,i)=>`<div class=r><i class=dot style="background:var(--c${i+1})"></i><span class=m>${esc(c[0])}${more(c)}</span><strong>${ils(c[1])}</strong></div>`).join('')}`:`<p class=mu>חסר קובץ: אין עדיין הוצאות מאז ה-${day}.</p>`}</section>`};
function chart(s,fc,g,start,td,warn){const n=diff(g.on,start),past=[],fut=[[diff(td,start),fc.start]];
 for(let i=0;i<=diff(td,start);i++)past.push([i,L.balanceOn(s,addD(start,i))]);
 for(const x of fc.series)if(x.date<=g.on)fut.push([diff(x.date,start),x.bal]);
 const all=[...past,...fut].map(p=>p[1]),mx=Math.max(g.hi,...all)*1.05,mn=Math.min(0,...all);
 const X=i=>6+i*338/n,Y=v=>8+(1-(v-mn)/(mx-mn||1))*112;
 // קו מדרגות: היתרה משתנה ביום של החיוב
 const P=a=>a.map(([i,v],k)=>(k?`${X(i).toFixed(1)},${Y(a[k-1][1]).toFixed(1)} `:'')+`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
 const c=warn?'var(--warn)':'var(--mint)',tx=X(diff(td,start));
 return `<svg class=ch viewBox="0 0 350 150" role=img aria-label="היתרה מ-${fmtD(start)} עד ${fmtD(g.on)}"><rect x=6 width=338 y="${Y(g.hi)}" height="${Y(g.lo)-Y(g.hi)}" fill="var(--mint)" opacity=".35"/>
 <polygon points="${X(0)},${Y(mn)} ${P(past)} ${tx},${Y(mn)}" fill="var(--deep2)"/><polyline points="${P(past)}" fill=none stroke="var(--onDeep)" stroke-width=2.5 stroke-linejoin=round />
 <polyline points="${P(fut)}" fill=none stroke="${c}" stroke-width=2 stroke-dasharray="3 4"/><text x=10 y="${Y(g.hi)-6}" direction=rtl text-anchor=end>היעד</text>
 <circle cx="${tx}" cy="${Y(fc.start)}" r=5 fill="var(--onDeep)"/><circle cx=342 cy="${Y(g.bal)}" r=6 fill="${c}"/>
 <text x=6 y=142 direction=ltr>${+start.slice(8)}.${+start.slice(5,7)}</text>${tx>55&&tx<295?`<text x="${tx}" y=142 text-anchor=middle>היום</text>`:''}<text x=344 y=142 direction=ltr text-anchor=end>${+g.on.slice(8)}.${+g.on.slice(5,7)}</text></svg>`}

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

let ysel=null;
V.year=()=>{const day=num(SET.transfer_day)||11,all=L.cycles(T.tx,TODAY(),day),any=c=>c.bank||c.card;
 const name=m=>MON[+m.slice(5)-1]+' '+m.slice(2,4);
 if(ysel){const l=ysel.m?all.find(c=>c.m===ysel.m).list:all.flatMap(c=>c.list).filter(t=>t.kind==='expense'&&(t.cat||'ללא קטגוריה')===ysel.c);
  return `<button class="btn s g" data-act=ysel>→ חזרה לשנה</button><h2>${ysel.m?name(ysel.m):esc(ysel.c)}</h2><div class=card>${l.map(txRow).join('')||'<small>אין תנועות</small>'}</div>`}
 const shown=all.filter(any);
 if(!shown.length)return '<h2>השנה</h2><div class=card>חסר קובץ: עוד אין תנועות ב-12 המחזורים האחרונים.</div>';
 const max=Math.max(1,...shown.flatMap(c=>[c.inc,c.out]));
 // ממוצע רק ממחזורים שלמים: לא הנוכחי, ועם שני סוגי הקבצים
 const full=all.slice(1).filter(c=>c.bank&&c.card),cats={},last=full[0];
 for(const c of shown)for(const [k,v] of Object.entries(L.catSpend(c.list,c.from,c.to)))cats[k]=(cats[k]||0)+v;
 const note=k=>{if(full.length<3)return'';const by=c=>L.catSpend(c.list,c.from,c.to)[k]||0,avg=sum(full,by)/full.length,d=by(last)-avg;
  return Math.abs(d)>=100&&Math.abs(d)>avg*.15?`<small class="${d>0?'up':''}">ב${MON[+last.m.slice(5)-1]}: ${ils(Math.abs(d))} ${d>0?'מעל':'מתחת ל'}הממוצע</small>`:''};
 const left=sum(shown,c=>c.inc-c.out);
 return `<div class=ysum><small>${shown.length===1?'מחזור אחד':shown.length+' מחזורים'} עם נתונים, ${left<0?'יצא יותר ממה שנכנס':'נשאר'}</small><b>${ils(Math.abs(left))}</b><small>מחזור = מה-${day} עד ה-${day-1||'סוף החודש'}</small></div>
 <h2>לפי מחזור</h2><div class=card>${all.map((c,i)=>{if(!any(c))return `<div class=r><span class=m>${name(c.m)}</span><small>חסר קובץ</small></div>`;
  const miss=!i?'עד היום':!c.bank?'חסר קובץ עו״ש':!c.card?'חסר קובץ אשראי':'',n=c.inc-c.out;
  return `<button class=r data-act=ysel data-m="${c.m}"><span class=m>${name(c.m)}${miss?` <small>${miss}</small>`:''}<i class=io style="width:${c.inc/max*100}%;background:var(--c2)"></i><i class=io style="width:${c.out/max*100}%;background:var(--c4)"></i><small>נכנס ${ils(c.inc)} · יצא ${ils(c.out)}</small></span><strong class="${n<0?'up':''}">${ils(n)}</strong></button>`}).join('')}</div>
 <h2>לפי קטגוריה</h2><div class=card>${Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<button class=r data-act=ysel data-c="${esc(k)}"><span class=m>${esc(k)}${note(k)}</span><strong>${ils(v)}</strong></button>`).join('')||'<small>אין הוצאות</small>'}</div>`};
V.more=()=>`<div class=grid2>${[['queue','תור','דברים שמחכים לסיווג'],['cal','יומן','מה צפוי בקרוב'],['import','העלאת קובץ','עו״ש, אשראי, אקסל'],['kid','ילדה','יעד 100,000 ₪'],['funds','קופות גמל','יתרות ושחרור'],['claims','החזרים','קבלות שמחכות'],['checks','צ׳קים','שכירות'],['recs','קבועות','ניהול חיובים חוזרים'],['rules','כללי מיון','מה האפליקציה למדה'],['settings','הגדרות','רצפה, קטגוריות, התראות']].map(([k,t,s])=>`<button class=mi data-act=go data-id=${k}><b>${t}</b><small>${s}</small></button>`).join('')}</div>`;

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
 <h2>התראות ואפליקציה</h2><div class=card><div class="row two"><button class=btn data-act=pushon>הפעלת התראות במכשיר הזה</button><button class="btn g" data-act=install>התקנה למסך הבית</button><button class="btn g" data-act=backup>גיבוי: הורדת כל הנתונים</button><button class="btn g" data-act=logout>יציאה</button></div></div>`};

function draw(){const nav=[['overview','בית'],['tx','תנועות'],['add','הוספה'],['year','השנה'],['more','עוד']],q=T.recurring.filter(r=>r.status==='pending').length+T.tx.filter(t=>t.kind==='expense'&&!t.urgency).length;
 const base=nav.find(n=>n[0]===view)?view:(['alerts'].includes(view)?'overview':'more');
 document.body.classList.toggle('home',!V[view]||view==='overview');
 $('#who').textContent=ME?({alex:'Alex',sapir:'Sapir'}[ME]):'';
 const f=V[view]||V.overview;let h;try{h=f()}catch(e){h=`<div class="card bad">שגיאה: ${esc(e.message)}</div>`;console.error(e)}
 const y=scrollY;$('#app').innerHTML=(base==='more'&&view!=='more'?'<button class="btn s g" data-act=go data-id=more style="margin-bottom:4px">→ חזרה</button>':'')+h;scrollTo(0,y);
 $('#nav').innerHTML=nav.map(([k,l])=>k==='add'?`<button class=add data-act=add aria-label="${l}">${svg(ICON.add)}</button>`:`<button class="${k===base?'on':''}" data-act=go data-id=${k}>${svg(ICON[k])}${l}${k==='more'&&q?`<b>${q>99?'99+':q}</b>`:''}</button>`).join('')}
