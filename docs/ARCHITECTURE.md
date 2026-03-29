# 🏗️ EduPlatform Architecture

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Browser    │  │    Mobile    │  │   Desktop    │          │
│  │   (React)    │  │  (React N.)  │  │   (Electron) │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
│         │                 │                  │                   │
│         └─────────────────┴──────────────────┘                   │
│                           │                                      │
│                           ▼                                      │
│              ┌────────────────────────┐                          │
│              │   React Application    │                          │
│              │  - React Router        │                          │
│              │  - React Query         │                          │
│              │  - Zustand Store       │                          │
│              │  - TailwindCSS         │                          │
│              └────────────┬───────────┘                          │
└───────────────────────────┼──────────────────────────────────────┘
                            │
                            │ HTTPS/WSS
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      APPLICATION LAYER                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │              NestJS API Gateway (Port 3000)                 │ │
│  │  ┌──────────────────────────────────────────────────────┐  │ │
│  │  │                    Middleware                         │  │ │
│  │  │  • Authentication (JWT)                              │  │ │
│  │  │  • Validation (class-validator)                      │  │ │
│  │  │  • Rate Limiting                                     │  │ │
│  │  │  • CORS                                              │  │ │
│  │  │  • Logging                                           │  │ │
│  │  └──────────────────────────────────────────────────────┘  │ │
│  │                                                             │ │
│  │  ┌─────────────────── Modules ─────────────────────────┐  │ │
│  │  │                                                      │  │ │
│  │  │  ┌─────────┐  ┌─────────┐  ┌──────────┐            │  │ │
│  │  │  │  Auth   │  │ Users   │  │ Courses  │            │  │ │
│  │  │  │ Module  │  │ Module  │  │  Module  │            │  │ │
│  │  │  └─────────┘  └─────────┘  └──────────┘            │  │ │
│  │  │                                                      │  │ │
│  │  │  ┌─────────┐  ┌─────────┐  ┌──────────┐            │  │ │
│  │  │  │ Videos  │  │Enrollm. │  │    AI    │            │  │ │
│  │  │  │ Module  │  │ Module  │  │  Module  │            │  │ │
│  │  │  └─────────┘  └─────────┘  └──────────┘            │  │ │
│  │  │                                                      │  │ │
│  │  │  ┌─────────┐  ┌─────────┐  ┌──────────┐            │  │ │
│  │  │  │Payments │  │  Chat   │  │Analytics │            │  │ │
│  │  │  │ Module  │  │ Module  │  │  Module  │            │  │ │
│  │  │  └─────────┘  └─────────┘  └──────────┘            │  │ │
│  │  └──────────────────────────────────────────────────────┘  │ │
│  │                                                             │ │
│  │  ┌────────────── WebSocket Gateway ──────────────────┐     │ │
│  │  │  • Real-time chat                                 │     │ │
│  │  │  • Live notifications                             │     │ │
│  │  │  • Progress updates                               │     │ │
│  │  └───────────────────────────────────────────────────┘     │ │
│  └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────┬───────────────────────────────────────┘
                           │
                  ┌────────┴────────┐
                  │                 │
                  ▼                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                        DATA LAYER                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────┐      ┌──────────────────┐                │
│  │   PostgreSQL     │      │      Redis       │                │
│  │   (Port 5432)    │      │   (Port 6379)    │                │
│  ├──────────────────┤      ├──────────────────┤                │
│  │ • Users          │      │ • Sessions       │                │
│  │ • Courses        │      │ • Cache          │                │
│  │ • Videos         │      │ • Job Queue      │                │
│  │ • Enrollments    │      │ • Real-time data │                │
│  │ • Progress       │      └──────────────────┘                │
│  │ • Certificates   │                                           │
│  └──────────────────┘                                           │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                     EXTERNAL SERVICES                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   AWS S3     │  │   OpenAI     │  │    Stripe    │          │
│  │ Video Storage│  │  GPT-4 API   │  │   Payments   │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  SendGrid    │  │   Twilio     │  │  Cloudinary  │          │
│  │    Email     │  │     SMS      │  │Image/Video   │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Diagram

