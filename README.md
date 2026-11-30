# ReturnDesk - Returns Management System

A professional, full-stack returns and replacements management application built for online stores. ReturnDesk enables support agents to efficiently create, track, review, approve, and manage return requests with a clean, modern interface.

## 🚀 Features

### Core Functionality
- **Dashboard Overview** - View statistics for all request statuses at a glance
- **Request Management** - Create, view, edit, and remove return requests
- **Advanced Search & Filtering** - Search by customer, order, or reference with real-time filtering
- **Status Workflow** - Enforce proper status transitions with business rule validation
- **Notes System** - Add permanent, chronological notes to track request activity
- **Approval Workflow** - Set resolutions (Refund, Replacement, Store Credit) with validation
- **Soft Deletion** - Remove requests while preserving historical records

### Business Rules Enforced
1. **Status Lifecycle** - Strict transition rules (Open → In Review → Approved → Completed)
2. **Approval Requirements** - Resolution required; refund amount validated for refund resolutions
3. **Edit Restrictions** - Only Open and In Review requests can be edited
4. **Removal Rules** - Only Open and Rejected requests can be removed
5. **Duplicate Prevention** - No duplicate live requests for same order and item

## 🛠️ Technology Stack

### Frontend
- **Next.js 16** - React framework with App Router
- **React 19** - UI library
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **React Hook Form** - Form state management
- **Zod** - Schema validation
- **Lucide React** - Icon library

### Backend
- **Next.js API Routes** - Serverless API endpoints
- **Node.js** - Runtime environment
- **TypeScript** - Type-safe backend logic

### Database
- **PostgreSQL** - Production-grade relational database
- **Prisma ORM** - Type-safe database client and migrations
- **UUID** - Primary keys for distributed systems

## 📦 Installation

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL 14+ installed and running
- Git

### Setup Steps

1. **Clone the repository**
```bash
git clone <repository-url>
cd returndesk
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**

Create a `.env` file in the root directory:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/returndesk"
DIRECT_URL="postgresql://postgres:password@localhost:5432/returndesk"
```

Replace `postgres:password` with your PostgreSQL credentials.

4. **Create the database**
```bash
# Using psql
createdb returndesk

# Or via SQL
psql -U postgres
CREATE DATABASE returndesk;
```

5. **Run database migrations**
```bash
npm run db:push
```

6. **Seed the database**
```bash
npm run db:seed
```

This creates 35 sample requests with various statuses, reasons, and notes.

7. **Start the development server**
```bash
npm run dev
```

The application will be available at http://localhost:3000

## 📂 Project Structure

```
returndesk/
├── app/                      # Next.js App Router pages
│   ├── api/                  # API route handlers
│   │   ├── health/           # Health check endpoint
│   │   ├── requests/         # Request CRUD operations
│   │   │   └── [id]/         # Dynamic request routes
│   │   │       ├── notes/    # Note operations
│   │   │       └── transition/ # Status transitions
│   │   └── stats/            # Dashboard statistics
│   ├── requests/             # Frontend pages
│   │   ├── [id]/             # Request detail page
│   │   ├── new/              # Create request page
│   │   └── page.tsx          # Request list page
│   ├── layout.tsx            # Root layout with navigation
│   ├── page.tsx              # Dashboard homepage
│   └── globals.css           # Global styles
├── components/               # Reusable React components
│   ├── EmptyState.tsx
│   ├── ErrorMessage.tsx
│   ├── LoadingSpinner.tsx
│   ├── Navigation.tsx
│   └── StatusBadge.tsx
├── lib/                      # Backend business logic
│   ├── db.ts                 # Prisma client singleton
│   ├── errors/               # Custom error classes
│   │   └── AppError.ts
│   ├── services/             # Business logic services
│   │   ├── requestService.ts     # Request operations
│   │   └── statusTransition.ts   # Status validation
│   ├── utils/                # Utility functions
│   │   ├── apiResponse.ts    # API response helpers
│   │   └── reference.ts      # Reference generator
│   └── validations/          # Zod schemas
│       └── request.ts
├── prisma/                   # Prisma configuration
│   ├── schema.prisma         # Database schema
│   └── seed.ts               # Seed script
├── .env.example              # Environment template
├── package.json              # Dependencies
├── README.md                 # This file
├── tailwind.config.ts        # Tailwind configuration
└── tsconfig.json             # TypeScript configuration
```

