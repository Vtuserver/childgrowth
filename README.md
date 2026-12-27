# ChildGrowth
Every child deserves a healthy start.

## Deploy
1. Push this folder to a GitHub repository.
2. MongoDB Atlas: create a free cluster and a database user with a strong password. Under Network Access, allow Vercel to connect (its addresses vary, so this usually means 0.0.0.0/0; rely on the strong password and a least-privilege user). Copy the connection string.
3. Vercel: import the repository (framework: Vite). Add MONGODB_URI and JWT_SECRET (a long random value), then deploy.
4. Test registration, login, adding a child and saving a measurement, using fictional data.

Local run: `npm install`, then `npx vercel dev` with the variables in `.env`.

## Before real use
- Compare results with WHO Anthro on known cases. This has not been done.
- Not yet built: ages 5-19, full landing/about/education pages, photos, password reset, photo uploads and other optional child fields, activity feed, print button, charts inside the PDF, login rate limiting, privacy policy and terms.
- Assessments are stored inside each measurement, not in a separate collection.
- Review Nigeria Data Protection Act duties (consent, privacy notice, data location).

WHO reference tables: github.com/WorldHealthOrganization/anthro
