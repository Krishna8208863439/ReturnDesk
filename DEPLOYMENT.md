# ReturnDesk Deployment Guide

This guide provides step-by-step instructions for deploying ReturnDesk to production.

## Prerequisites

- Vercel account (free tier available)
- PostgreSQL database (Neon or Supabase recommended)
- Git repository (GitHub, GitLab, or Bitbucket)

## Option 1: Deploy to Vercel with Neon PostgreSQL

### Step 1: Create a Neon PostgreSQL Database

1. Go to [Neon](https://neon.tech/) and sign up for a free account
2. Create a new project
3. Create a new database named `returndesk`
4. Copy your connection string - you'll need two variants:
   - **Pooled connection** (for serverless functions): `postgresql://...?sslmode=require`
   - **Direct connection** (for migrations): `postgresql://...?sslmode=require&connect_timeout=10`

### Step 2: Deploy to Vercel

1. Push your code to GitHub:
```bash
git remote add origin https://github.com/YOUR_USERNAME/returndesk.git
git branch -M main
git push -u origin main
```

2. Go to [Vercel](https://vercel.com/) and sign in
3. Click "Add New Project"
4. Import your GitHub repository
5. Configure your project:
   - Framework Preset: **Next.js**
   - Root Directory: `./` (or `returndesk` if you kept the subdirectory)
   - Build Command: `npm run build`
   - Output Directory: `.next`

### Step 3: Configure Environment Variables

In Vercel project settings, add these environment variables:

```env
DATABASE_URL=your_pooled_connection_string_here
DIRECT_URL=your_direct_connection_string_here
```

**Important:** Use the **pooled connection** for `DATABASE_URL` and the **direct connection** for `DIRECT_URL`.

### Step 4: Run Database Migrations

You have two options:

**Option A: Local migration (recommended)**
```bash
# Set environment variables locally
export DATABASE_URL="your_direct_connection_string_here"
export DIRECT_URL="your_direct_connection_string_here"

# Run migrations
npx prisma db push

# Seed the database (optional)
npm run db:seed
```

**Option B: Vercel CLI**
```bash
# Install Vercel CLI
npm i -g vercel

# Pull environment variables
vercel env pull .env.production

# Run migrations
npx prisma db push

# Seed database
npm run db:seed
```

### Step 5: Redeploy

After running migrations, trigger a new deployment in Vercel:
```bash
git commit --allow-empty -m "Trigger redeploy"
git push
```

Or use the Vercel dashboard to redeploy.

### Step 6: Verify Deployment

1. Visit your deployed URL (e.g., `https://returndesk.vercel.app`)
2. Check the dashboard loads
3. Test creating a new request
4. Verify all features work

---

## Option 2: Deploy to Vercel with Supabase PostgreSQL

### Step 1: Create a Supabase PostgreSQL Database

1. Go to [Supabase](https://supabase.com/) and sign up
2. Create a new project
3. Set a strong database password
4. Wait for the database to initialize
5. Go to **Settings** → **Database**
6. Copy the **Connection String** (URI format)
7. Replace `[YOUR-PASSWORD]` with your actual password

Your connection string will look like:
```
postgresql://postgres:[YOUR-PASSWORD]@db.xxx.supabase.co:5432/postgres
```

### Step 2: Deploy to Vercel

Follow the same steps as Option 1, but use your Supabase connection string for both `DATABASE_URL` and `DIRECT_URL`.

### Step 3: Run Migrations

Same as Option 1, using your Supabase connection string.

---

## Option 3: Deploy to Other Platforms

### Railway

1. Sign up at [Railway](https://railway.app/)
2. Create a new project
3. Add a PostgreSQL database
4. Add your Next.js application
5. Set environment variables
6. Railway automatically runs builds and deployments

### Render

1. Sign up at [Render](https://render.com/)
2. Create a PostgreSQL database
3. Create a new Web Service
4. Connect your GitHub repository
5. Set build command: `npm install && npm run build`
6. Set start command: `npm start`
7. Add environment variables

---

## Post-Deployment Checklist

- [ ] Database is accessible and contains tables
- [ ] Environment variables are set correctly
- [ ] Application builds successfully
- [ ] Homepage loads without errors
- [ ] Dashboard shows statistics
- [ ] Can create new requests
- [ ] Can view request details
- [ ] Can edit requests (Open/In Review status)
- [ ] Can add notes
- [ ] Can transition request statuses
- [ ] Can approve requests with resolution
- [ ] Can remove eligible requests
- [ ] Search and filtering work
- [ ] Pagination works
- [ ] API endpoints return proper responses

---

## Troubleshooting

### "Database does not exist" Error

**Problem:** Prisma can't connect to the database.

**Solutions:**
1. Verify `DATABASE_URL` is set correctly
2. Check if the database exists on the server
3. Test connection with `npx prisma db push`
4. Ensure your IP is allowed (some providers have IP restrictions)

### "Cannot find module '@prisma/client'" Error

**Problem:** Prisma Client not generated.

**Solution:**
Add a postinstall script (already included in package.json):
```json
{
  "scripts": {
    "postinstall": "prisma generate"
  }
}
```

### Build Fails During Static Generation

**Problem:** Next.js tries to prerender pages that require runtime data.

**Solution:** Already handled with `experimental.dynamicIO` in next.config.ts.

### Connection Pool Exhausted

**Problem:** Too many database connections.

**Solutions:**
1. Use connection pooling (Neon and Supabase provide this)
2. Use `DATABASE_URL` with pooled connection string
3. Ensure Prisma client is a singleton (already implemented in `lib/db.ts`)

### Slow API Responses

**Problem:** Cold starts or slow queries.

**Solutions:**
1. Upgrade to a paid database plan
2. Add database indexes (already included in schema)
3. Use Vercel Pro for better performance
4. Enable connection pooling

---

## Scaling Considerations

### For High Traffic

1. **Database Connection Pooling**: Essential for serverless
2. **Database Indexes**: Already implemented on frequently queried fields
3. **Caching**: Consider adding Redis for frequently accessed data
4. **CDN**: Vercel provides this automatically
5. **Database Replication**: Use read replicas for heavy read operations

### For Large Teams

1. **Authentication**: Add NextAuth.js for user management
2. **Role-Based Access Control**: Implement agent roles and permissions
3. **Audit Logging**: Track all changes for compliance
4. **Rate Limiting**: Protect API endpoints from abuse

---

## Monitoring and Maintenance

### Recommended Tools

- **Vercel Analytics**: Built-in performance monitoring
- **Sentry**: Error tracking
- **Datadog** or **New Relic**: Application performance monitoring
- **Prisma Optimize**: Database query performance insights

### Database Backups

**Neon:**
- Automatic backups included
- Point-in-time recovery available on paid plans

**Supabase:**
- Daily automatic backups on Pro plan
- Manual backups via dashboard

**Best Practice:**
```bash
# Manual backup command
pg_dump $DATABASE_URL > backup.sql

# Restore from backup
psql $DATABASE_URL < backup.sql
```

---

## Security Best Practices

1. **Never commit `.env` files** - Already in `.gitignore`
2. **Use strong database passwords** - Mix of letters, numbers, symbols
3. **Enable SSL for database connections** - Use `?sslmode=require`
4. **Rotate secrets regularly** - Database passwords, API keys
5. **Monitor for suspicious activity** - Set up alerts for unusual patterns
6. **Keep dependencies updated** - Run `npm audit fix` regularly

---

## Cost Estimation

### Free Tier (Development/Low Traffic)

- **Vercel**: Free for hobby projects
- **Neon**: Free tier (3GB storage, 1 compute unit)
- **Supabase**: Free tier (500MB database, unlimited API requests)
- **Total**: $0/month

### Production (Medium Traffic)

- **Vercel Pro**: $20/month
- **Neon Scale**: $19/month (10GB storage)
- **Total**: ~$40/month

### Enterprise (High Traffic)

- **Vercel Enterprise**: Custom pricing
- **Neon Business**: Starting at $69/month
- **Total**: $100+/month

---

## Support

For deployment issues:
- **Vercel**: https://vercel.com/docs
- **Neon**: https://neon.tech/docs
- **Supabase**: https://supabase.com/docs
- **Next.js**: https://nextjs.org/docs

For application-specific issues, refer to the README.md or raise an issue in the repository.
