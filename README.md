# Helman's Finance – הפעלה (חד פעמי, ~20 דקות)

## 1. מסד נתונים (Supabase, חינם)
1. supabase.com ← Sign in (GitHub) ← New project (שם: helmans-finance, אזור: Frankfurt). שמרו את סיסמת ה-DB.
2. SQL Editor ← New query ← הדביקו את `sql/schema.sql` ← Run.
3. Authentication ← Email Templates: בשתי התבניות **Magic Link** ו-**Confirm signup** החליפו את תוכן המייל ב-`<h2>קוד כניסה: {{ .Token }}</h2>` ← Save. (גישה לנתונים נעולה בשרת לשלוש הכתובות שלכם בלבד.)
4. Project Settings ← API: העתיקו **Project URL**, **anon public key**, **service_role key**.

## 2. פרסום (GitHub Pages)
1. מאגר `home-finance` ← Settings ← Pages ← Source: **GitHub Actions**.
2. Settings ← Secrets and variables ← Actions ← New repository secret, חמש פעמים:
   `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`, `VAPID_PUBLIC`, `VAPID_PRIVATE` (שני האחרונים מהקובץ SECRETS.txt).
3. Actions ← Deploy ← Run workflow. הכתובת: `https://<username>.github.io/home-finance/`

## 3. בטלפונים (אנדרואיד)
Chrome ← הכתובת ← כניסה עם המייל (קוד במייל) ← הגדרות ← "התקנה למסך הבית" + "הפעלת התראות".
בדיקת התראות: Actions ← Notify ← Run workflow.
