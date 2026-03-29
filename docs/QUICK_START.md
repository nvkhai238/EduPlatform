# 🚀 Quick Start Guide

## Prerequisites

Ensure you have installed:

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **PostgreSQL** 14+ ([Download](https://www.postgresql.org/download/))
- **Git** ([Download](https://git-scm.com/))
- **Docker** (Optional, [Download](https://www.docker.com/))

## Installation

### 1. Clone & Install

```bash
# Navigate to project directory
cd eduplatform

# Install all dependencies
npm run install:all
```

### 2. Setup Environment Variables

#### Backend (.env)

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
DATABASE_URL="postgresql://eduplatform:eduplatform123@localhost:5432/eduplatform"
JWT_SECRET="your-super-secret-key-here"
OPENAI_API_KEY="your-openai-api-key"
```

#### Frontend (.env)

```bash
cd frontend
cp src/.env.example .env
```

Edit `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000
```

### 3. Setup Database

```bash
cd backend

# Run Prisma migrations
npx prisma migrate dev --name init

# Generate Prisma client
npx prisma generate

# (Optional) Seed database
npx prisma db seed
```

## Running the Application

### Option 1: With Docker (Recommended) 🐳

```bash
# Start all services
docker-compose up

# Or run in background
docker-compose up -d

# Stop services
docker-compose down
```

### Option 2: Manual Start

**Terminal 1 - Backend:**

```bash
cd backend
npm run start:dev
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm run dev
```

**Terminal 3 - Database (if not using Docker):**

```bash
# Start PostgreSQL service
# Windows: Services → PostgreSQL → Start
# Mac: brew services start postgresql
# Linux: sudo systemctl start postgresql
```

## Access the Application

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3000
- **API Documentation:** http://localhost:3000/api/docs
- **PostgreSQL:** localhost:5432

## Testing the Setup

1. Open http://localhost:5173
2. Click "Sign Up" and create an account
3. Login with your credentials
4. Explore the platform!

## Common Issues

### Database Connection Error

```bash
# Check PostgreSQL is running
psql -U postgres

# If database doesn't exist
createdb eduplatform
```

### Port Already in Use

```bash
# Find and kill process on port 3000
# Windows:
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Mac/Linux:
lsof -ti:3000 | xargs kill -9
```

### Prisma Client Not Generated

```bash
cd backend
npx prisma generate
```

## Available Scripts

### Root

- `npm run install:all` - Install all dependencies
- `npm run dev` - Start with Docker
- `npm run build` - Build both frontend & backend

### Frontend

- `npm run dev` - Start dev server
- `npm run build` - Production build
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Backend

- `npm run start:dev` - Start in watch mode
- `npm run build` - Build for production
- `npm run start:prod` - Start production server
- `npm run test` - Run tests

## Next Steps

1. ✅ Setup complete!
2. 📚 Read [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md)
3. 🎨 Customize the UI
4. 🔧 Implement features from roadmap
5. 🚀 Deploy to production

## Need Help?

- Check the [Development Plan](./DEVELOPMENT_PLAN.md)
- Review API docs at http://localhost:3000/api/docs
- Check backend logs in terminal
- Verify environment variables

Happy coding! 🎉
