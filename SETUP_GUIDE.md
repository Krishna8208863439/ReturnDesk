# ReturnDesk - Complete Setup Guide

This guide walks you through setting up ReturnDesk from scratch on your local machine.

## Prerequisites

Before starting, ensure you have:

1. **Node.js 18 or higher** - [Download](https://nodejs.org/)
2. **npm** (comes with Node.js)
3. **PostgreSQL 14 or higher** - [Download](https://www.postgresql.org/download/)
4. **Git** - [Download](https://git-scm.com/)
5. A code editor (VS Code recommended)

## Quick Start (5 Minutes)

If you already have PostgreSQL running:

```bash
# 1. Clone and install
cd returndesk
npm install

# 2. Setup database
createdb returndesk

# 3. Configure environment (edit .env if needed)
cp .env.example .env

# 4. Initialize database
npm run db:push

# 5. Seed with sample data
npm run db:seed

# 6. Start development server
npm run dev
```

Visit http://localhost:3000

---

## Detailed Setup Instructions

### Step 1: Install PostgreSQL

#### Windows

1. Download PostgreSQL from https://www.postgresql.org/download/windows/
2. Run the installer
3. Remember your postgres user password
4. Keep default port (5432)
5. Install pgAdmin (included) for database management

#### macOS

Using Homebrew:
```bash
brew install postgresql@14
brew services start postgresql@14
createuser -s postgres
```

#### Linux (Ubuntu/Debian)

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo -u postgres createuser --superuser $USER
```

### Step 2: Create the Database

Using command line:
```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE returndesk;

# Exit
\q
```

Or using pgAdmin:
1. Open pgAdmin
2. Connect to PostgreSQL
3. Right-click "Databases" → "Create" → "Database"
4. Name it "returndesk"
5. Click "Save"

### Step 3: Clone the Repository

```bash
# Navigate to your projects folder
cd C:\Projects  # Windows
cd ~/Projects   # macOS/Linux

# Clone the repository
git clone <your-repository-url>
cd returndesk
```

### Step 4: Install Dependencies

```bash
npm install
```

This installs:
- Next.js and React
- Prisma ORM
- TypeScript
- Tailwind CSS
- Form libraries
- Testing frameworks

### Step 5: Configure Environment Variables

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Open `.env` in your editor and update it:

```env
# If using default PostgreSQL settings:
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/returndesk"
DIRECT_URL="postgresql://postgres:your_password@localhost:5432/returndesk"
```

Replace `your_password` with your actual PostgreSQL password.

**Connection String Format:**
```
postgresql://USERNAME:PASSWORD@HOST:PORT/DATABASE_NAME
```

### Step 6: Initialize the Database

Push the database schema:
```bash
npm run db:push
```

You should see:
```
✔ Your database is now in sync with your schema.
```

This creates all tables, indexes, and constraints defined in `prisma/schema.prisma`.

### Step 7: Seed the Database

Populate with sample data:
```bash
npm run db:seed
```

You should see:
```
🌱 Starting seed...
✅ Cleared existing data
✅ Created 35 return requests with notes

📊 Database Statistics:
   Total Requests: 35
   Open: 7
   In Review: 7
   Approved: 7
   Completed: 7
   Rejected: 7
   Total Notes: 11

🎉 Seed completed successfully!
```

### Step 8: Start the Development Server

```bash
npm run dev
```

The application will start on http://localhost:3000

You should see:
```
▲ Next.js 16.4.6
- Local:        http://localhost:3000
✓ Ready in 2.5s
```

### Step 9: Verify Installation

Open http://localhost:3000 in your browser.

You should see:
1. ✅ Dashboard with statistics showing 35 total requests
2. ✅ Navigation bar with "Dashboard", "All Requests", and "New Request"
3. ✅ Statistics cards showing request counts by status

Test the application:
1. Click "All Requests" to see the list
2. Use search and filters
3. Click "New Request" to create a request
4. View request details
5. Edit a request
6. Add notes
7. Change status

---

## Troubleshooting

### Cannot Connect to Database

**Error:** `Database does not exist on the database server`

**Solutions:**
1. Check if PostgreSQL is running:
   ```bash
   # Windows
   services.msc  # Look for "postgresql"
   
   # macOS
   brew services list
   
   # Linux
   sudo systemctl status postgresql
   ```

2. Verify database exists:
   ```bash
   psql -U postgres -l
   ```

3. Check connection string in `.env`

### Port 3000 Already in Use

**Error:** `Port 3000 is already in use`

**Solutions:**
1. Kill the process using port 3000:
   ```bash
   # Windows
   netstat -ano | findstr :3000
   taskkill /PID <PID> /F
   
   # macOS/Linux
   lsof -ti:3000 | xargs kill -9
   ```

2. Or use a different port:
   ```bash
   PORT=3001 npm run dev
   ```

### Prisma Client Not Generated

**Error:** `Cannot find module '@prisma/client'`

**Solution:**
```bash
npx prisma generate
```

### Module Not Found Errors

**Error:** Various `Cannot find module` errors

**Solutions:**
1. Delete `node_modules` and `package-lock.json`:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

2. Clear Next.js cache:
   ```bash
   rm -rf .next
   npm run dev
   ```

### Database Schema Out of Sync

**Error:** `Your database is not in sync with your schema`

**Solution:**
```bash
npm run db:push
```

---

## Project Structure Overview

```
returndesk/
├── app/                    # Next.js pages and routes
│   ├── api/               # Backend API endpoints
│   ├── requests/          # Request pages
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Dashboard
├── components/            # Reusable UI components
├── lib/                   # Backend logic
│   ├── db.ts             # Database client
│   ├── errors/           # Error classes
│   ├── services/         # Business logic
│   ├── utils/            # Utilities
│   └── validations/      # Input validation
├── prisma/               # Database configuration
│   ├── schema.prisma    # Database schema
│   └── seed.ts          # Seed script
├── tests/                # Test files
├── .env                  # Environment variables (create this)
├── .env.example          # Template
└── package.json          # Dependencies
```

---

## Available Scripts

```bash
# Development
npm run dev              # Start dev server (port 3000)

# Database
npm run db:push          # Push schema changes
npm run db:migrate       # Create migration
npm run db:seed          # Seed database
npm run db:studio        # Open Prisma Studio GUI

# Testing
npm test                 # Run tests
npm run test:watch       # Watch mode
npm run test:coverage    # With coverage

# Production
npm run build            # Build for production
npm start                # Start production server

# Code Quality
npm run lint             # Run ESLint
```

---

## Development Workflow

### Making Schema Changes

1. Edit `prisma/schema.prisma`
2. Push changes:
   ```bash
   npm run db:push
   ```
3. Regenerate Prisma Client (automatic on push)

### Adding a New Feature

1. Create components in `components/`
2. Add pages in `app/`
3. Create API routes in `app/api/`
4. Add business logic in `lib/services/`
5. Test manually and with automated tests

### Debugging

1. **Backend API**: Check terminal output for logs
2. **Frontend**: Use browser DevTools
3. **Database**: Use Prisma Studio:
   ```bash
   npm run db:studio
   ```
4. **Network**: Check Network tab in DevTools

---

## Next Steps

After setup:

1. **Explore the codebase**: Start with `app/page.tsx` for the dashboard
2. **Review the README**: Detailed feature documentation
3. **Check DEPLOYMENT.md**: For production deployment
4. **Run tests**: `npm test` to verify everything works
5. **Customize**: Modify according to your needs

---

## Getting Help

If you encounter issues:

1. **Check this guide** for common problems
2. **Review error messages** carefully
3. **Check logs** in the terminal
4. **Inspect database** with Prisma Studio
5. **Search documentation**:
   - [Next.js Docs](https://nextjs.org/docs)
   - [Prisma Docs](https://www.prisma.io/docs)
   - [PostgreSQL Docs](https://www.postgresql.org/docs/)

---

## System Requirements

**Minimum:**
- 4GB RAM
- 2GB free disk space
- Node.js 18+
- PostgreSQL 14+

**Recommended:**
- 8GB RAM
- 5GB free disk space
- Node.js 20+
- PostgreSQL 15+
- SSD storage

---

## Success Checklist

After completing setup, verify:

- [ ] PostgreSQL is running
- [ ] Database "returndesk" exists
- [ ] `.env` file is configured
- [ ] Dependencies installed (`node_modules/` exists)
- [ ] Database schema is pushed
- [ ] Seed data is loaded
- [ ] Development server starts without errors
- [ ] Dashboard loads at http://localhost:3000
- [ ] Can view all requests
- [ ] Can create new requests
- [ ] Can view request details
- [ ] Can edit and update requests
- [ ] Can add notes
- [ ] Can transition statuses
- [ ] Search and filters work

---

**Congratulations!** 🎉 ReturnDesk is now running on your machine.

For deployment to production, see [DEPLOYMENT.md](./DEPLOYMENT.md).
