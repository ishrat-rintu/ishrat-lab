# Ishrat Lab

The portfolio of Ishrat Jahan Rintu, Software Engineer. A single page built with Next.js
(App Router), React, TypeScript, Three.js, GSAP and CSS Modules, with no paid services.

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in EMAIL_PASSWORD
npm run dev                  # http://localhost:3000
```

Checks before deploying: `npm run typecheck`, `npm run lint` and `npm run build`.

## Editing content

| What | Where |
|---|---|
| Projects, experience, education, skills, awards | [src/data.ts](src/data.ts) |
| Headings and prose | [src/content/copy.ts](src/content/copy.ts) |
| Links, email, navigation | [src/content/site.ts](src/content/site.ts) |
| Project groups and featured write-ups | [src/content/work.ts](src/content/work.ts) |
| Résumé download | `public/MstIshratJahanRintu_Resume.pdf` |

**Add a project:** add an entry to `projects` in `data.ts` with a `slug`, a one-line `line` and
a `category` (`professional`, `research`, `independent` or `experiment`). It appears in that
group with a standard detail panel. For a custom layout, add its slug to `FeaturedSlug` and an
entry to `featured` in `work.ts`, and its component to `ROOMS` in `components/work/Work.tsx`.

**Add thesis details:** fill `method`, `hardware`, `models` or `results` on `thesis` in
`data.ts`. The thesis row becomes openable and shows whatever is filled in.

**Add an experiment:** add an entry to [src/content/playground.ts](src/content/playground.ts)
and its component to `VIEWS` in `components/playground/Experiments.tsx`.

## Contact form

`POST /api/contact` sends mail over SMTP using the `EMAIL_*` variables listed in
[.env.example](.env.example). Set the same variables on the hosting provider, otherwise the
form reports that the email service is not configured. For Gmail, use an app password.

## Deploying

The site is static apart from the contact route, so it fits Vercel's free plan.

1. In the Vercel account that should own the site, import this repository. No build settings
   need changing.
2. Add the `EMAIL_*` variables.
3. Check the deployment's own `vercel.app` address: send a message through the form, then open
   `/robots.txt` and `/sitemap.xml`.
4. Only then move the domain (with and without `www`): remove it from the old project and add it
   to the new one. Keep the old project for a while, so the domain can be moved back.

## Notes

- [Design system](docs/design-system.md)
- [Migration and preservation checklist](docs/migration-checklist.md)