### User Authentication Flow

```
┌─────────┐                ┌─────────┐                ┌──────────┐
│ Client  │                │   API   │                │ Database │
└────┬────┘                └────┬────┘                └────┬─────┘
     │                          │                          │
     │  POST /auth/register     │                          │
     │ ───────────────────────> │                          │
     │                          │  Hash password           │
     │                          │ ──────────┐              │
     │                          │           │              │
     │                          │ <─────────┘              │
     │                          │                          │
     │                          │  Create user             │
     │                          │ ───────────────────────> │
     │                          │                          │
     │                          │  User created            │
     │                          │ <─────────────────────── │
     │                          │                          │
     │                          │  Generate JWT            │
     │                          │ ──────────┐              │
     │                          │           │              │
     │                          │ <─────────┘              │
     │                          │                          │
     │  { token, user }         │                          │
     │ <─────────────────────── │                          │
     │                          │                          │
     │  Store token             │                          │
     │ ──────────┐              │                          │
     │           │              │                          │
     │ <─────────┘              │                          │
```

### Course Enrollment Flow

```
Student                  API                  Database
   │                      │                       │
   │  Enroll in Course    │                       │
   │ ──────────────────>  │                       │
   │                      │  Check if exists      │
   │                      │ ───────────────────>  │
   │                      │  Return enrollment    │
   │                      │ <─────────────────── │
   │                      │                       │
   │                      │  Create enrollment    │
   │                      │ ───────────────────>  │
   │                      │                       │
   │                      │  Enrollment created   │
   │                      │ <─────────────────── │
   │                      │                       │
   │                      │  Create progress      │
   │                      │ ───────────────────>  │
   │                      │                       │
   │  Success Response    │                       │
   │ <───────────────────│                       │
   │                      │                       │
   │  Navigate to Course  │                       │
   │ ──────────┐          │                       │
   │           │          │                       │
   │ <─────────┘          │                       │
```

### Video Streaming & Progress Tracking

```
┌────────┐          ┌─────┐          ┌──────┐        ┌─────┐
│ Player │          │ API │          │ Redis│        │  DB │
└───┬────┘          └──┬──┘          └───┬──┘        └──┬──┘
    │                  │                 │              │
    │ Request Video    │                 │              │
    │ ───────────────> │                 │              │
    │                  │ Check Auth      │              │
    │                  │ ──────────────> │              │
    │                  │ Valid           │              │
    │                  │ <────────────── │              │
    │                  │                 │              │
    │                  │ Get video URL   │              │
    │                  │ ───────────────────────────>   │
    │                  │                 │              │
    │ Video URL        │                 │              │
    │ <────────────────│                 │              │
    │                  │                 │              │
    │ Stream Video     │                 │              │
    │ (from S3)        │                 │              │
    │                  │                 │              │
    │ Progress Update  │                 │              │
    │ (every 10 sec)   │                 │              │
    │ ───────────────> │                 │              │
    │                  │ Cache progress  │              │
    │                  │ ──────────────> │              │
    │                  │                 │              │
    │                  │ Batch update    │              │
    │                  │ ───────────────────────────>   │
    │                  │                 │              │
```

---

## Module Architecture

### Course Module Structure

```
courses/
├── courses.module.ts
├── courses.controller.ts
├── courses.service.ts
├── dto/
│   ├── create-course.dto.ts
│   ├── update-course.dto.ts
│   └── filter-course.dto.ts
├── entities/
│   └── course.entity.ts
├── guards/
│   └── course-owner.guard.ts
└── decorators/
    └── current-user.decorator.ts
```

### Request Pipeline

