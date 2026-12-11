# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Marketing site and service-request form for Hola Colombia Services (interpretation, accompaniment and Spanish classes in Barranquilla), plus a staff admin panel. It is a client-only React 19 SPA (Vite, Tailwind v4, plain JavaScript) that talks directly to Supabase. There is no backend code in this repo, so Postgres RLS is the only real access control.

## Commands

```bash
npm run dev       # Vite dev server on http://localhost:5173
npm run build     # production build to dist/
npm run preview   # serve the production build
npm run lint      # ESLint over the whole repo
```

There is no test framework. The `scripts/test*.js` files are manual connectivity checks that read lookup tables from the live Supabase project in `.env`:

```bash
node scripts/testSupabase.js
node scripts/testAccompaniment.js
```

Copy `.env.example` to `.env` before running anything. `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are required: `src/lib/supabase.js` throws at import without them, which breaks the public pages too. `VITE_TURNSTILE_SITE_KEY` is optional and shows the CAPTCHA on the admin login. The other two variables are not read by any code.

## Architecture

### Routing

All routes are in `src/App.jsx`. Public pages render inside `Layout`; `/admin/*` renders inside `ProtectedRoute` and `AdminLayout`. `/admin/login` is deliberately not linked from the public site. The request form lives at `/request-service` (`pages/Contact.jsx` wrapping `components/ContactForm.jsx`); there is no `/contact` route. `public/_redirects` provides the SPA fallback on the static host.

### Auth and roles

Supabase Auth handles the login, but access depends on a matching row in `public.usuarios` joined to `roles`. Only `admin` and `interpreter` get in; `AuthContext` signs everyone else back out once their profile loads. Interpreters can view requests and change their status, while `/admin/options` is admin only.

Never await a Supabase call inside the `onAuthStateChange` callback. supabase-js holds its auth lock until the callback returns and every query needs that lock, so the whole client hangs until the stored session is deleted. The callback only sets state; a separate effect loads the profile.

Staff sessions end after 30 minutes without activity. `utils/sessionActivity.js` keeps the last activity time in localStorage (shared by all tabs), `hooks/useIdleLogout.js` watches it inside `AdminLayout`, and `AuthContext` checks it when restoring a session. This is client-side only.

The login CAPTCHA (Cloudflare Turnstile) is verified by Supabase Auth, so it must be enabled in the Supabase dashboard as well as through the env variable. Deploy the site key first: once Supabase requires the CAPTCHA, a login form without it cannot sign in.

The role rules exist twice: in the client (`AuthContext`, `ProtectedRoute`, `isAdmin` checks) and in the RLS policies in `configure_rls.sql` (`is_staff_user()`, `is_admin_user()`). Change both together. Table grants in the same file narrow this further: staff can only update the `status_id` column of `service_requests`, so a new editable field needs its own grant.

Accounts are created by hand: add the user in the Supabase dashboard, then insert their `usuarios` row using `setup_admin.sql`.

### Request submission

Anonymous visitors can INSERT into `service_requests` but not SELECT from it. `ContactForm` therefore generates the request UUID in the browser and must not chain `.select()` onto the insert. The INSERT policy also requires both consent flags to be true and `status_id` to be 1. Accompaniment choices go into `request_accompainments` in a second, non-transactional insert whose failure is only logged.

### Database

`supabase/` holds the local Supabase CLI setup; `supabase/config.toml` affects only the local stack. Production SQL is run manually in the Supabase SQL editor. Keep `supabase/migrations/` and `configure_rls.sql` in step:

- `src/assets/db.sql`: schema reference only, not runnable
- `configure_rls.sql`: RLS policies, idempotent
- `setup_admin.sql`: role and admin setup, has placeholders to fill in

The schema spells "accompaniment" as `accompainment` (`accompainment_types`, `request_accompainments`, `accompainment_id`), while form state and `accompaniment_other` use the correct spelling. Match the existing name exactly in queries.

### Hardcoded lookup IDs

Only accompaniment types are loaded from the database in the public form. Other lookup IDs are hardcoded in the JSX and must match the database rows:

- `main_service`: 1 interpretation and accompaniment, 2 Spanish classes (controls conditional sections in the form and the details modal)
- `service_language_id` 1–6 and `service_duration_id` 1–4: `<option>` values in `ContactForm`
- `spanish_class_modality`: 1 in person, 2 online (no lookup table)
- `status_id`: 1 pending, 3 scheduled, 4 completed, used by the dashboard stats and by `STATUS_BADGE_CLASSES` in `src/utils/adminHelpers.js`, which also styles 2 and 5

`scripts/seedDatabase.js` is out of step with this: it seeds status 3 as Completed and 4 as Cancelled, contradicting both the dashboard and `configure_rls.sql`. It also writes with the anon key, which the RLS policies block. Do not use it as the source of truth for IDs.

### Internationalization

The site supports English, Spanish and Portuguese, with English as the fallback.

- UI text lives in `src/i18n/locales/{en,es,pt}.json`. The three files have identical keys; add new keys to all of them.
- Database lookup rows carry `_en`, `_es` and `_pt` columns. Read them with `getTranslatedValue(row, prefix, i18n.language)` from `src/utils/adminHelpers.js`.
- `i18n.language` can be a regional code such as `es-CO` from browser detection, so do not compare it directly to `'es'`. `getTranslatedValue` normalizes it.

### Security headers

`public/_headers` sets the Content Security Policy on the static host. A new external script, image, font or API domain must be added there or the browser blocks it in production; `npm run dev` and `npm run preview` do not apply these headers.

### Styling

Tailwind v4 is configured in CSS, with no `tailwind.config.js`. Brand colors are defined in the `@theme` block of `src/index.css` (`primary`, `primary-dark`, `primary-darker`, `accent-*`) and duplicated in `:root`, so update both.
