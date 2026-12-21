# Helman's Finance – הפעלה (חד פעמי, ~20 דקות)

## 1. מסד נתונים (Supabase, חינם)
1. supabase.com ← Sign in (GitHub) ← New project (שם: helmans-finance, אזור: Frankfurt). שמרו את סיסמת ה-DB.
2. SQL Editor ← New query ← הדביקו את `sql/schema.sql` ← Run.
3. SQL Editor: הוסיפו את שני החברים (השורה נמצאת בהערה ב-`schema.sql`).
   Authentication ← Sign In / Providers ← כבו **Allow new users to sign up**. רק אחר כך:
   Authentication ← Users ← Add user (עם Auto Confirm), כל אחד מקליד את הסיסמה שלו.
4. Project Settings ← API: העתיקו **Project URL**, **anon public key**, **service_role key**.

## 2. פרסום (GitHub Pages)
1. מאגר `home-finance` ← Settings ← Pages ← Source: **GitHub Actions**.
2. Settings ← Secrets and variables ← Actions ← New repository secret, חמש פעמים:
   `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`, `VAPID_PUBLIC`, `VAPID_PRIVATE` (זוג מפתחות: `npx web-push generate-vapid-keys`).
3. Actions ← Deploy ← Run workflow. הכתובת: `https://<username>.github.io/home-finance/`

## 3. בטלפונים (אנדרואיד)
Chrome ← הכתובת ← כניסה עם המייל וסיסמה ← הגדרות ← "התקנה למסך הבית" + "הפעלת התראות".
בדיקת התראות: Actions ← Notify ← Run workflow.
