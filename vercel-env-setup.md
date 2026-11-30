# Vercel Environment Variables Setup

After creating the Postgres database in Vercel, add these environment variables:

## Go to: https://vercel.com/krishnadevadkar-4830s-projects/return-desk/settings/environment-variables

Add the following (Vercel Postgres will auto-populate these):

1. **DATABASE_URL** = `POSTGRES_PRISMA_URL` (auto-populated by Vercel Postgres)
2. **DIRECT_URL** = `POSTGRES_URL_NON_POOLING` (auto-populated by Vercel Postgres)

Make sure to select:
- ✅ Production
- ✅ Preview
- ✅ Development

Then click "Save"

## After saving, redeploy:
```bash
vercel --prod
```
