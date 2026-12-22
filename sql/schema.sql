-- Helman's Finance – מריצים פעם אחת ב-Supabase: SQL Editor -> New query -> Run
create extension if not exists pgcrypto;

create table members(email text primary key, person text not null check (person in ('alex','sapir')));
-- אחרי ההרצה מוסיפים את שני החברים ידנית ב-SQL Editor (המיילים לא נשמרים במאגר):
-- insert into members values ('EMAIL_1','alex'),('EMAIL_2','sapir');

create table settings(id int primary key default 1 check (id=1), data jsonb not null default '{}'::jsonb, updated_at timestamptz default now());
insert into settings(data) values ('{
 "floor":1500,"target_min":1500,"target_max":2000,"transfer_day":11,"transfer_est":12000,"card_day":2,"upload_day":3,"card_count":3,"notify_hours":[9,16],
 "kid":{"name":"","birth":"","target":100000,"bl_monthly":"","return_pct":""},
 "income_patterns":[],"balance":null,
 "cats":["שכירות","מכולת ומזון","מסעדות וקפה","חשבונות בית","תקשורת","רכב ודלק","בריאות","ילדה","ביגוד","בידור ומנויים","ביטוחים","חיסכון","הלוואות","עמלות","אחר"],
 "cats_off":["רכב ודלק"],
 "urgency_default":{"מכולת ומזון":"urgent","תקשורת":"urgent","בריאות":"urgent","ביטוחים":"urgent","שכירות":"urgent","חשבונות בית":"urgent","ילדה":"urgent","הלוואות":"urgent"}
}') on conflict do nothing;

-- kind: expense | income | settle (חיוב כרטיס בעו"ש, לא נספר) | xfer
create table tx(
 id uuid primary key default gen_random_uuid(),
 date date not null, descr text not null, amt numeric(12,2) not null check (amt>=0),
 kind text not null check (kind in ('expense','income','settle','xfer')),
 cat text, urgency text check (urgency in ('urgent','deferrable','waste')), urgency_auto boolean default false,
 via text check (via in ('bank','card','cash','check')) default 'bank',
 imp_hash text unique, rec_id uuid, check_no text, balance_after numeric(12,2),
 note text, created_by text, created_at timestamptz default now(),
 card text); -- 4 ספרות אחרונות
-- מסד קיים: alter table tx add column if not exists card text;
create index on tx(date);

create table rules(id uuid primary key default gen_random_uuid(), pattern text unique not null, cat text, urgency text, created_at timestamptz default now());

create table recurring(
 id uuid primary key default gen_random_uuid(), name text not null, match_key text, amt numeric(12,2) not null,
 day int default 1, cat text, via text default 'bank', status text not null default 'pending' check (status in ('pending','active','ended','dismissed')),
 end_date date, last_amt numeric(12,2), note text, benefit_until date, benefit_done boolean default false, created_at timestamptz default now());

create table checks(id uuid primary key default gen_random_uuid(), no text, payee text default 'שכירות', amt numeric(12,2) not null, due date not null, status text default 'open' check (status in ('open','cleared')));

create table events(
 id uuid primary key default gen_random_uuid(), title text not null, date date not null, kind text default 'task',
 lead_days int default 0, daily_until_done boolean default true, done boolean default false, repeat text default 'none' check (repeat in ('none','monthly','yearly')),
 note text, created_by text, created_at timestamptz default now());

create table kid_deposits(id uuid primary key default gen_random_uuid(), date date not null, amt numeric(12,2) not null, src text default 'הפקדה');
create table funds(id uuid primary key default gen_random_uuid(), name text not null, provider text, owner text, bal numeric(12,2), asof date, monthly numeric(12,2), release_date date, tax_pct numeric(5,2));
create table claims(id uuid primary key default gen_random_uuid(), descr text not null, amt numeric(12,2), state text default 'todo' check (state in ('todo','sent','received')), opened date default current_date, sent_on date);
create table push_subs(endpoint text primary key, person text, sub jsonb not null, created_at timestamptz default now());

-- סימון "נשלח" להתראות; רק ה-service key (הסקריפט) ניגש
create table notify_log(slot text primary key, at timestamptz default now());
alter table notify_log enable row level security;

-- גישה רק לכתובות שבטבלת members
create or replace function is_member() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from members where lower(email)=lower(auth.jwt()->>'email')) $$;
create or replace function me() returns text language sql stable security definer set search_path=public as
$$ select person from members where lower(email)=lower(auth.jwt()->>'email') limit 1 $$;

do $$ declare t text; begin
 foreach t in array array['settings','tx','rules','recurring','checks','events','kid_deposits','funds','claims','push_subs'] loop
  execute format('alter table %I enable row level security', t);
  execute format('create policy "members only" on %I for all to authenticated using (is_member()) with check (is_member())', t);
 end loop; end $$;
-- members: קריאה בלבד מהאפליקציה; שינוי רק ב-SQL Editor
alter table members enable row level security;
create policy "members read" on members for select to authenticated using (is_member());
-- Realtime: שני המכשירים מתעדכנים מיד
alter publication supabase_realtime add table tx, recurring, checks, events, kid_deposits, funds, claims, settings, rules;
-- פרויקטים חדשים ב-Supabase לא נותנים הרשאות אוטומטית. anon לא מקבל כלום; ה-RLS מגביל את authenticated
grant select, insert, update, delete on settings, tx, rules, recurring, checks, events, kid_deposits, funds, claims, push_subs to authenticated;
grant select on members to authenticated;
grant all on all tables in schema public to service_role;