```
HTTP Request
    │
    ▼
┌────────────────┐
│  Middleware    │
│  - Logger      │
│  - CORS        │
└────────┬───────┘
         │
         ▼
┌────────────────┐
│  Guards        │
│  - JWT Auth    │
│  - Roles       │
└────────┬───────┘
         │
         ▼
┌────────────────┐
│  Interceptors  │
│  - Transform   │
│  - Cache       │
└────────┬───────┘
         │
         ▼
┌────────────────┐
│  Pipe          │
│  - Validation  │
│  - Transform   │
└────────┬───────┘
         │
         ▼
┌────────────────┐
│  Controller    │
│  - Route       │
└────────┬───────┘
         │
         ▼
┌────────────────┐
│  Service       │
│  - Business    │
│    Logic       │
└────────┬───────┘
         │
         ▼
┌────────────────┐
│  Repository    │
│  - Prisma      │
└────────┬───────┘
         │
         ▼
    Database
```

---

## AI Integration Architecture

```
┌─────────────────────────────────────────────────┐
│              AI Service Layer                    │
├─────────────────────────────────────────────────┤
│                                                  │
│  ┌──────────────────────────────────────────┐  │
│  │           LangChain Orchestrator         │  │
│  │  ┌────────────────────────────────────┐  │  │
│  │  │  • Chain Management                │  │  │
│  │  │  • Memory Management               │  │  │
│  │  │  • Prompt Templates                │  │  │
│  │  └────────────────────────────────────┘  │  │
│  └──────────┬───────────────────────────────┘  │
│             │                                   │
│    ┌────────┴────────┬──────────────┐          │
│    ▼                 ▼              ▼          │
│  ┌─────────┐   ┌──────────┐   ┌────────────┐  │
│  │OpenAI   │   │ Vector   │   │ Custom     │  │
│  │GPT-4    │   │ DB       │   │ Models     │  │
│  │         │   │(Pinecone)│   │            │  │
│  └─────────┘   └──────────┘   └────────────┘  │
│                                                 │
└─────────────────────────────────────────────────┘
```

### AI Features Flow

```
User Query
    │
    ▼
┌─────────────────┐
│  Query Router   │
│  Classify type  │
└────────┬────────┘
         │
    ┌────┴─────┬──────────┬──────────┐
    ▼          ▼          ▼          ▼
┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
│Course  │ │Content │ │General │ │Code    │
│Recom.  │ │Summary │ │Chat    │ │Help    │
└───┬────┘ └───┬────┘ └───┬────┘ └───┬────┘
    │          │          │          │
    ▼          ▼          ▼          ▼
┌───────────────────────────────────────┐
│     LangChain Processing              │
│  • Retrieve context from Vector DB    │
│  • Generate prompt                    │
│  • Call OpenAI API                    │
│  • Post-process response              │
└────────────────┬──────────────────────┘
                 │
                 ▼
            AI Response
```

---

## Deployment Architecture

### Development Environment

```
┌──────────────────────────────────────┐
│        Docker Compose                │
├──────────────────────────────────────┤
│                                      │
│  ┌────────────┐  ┌────────────┐    │
│  │  Frontend  │  │  Backend   │    │
│  │ React:5173 │  │  Nest:3000 │    │
│  └────────────┘  └────────────┘    │
│                                      │
│  ┌────────────┐  ┌────────────┐    │
│  │ PostgreSQL │  │   Redis    │    │
│  │   :5432    │  │   :6379    │    │
│  └────────────┘  └────────────┘    │
└──────────────────────────────────────┘
```

### Production Environment

```
┌─────────────────────────────────────────────┐
│              Cloud Architecture              │
├─────────────────────────────────────────────┤
│                                             │
│          ┌──────────────────┐              │
│          │  CloudFlare CDN  │              │
│          └────────┬─────────┘              │
│                   │                         │
│        ┌──────────┴──────────┐             │
│        │                     │             │
│  ┌─────▼─────┐       ┌──────▼──────┐      │
│  │  Vercel   │       │   Railway   │      │
│  │ (Frontend)│       │  (Backend)  │      │
│  └───────────┘       └──────┬──────┘      │
│                             │              │
│                    ┌────────┴────────┐     │
│                    │                 │     │
│             ┌──────▼──────┐  ┌──────▼────┐│
│             │ PostgreSQL  │  │   Redis   ││
│             │  (Railway)  │  │ (Railway) ││
│             └─────────────┘  └───────────┘│
│                                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │  AWS S3  │  │  Stripe  │  │  OpenAI  │ │
│  │ (Videos) │  │(Payments)│  │  (AI)    │ │
│  └──────────┘  └──────────┘  └──────────┘ │
└─────────────────────────────────────────────┘
```

