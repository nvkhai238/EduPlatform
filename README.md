# 🎓 EduPlatform - Online Learning Platform

## Tổng Quan Dự Án

Nền tảng học trực tuyến tương tự Coursera, cho phép:

- Giáo viên đăng video, tạo khóa học
- Học sinh học tập, theo dõi tiến độ
- Tích hợp AI: gợi ý khóa học, chatbot hỗ trợ, tự động đánh giá

## Tech Stack

### Frontend

- **React 18** + TypeScript
- **Vite** - Build tool
- **TailwindCSS** - Styling
- **React Query** - Data fetching
- **Zustand** - State management
- **React Router** - Routing

### Backend

- **NestJS** - Framework
- **TypeScript**
- **PostgreSQL** - Main database
- **Redis** - Caching & Sessions
- **Prisma** - ORM
- **JWT** - Authentication

### AI Integration

- **OpenAI API** - ChatGPT integration
- **LangChain** - AI orchestration
- **Vector DB** - Course recommendations

### DevOps

- **Docker** - Containerization
- **GitHub Actions** - CI/CD
- **AWS S3** - Video storage
- **Socket.io** - Real-time features

## Project Structure

```
eduplatform/
├── frontend/          # React application
├── backend/           # NestJS API
├── docs/              # Documentation
└── docker-compose.yml # Development environment
```

## 🔧 Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis
- npm or yarn

### Installation

```bash
# Clone repository
git clone <your-repo>
cd eduplatform

# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install

# Setup environment variables
cp .env.example .env

# Start development
docker-compose up -d
```

## Features Roadmap

### Phase 1: Core Features (Tháng 1-2)

- ✅ User authentication (Student/Teacher/Admin)
- ✅ Course CRUD operations
- ✅ Video upload & streaming
- ✅ Basic course enrollment

### Phase 2: Learning Features (Tháng 3-4)

- ✅ Progress tracking
- ✅ Quizzes & assignments
- ✅ Certificates
- ✅ Discussion forums

### Phase 3: AI Integration (Tháng 5-6)

- ✅ AI chatbot support
- ✅ Course recommendations
- ✅ Auto-grading with AI
- ✅ Content summarization

### Phase 4: Advanced Features (Tháng 7+)

- ✅ Live streaming classes
- ✅ Payment integration
- ✅ Analytics dashboard
- ✅ Mobile app

## Development Team

- nvkhai238 Code Lỏ

## 📄 License

MIT License

# EduPlatform

An online learning app with AI support

## Core Logic & AI Architecture

The platform operates through a **Multi-Agent Collaboration & Reasoning** framework, ensuring that every learning path is both logically structured and highly adaptive:

- **Data Ingestion & Profiling:** The system analyzes the user's current skill level, professional interests, and objectives to create a baseline profile.
- **Long-Chain Reasoning (Path Planning):** Leveraging LLM-based reasoning, the system decomposes complex subjects (e.g., "Full-stack Development") into a sequential chain of micro-competencies. It evaluates prerequisite dependencies to ensure a solid foundational understanding before moving to advanced topics.
- **Adaptive Feedback Loop:** An integrated **Optimization Agent** monitors learner progress and assessment performance in real-time. If a knowledge gap is identified, the logic triggers an automated "re-routing" mechanism, suggesting supplementary materials or adjusting the difficulty of upcoming milestones.
- **Intelligent Resource Mapping:** The architecture seamlessly maps platform resources (videos, technical documentation, and quizzes) to the generated roadmap, making every step of the journey actionable and goal-oriented.
