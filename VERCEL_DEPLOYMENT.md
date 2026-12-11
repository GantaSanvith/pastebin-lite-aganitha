# Vercel deployment quick guide

1. Push this folder to a **private** GitHub repository.
2. In Vercel, choose **Add New → Project** and import the private repository.
3. Framework preset: Next.js. Build command: `npm run build`. Install command: `npm install`.
4. Add environment variables for Production (and Preview if you intend to test previews):
   - `DATABASE_URL` = Neon connection string
   - `NEXT_PUBLIC_APP_URL` = your production URL, without a trailing slash
   - `TEST_MODE` = `0`
5. Deploy.
6. Visit `/api/healthz`. A healthy deployment returns `{"ok":true}`.
7. Create a paste from the home page, open the returned URL, then test the API with curl.

Do not commit `.env.local`, database credentials, or assessment-specific material to a public repository.
