# SelfApp

Our family home screen, with a shared grocery list as its first app. The app is hosted on GitHub Pages and the list is stored in Supabase. Both are free.

## Set up (once, on a computer)

### 1. Database
1. Sign in at https://supabase.com with your GitHub account and create a new project. Pick a region near you.
2. Go to **Authentication > Users > Add user > Create new user**. Create one user for each of you, with an email and a strong password, and tick **Auto Confirm User**.
3. Open **SQL Editor**, paste in all of `supabase/schema.sql`, change the two example emails to yours, and run it. Change them only there, because the GitHub copy is public.
4. Under **Authentication > Sign In / Providers**, turn off **Allow new users to sign up**.
5. Copy the project URL (it looks like `https://abcd.supabase.co`) and the **publishable** key (`sb_publishable_...`, under **Settings > API Keys**) into `config.js`. Never use the secret key.

### 2. Hosting
1. On GitHub, create a **public** repository called `selfapp`.
2. Choose **uploading an existing file**, drag in everything inside this folder, and commit.
3. Go to **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
4. After a minute or two the app is at `https://YOUR-GITHUB-NAME.github.io/selfapp/`.

### 3. Each iPhone
1. Open that address in Safari, tap **Share**, then **Add to Home Screen**.
2. Open SelfApp from its new icon and sign in there. You stay signed in.

## Good to know
- The code is public, but the list is not: the database only answers the two accounts named in the script.
- Without signal, the list still works and sends your changes once you are back online.
- Supabase pauses free projects after about a week with little use and emails you first. Resume it from the Supabase dashboard; the list is kept.

## Files
- `index.html`, `styles.css`: the screens
- `lang.js`: English and Portuguese, and the words for each
- `design.js`, `designs.css`: the four designs, and remembering the chosen design and language
- `app.js`: sign-in, moving between screens and shared helpers
- `groceries.js`: the grocery list
- `store.js`: saves and syncs the data for Goals, Reading, Weight and Medicines
- `goals.js`: year goals, week by week
- `reading.js`: books, with lookup in Apple Books and Open Library
- `weight.js`: weight per day, goal and chart
- `medicines.js`: medicines at home, with the expiry date, and the request in Groceries a month before
- `messages.js`: the messages behind the bell on the home screen
- `notifications.js`: turns notifications on or off for a phone
- `start.js`: starts the app
- `config.js`: the connection to your database
- `sw.js`: lets the app open without signal
- `supabase/schema.sql`: grocery table and access rules
- `supabase/goals-reading.sql`: tables for Goals and Reading
- `supabase/weight.sql`: tables for Weight
- `supabase/medicines.sql`: table for Medicines
- `supabase/functions/notify/index.ts`: sends the notifications. Create it under **Edge Functions** with the name `notify` and **Verify JWT** off
- `supabase/notifications.sql`: tables and the daily check for notifications