## 🗄️ Database Schema

### ReturnRequest Table
- `id` - UUID primary key
- `reference` - Unique human-readable reference (e.g., RD-2026-0001)
- `customerName`, `customerEmail`, `customerPhone` - Customer details
- `orderNumber`, `itemName`, `itemSku`, `quantity` - Order details
- `reason` - Return reason (enum)
- `status` - Request status (enum)
- `resolution` - Resolution type (enum, nullable)
- `refundAmount` - Refund amount (decimal, nullable)
- `createdAt`, `updatedAt`, `deletedAt` - Timestamps

### ReturnNote Table
- `id` - UUID primary key
- `requestId` - Foreign key to ReturnRequest
- `content` - Note text
- `authorName` - Note author
- `createdAt` - Timestamp

### Enums
- **RequestStatus**: OPEN, IN_REVIEW, APPROVED, REJECTED, COMPLETED
- **ReturnReason**: DEFECTIVE, WRONG_ITEM, NOT_AS_DESCRIBED, NO_LONGER_NEEDED, SIZE_ISSUE, DAMAGED_IN_SHIPPING, OTHER
- **Resolution**: REFUND, REPLACEMENT, STORE_CREDIT

## 🔄 Status Workflow

```
OPEN → IN_REVIEW → APPROVED → COMPLETED
           ↓
        REJECTED
```

### Allowed Transitions
- OPEN → IN_REVIEW
- IN_REVIEW → APPROVED (requires resolution)
- IN_REVIEW → REJECTED
- APPROVED → COMPLETED

### Terminal States
- REJECTED (final)
- COMPLETED (final)

## 🔐 Business Logic

### Approval Requirements
When transitioning to APPROVED status:
- A resolution must be specified (REFUND, REPLACEMENT, or STORE_CREDIT)
- If resolution is REFUND, a positive refund amount is required
- If resolution is REPLACEMENT or STORE_CREDIT, refund amount must be null

### Edit Restrictions
- Requests can only be edited in OPEN or IN_REVIEW status
- Once APPROVED, REJECTED, or COMPLETED, customer and item details are locked
- Notes can be added at any status

### Removal Rules
- Only OPEN and REJECTED requests can be removed
- Removal is soft deletion (sets `deletedAt` timestamp)
- Historical data is preserved

### Duplicate Prevention
- No two live requests can exist for the same order and item
- A request is "live" if status is not REJECTED or COMPLETED
- Enforced at application level during creation

## 📡 API Endpoints

### Requests
- `GET /api/requests` - List requests with pagination, search, and filters
- `POST /api/requests` - Create a new request
- `GET /api/requests/:id` - Get request details
- `PATCH /api/requests/:id` - Update request (editable fields only)
- `DELETE /api/requests/:id` - Soft delete request
- `POST /api/requests/:id/transition` - Change request status
- `POST /api/requests/:id/notes` - Add a note

### Statistics
- `GET /api/stats` - Dashboard statistics

### Health
- `GET /api/health` - Health check

### Response Format

**Success Response:**
```json
{
  "success": true,
  "data": {},
  "message": "Operation successful"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description"
  }
}
```

## 🧪 Testing

Run the test suite:
```bash
npm test
```

(Note: Test implementation would go in a `tests/` directory with Jest or Vitest)

## 🚀 Deployment

### Quick Deploy (Recommended)

**Deploy to Render (One Click):**

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Krishna8208863439/ReturnDesk)

This will automatically:
- ✅ Create a free PostgreSQL database
- ✅ Deploy the Next.js application
- ✅ Run database migrations
- ✅ Set up environment variables
- ✅ Provide a live URL

