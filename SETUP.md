# Events Happen Dispatch — Setup Guide

This turns the clickable prototype into a real app: data that saves for good,
and a sign-in your drivers use on their own phones. No coding needed — just
some clicking through two free websites.

It takes about 15-20 minutes the first time. You'll create two free
accounts: **Supabase** (the database) and **Vercel** (where the app actually
runs/lives online). You'll also want a free **GitHub** account to hold the
code so Vercel can find it.

---

## Part 1 — Create the database (Supabase)

1. Go to **supabase.com** and click **Start your project**. Sign up (email
   or GitHub both work).
2. Click **New project**. Give it any name, like `events-happen`, set a
   database password (write it down somewhere safe — you likely won't need
   it again, but keep it), and pick the region closest to you. Click
   **Create new project** and wait about a minute for it to spin up.
3. In the left sidebar, click the **SQL Editor** icon. Click **New query**.
4. Open the file `supabase/schema.sql` from the folder I gave you, copy
   **all of it**, paste it into the SQL editor, and click **Run**. This
   creates the Companies, Drivers, and Orders tables. (It's safe to run more
   than once if you ever need to.)
5. In the left sidebar, click the gear icon **Project Settings**, then
   **API**. You'll need two things from this page in a minute:
   - **Project URL** (starts with `https://`)
   - **service_role key** (under "Project API keys" — click "Reveal" to see
     it). Keep this one private; don't post it anywhere public.

Leave this tab open — you'll copy these two values into Vercel shortly.

---

## Part 2 — Put the code on GitHub

1. Go to **github.com** and sign up for a free account if you don't have
   one.
2. Click the **+** in the top right → **New repository**. Name it
   `events-happen-dispatch`, leave it Private or Public (your choice),
   and click **Create repository**.
3. On the new repo's page, click **uploading an existing file**.
4. Unzip the file I sent you, then drag the whole unzipped folder's
   *contents* (not the folder itself) into the upload box — all the files
   and subfolders like `app`, `lib`, `supabase`, `package.json`, etc.
5. Scroll down and click **Commit changes**.

---

## Part 3 — Deploy it (Vercel)

1. Go to **vercel.com** and sign up — choose **Continue with GitHub** so
   the two are connected automatically.
2. Click **Add New… → Project**.
3. Find `events-happen-dispatch` in the list and click **Import**.
4. Before clicking Deploy, open **Environment Variables** and add these
   four, one at a time (Name → Value):

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | the Project URL from Supabase (Part 1, step 5) |
   | `SUPABASE_SERVICE_ROLE_KEY` | the service_role key from Supabase (Part 1, step 5) |
   | `DISPATCH_PASSWORD` | a password YOU pick — this is what gets you into the dispatcher screen |
   | `AUTH_SECRET` | `00ef436d1fbb2ce7e72e931acbf73f38a76b35eab90d45eb7d18d5846522627b` |

   (That `AUTH_SECRET` value is a random string I generated for you — you
   don't need to make up your own. Just copy it exactly as-is.)

5. Click **Deploy**. Wait a minute or two.
6. When it's done, click the link Vercel gives you (something like
   `events-happen-dispatch.vercel.app`). That's your app's real address —
   bookmark it, and send it to your drivers.

---

## Part 4 — Start using it

- Go to `your-app-address.vercel.app/dispatch` and log in with the
  `DISPATCH_PASSWORD` you chose. From there, add your real companies and
  drivers (Drivers tab → **+ Add driver** — you'll set a 4-6 digit PIN for
  each driver right there, no email needed).
- Give each driver their name and PIN. They go to
  `your-app-address.vercel.app/driver` on their own phone, pick their name,
  enter their PIN, and see only their own assigned orders with **Confirm
  pickup** / **Confirm delivery** buttons.
- Tip: on an iPhone or Android, opening that driver link and choosing
  "Add to Home Screen" from the browser's share menu gives each driver an
  app-like icon to tap, instead of typing the address every time.

---

## If something goes wrong

If the Vercel deploy fails, click into the failed deployment and copy the
red error text — send it back to me and I'll fix the code. This is the most
likely place to hit a snag since I couldn't fully test the build myself
before handing it off (see note below), so don't worry if the very first
deploy needs one round of fixes.

**A note on testing:** I built and carefully checked every file in this
project, but the sandbox I work in doesn't have access to the internet
needed to actually run `npm install` and do a full test build the way
Vercel will. I checked everything I could without that (syntax, how all the
files connect to each other) and it all checked out clean, but the very
first real build happens when you deploy — if it hiccups, it's a quick fix,
just send me what it says.

## What's still simulated (not real yet)

- **GPS tracking** is still a simulated animation (a dot moving on a
  schematic line, timed from when a driver taps "Confirm pickup"), not your
  drivers' actual phone location. Real GPS is a follow-up step if you want
  it — it needs your drivers to grant location permission in their phone's
  browser.
- **No SMS/push notifications** yet when an order's status changes.
- Each driver's PIN is the only login security — fine for a small trusted
  crew, but let me know if you'd rather have something stronger later.
