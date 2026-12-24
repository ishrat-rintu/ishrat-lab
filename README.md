# Ishrat Jahan Rintu: Portfolio

A single-page portfolio built with Next.js (App Router), React, TypeScript and Tailwind CSS.

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in EMAIL_PASSWORD
npm run dev                  # http://localhost:3000
```

Checks before deploying: `npm run lint` and `npm run build`.

## Contact form

`POST /api/contact` sends mail over SMTP using the `EMAIL_*` variables listed in
[.env.example](.env.example). Set the same variables on the hosting provider, otherwise the
form reports that the email service is not configured. For Gmail, use an app password.

## Editing content

Projects, experience, education, skills and links all live in [src/data.ts](src/data.ts).
The downloadable résumé is `public/MstIshratJahanRintu_Resume.pdf`.