### Manual Deployment to Render

1. Go to [Render.com](https://render.com) and sign in with GitHub
2. Click **"New +"** → **"Blueprint"**
3. Connect to repository: **Krishna8208863439/ReturnDesk**
4. Click **"Apply"**
5. Wait 3-5 minutes for deployment to complete
6. Your app will be live at: `https://returndesk.onrender.com`

### Environment Variables (Auto-configured by Render)
- `DATABASE_URL` - PostgreSQL connection string (from render.yaml)
- `POSTGRES_URL` - PostgreSQL connection string (from render.yaml)
- `NODE_ENV` - production
- `PORT` - 10000

### Database Setup (Neon or Supabase)

1. **Create a PostgreSQL database** on Neon or Supabase
2. **Copy the connection string**
3. **Update production environment variables:**
```env
DATABASE_URL="postgresql://user:password@host:5432/database"
DIRECT_URL="postgresql://user:password@host:5432/database"
```

### Vercel Deployment

1. **Build the application:**
```bash
npm run build
```

2. **Deploy to Vercel:**
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

3. **Configure environment variables in Vercel dashboard**
4. **Run migrations in production:**
```bash
# Using Vercel CLI with production environment
vercel env pull .env.production
npx prisma migrate deploy
```

5. **Seed production database (optional):**
```bash
npm run db:seed
```

## 📊 Database Commands

```bash
# Generate Prisma Client
npx prisma generate

# Push schema changes without migration
npm run db:push

# Create a new migration
npm run db:migrate

# Seed the database
npm run db:seed

# Open Prisma Studio (database GUI)
npm run db:studio

# Reset database (caution: deletes all data)
npx prisma migrate reset
```

## 🎨 UI Design

ReturnDesk features a professional SaaS-style interface:
- Clean white and gray color scheme
- Indigo accent colors for primary actions
- Professional typography with the Inter font family
- Responsive design supporting mobile devices (375px minimum width)
- Clear status badges with color coding
- Intuitive navigation and action buttons
- Accessible form controls and error messages

## 🏗️ Architecture

### Separation of Concerns
- **Components** - Reusable UI elements
- **Pages** - Next.js routes and page logic
- **Services** - Business logic layer
- **API Routes** - HTTP handlers
- **Validations** - Input validation schemas
- **Errors** - Custom error types

### Type Safety
- Full TypeScript coverage
- Prisma-generated types for database models
- Zod schemas for runtime validation
- Type-safe API responses

### Performance
- Server-side pagination and filtering
- Database indexes on frequently queried fields
- Efficient query patterns with Prisma
- Optimistic UI updates where appropriate

## ⚙️ Configuration Files

- **prisma/schema.prisma** - Database schema definition
- **tailwind.config.ts** - Tailwind CSS configuration
- **tsconfig.json** - TypeScript compiler options
- **next.config.ts** - Next.js configuration
- **.env** - Environment variables (not committed)
- **.env.example** - Environment variable template

## 🤝 Contributing

This project was created as an internship assignment. For contributions:
1. Fork the repository
2. Create a feature branch
3. Make your changes with clear commit messages
4. Test thoroughly
5. Submit a pull request

## 📝 License

This project is part of an internship assignment.

## 👤 Author

Created as a full-stack internship assignment demonstrating:
- Modern React and Next.js development
- RESTful API design
- PostgreSQL database modeling
- Business logic implementation
- Type-safe development practices
- Professional UI/UX design

## 🐛 Known Issues

None currently documented.

## 🔮 Future Enhancements

Potential features for future development:
- User authentication and role-based access control
- Email notifications for status changes
- File upload for return documentation
- Bulk operations on requests
- Advanced reporting and analytics
- Export to CSV/PDF
- Audit log for all changes
- Multi-language support

## 📞 Support

For questions or issues related to this assignment, please contact the project author.

---

**Built with ❤️ using Next.js, TypeScript, PostgreSQL, and Prisma**