---

## Security Architecture

```
┌──────────────────────────────────────────┐
│         Security Layers                   │
├──────────────────────────────────────────┤
│                                          │
│  ┌────────────────────────────────────┐ │
│  │  Layer 1: Network Security         │ │
│  │  • HTTPS/TLS                       │ │
│  │  • DDoS Protection (CloudFlare)    │ │
│  │  • Rate Limiting                   │ │
│  └────────────────────────────────────┘ │
│                                          │
│  ┌────────────────────────────────────┐ │
│  │  Layer 2: Authentication           │ │
│  │  • JWT Tokens                      │ │
│  │  • Refresh Tokens                  │ │
│  │  • OAuth 2.0 (Google, GitHub)      │ │
│  └────────────────────────────────────┘ │
│                                          │
│  ┌────────────────────────────────────┐ │
│  │  Layer 3: Authorization            │ │
│  │  • Role-based Access (RBAC)        │ │
│  │  • Resource Ownership              │ │
│  │  • Permission Guards               │ │
│  └────────────────────────────────────┘ │
│                                          │
│  ┌────────────────────────────────────┐ │
│  │  Layer 4: Data Security            │ │
│  │  • Input Validation                │ │
│  │  • SQL Injection Prevention        │ │
│  │  • XSS Protection                  │ │
│  │  • CSRF Tokens                     │ │
│  └────────────────────────────────────┘ │
│                                          │
│  ┌────────────────────────────────────┐ │
│  │  Layer 5: Monitoring               │ │
│  │  • Audit Logs                      │ │
│  │  • Error Tracking (Sentry)         │ │
│  │  • Performance Monitoring          │ │
│  └────────────────────────────────────┘ │
└──────────────────────────────────────────┘
```

---

## Performance Optimization

### Caching Strategy

```
Request Flow with Caching:

Client Request
     │
     ▼
┌─────────────┐
│ CDN Cache   │ ← Static Assets (24h)
└─────┬───────┘
      │ Miss
      ▼
┌─────────────┐
│ Redis Cache │ ← API Responses (5-60min)
└─────┬───────┘
      │ Miss
      ▼
┌─────────────┐
│ PostgreSQL  │ ← Database Queries
└─────────────┘
```

### Database Optimization

```
┌─────────────────────────────────────┐
│     Database Performance             │
├─────────────────────────────────────┤
│                                     │
│  • Indexes on frequently queried    │
│    columns (email, courseId, etc.)  │
│                                     │
│  • Connection pooling (Prisma)      │
│                                     │
│  • Query optimization               │
│    - Select only needed fields      │
│    - Use includes wisely            │
│    - Pagination for large datasets  │
│                                     │
│  • Read replicas for scaling        │
│    - Write: Primary DB              │
│    - Read: Replica DBs              │
└─────────────────────────────────────┘
```

---

## Scalability Plan

### Horizontal Scaling

```
                Load Balancer
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   ┌─────────┐  ┌─────────┐  ┌─────────┐
   │ API-1   │  │ API-2   │  │ API-3   │
   └────┬────┘  └────┬────┘  └────┬────┘
        │            │            │
        └────────────┼────────────┘
                     │
            ┌────────┴────────┐
            │                 │
       ┌────▼─────┐     ┌────▼─────┐
       │PostgreSQL│     │  Redis   │
       │(Primary) │     │ Cluster  │
       └────┬─────┘     └──────────┘
            │
       ┌────▼─────┐
       │PostgreSQL│
       │(Replica) │
       └──────────┘
```

This architecture provides:

- ✅ Scalability
- ✅ High availability
- ✅ Performance
- ✅ Security
- ✅ Maintainability

Perfect for a modern learning platform! 🚀
