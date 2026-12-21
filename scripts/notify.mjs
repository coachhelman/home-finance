// רץ ב-GitHub Actions כמה פעמים ביום; שולח בריצה הראשונה אחרי כל שעת התראה, פעם אחת (notify_log)
import {createClient} from '@supabase/supabase-js';import webpush from 'web-push';import {createRequire} from 'module';import {slot} from './slot.mjs';
const L=createRequire(import.meta.url)('../logic.js');
const {SUPABASE_URL,SUPABASE_SERVICE_KEY,VAPID_PUBLIC,VAPID_PRIVATE,FORCE}=process.env;
const sb=createClient(SUPABASE_URL,SUPABASE_SERVICE_KEY);webpush.setVapidDetails('mailto:noreply@example.com',VAPID_PUBLIC,VAPID_PRIVATE);
const il=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hour12:false}).formatToParts(new Date());
const g=t=>il.find(p=>p.type===t).value,today=`${g('year')}-${g('month')}-${g('day')}`,hour=+g('hour')%24;
const all=async t=>{let o=[],f=0;for(;;){const {data,error}=await sb.from(t).select('*').range(f,f+999);if(error)throw error;o=o.concat(data);if(data.length<1000)break;f+=1000}return o};
const settings=(await sb.from('settings').select('data').eq('id',1).single()).data.data;
const HRS=settings.notify_hours||[9,16];const win=slot(hour,HRS);if(!FORCE&&win===null){console.log('before first notify hour',hour);process.exit(0)}
const st={settings,acks:settings.acks||{}};for(const t of ['tx','rules','recurring','checks','events','claims'])st[t]=await all(t);
const list=L.alerts(st,today).filter(a=>a.push&&(FORCE||(a.hours||[9]).includes(win)));console.log('alerts to push:',list.length);
// מסמנים לפני השליחה: ריצה נוספת באותו חלון תקבל כפילות ותצא
if(!FORCE){const {error}=await sb.from('notify_log').insert({slot:`${today}#${win}`});
 if(error){if(error.code!=='23505')throw error;console.log('already sent',today,win);process.exit(0)}}
const subs=await all('push_subs');
for(const a of list)for(const s of subs){try{await webpush.sendNotification(s.sub,JSON.stringify({title:a.title,body:a.body,tag:a.id,url:'./#overview'}))}
 catch(e){if(e.statusCode===404||e.statusCode===410){await sb.from('push_subs').delete().eq('endpoint',s.endpoint)}else console.error('push failed',e.statusCode)}}

// דופק שבועי (שישי 09:00) + תזכורת גיבוי ב-1 לחודש: אם הדופק לא הגיע, הסקריפט לא רץ
if(!FORCE&&win===9){const d=new Date(today+'T12:00:00Z'),msgs=[];
 if(d.getUTCDay()===5)msgs.push(['המערכת תקינה','הסקריפט היומי רץ. אם ההודעה הזו לא מגיעה בשישי, בדוק ב-GitHub → Actions.']);
 if(today.endsWith('-01'))msgs.push(['גיבוי חודשי','הגדרות ← גיבוי: הורדת כל הנתונים']);
 for(const [title,body] of msgs)for(const s of subs){try{await webpush.sendNotification(s.sub,JSON.stringify({title,body,tag:'hb',url:'./#more'}))}catch(e){console.error('hb failed',e.statusCode)}}}
