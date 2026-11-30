# ReturnDesk - Render Deployment Guide

## Automated Deployment to Render

### One-Click Deploy Button

Click this button to deploy automatically:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Krishna8208863439/ReturnDesk)

### Manual Deployment Steps

1. **Go to Render.com**: https://render.com
2. **Sign Up/Login** with GitHub
3. **Click "New +" → "Blueprint"**
4. **Connect Repository**: Krishna8208863439/ReturnDesk
5. **Click "Apply"**

Render will automatically:
- ✅ Create PostgreSQL database
- ✅ Deploy Next.js application
- ✅ Run database migrations
- ✅ Provide live URL

### Expected URL Format
Your app will be available at: `https://returndesk.onrender.com` (or similar)

### Post-Deployment
- Database migrations run automatically
- Application starts on port 3000
- Health checks enabled
- Auto-deploy on git push enabled

## Environment Variables (Auto-configured)
- `DATABASE_URL` - PostgreSQL connection string
- `POSTGRES_URL` - PostgreSQL connection string
- `NODE_ENV` - production

## Troubleshooting
If deployment fails:
1. Check build logs in Render dashboard
2. Verify DATABASE_URL is set
3. Ensure migrations ran successfully
4. Check application logs

## Support
For issues, check: https://render.com/docs
