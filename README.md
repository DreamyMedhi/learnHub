# 🎓 LearnHub — Progressive Student Dashboard

A full-stack web application for tracking student learning progress across courses, with AI-powered recommendations, data visualizations, and role-based dashboards.

---

## ✨ Features

### Core
- 🔐 **JWT Email Authentication** — register & login as student or mentor
- 👩‍🎓 **Student Dashboard** — stats, charts, per-course progress, recent activity
- 👩‍🏫 **Mentor Dashboard** — student roster, course performance, enrollment metrics
- 📈 **Time-series chart** — daily learning activity (7 / 14 / 30 day range)
- 🍩 **Pie/donut chart** — time distribution across courses (custom SVG, no library bloat)
- 📋 **Course progress bars** — animated, color-coded by completion
- 📚 **Course catalog** — browse, enroll, and complete lessons
- 📖 **Course detail view** — per-lesson completion tracking
- 🤖 **AI Coach** — Claude-powered recommendations with personalized reasoning

### Stretch
- ⬇️ **CSV export** — download full progress report
- 🧠 **Adaptive AI recommendations** — fallback rule-based if API key not set
- 📱 **Responsive UI** — works on mobile and desktop
- 🌱 **Seed script** — full realistic dataset auto-populated

---

## 🗂️ Project Structure

```
student-dashboard/
├── backend/
│   ├── models/
│   │   ├── User.js         # User schema (student / mentor roles)
│   │   ├── Course.js       # Course + nested lessons schema
│   │   ├── Progress.js     # Per-student course progress
│   │   └── Activity.js     # Time-series event log
│   ├── routes/
│   │   ├── auth.js         # Register, login, /me
│   │   ├── courses.js      # CRUD + enroll + complete lesson
│   │   ├── dashboard.js    # Aggregates, timeseries, mentor view, CSV
│   │   └── ai.js           # Claude API integration
│   ├── middleware/
│   │   └── auth.js         # JWT protect + requireRole
│   ├── seed/
│   │   └── seed.js         # Full seed: mentors, students, courses, progress, activity
│   ├── server.js
│   └── package.json
└── frontend/
    └── public/
        └── index.html      # Single-file SPA (vanilla JS + SVG charts)
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier works)

### 1. Clone & Install

```bash
git clone <repo>
cd student-dashboard/backend
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```env
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/student_dashboard?retryWrites=true&w=majority
JWT_SECRET=your-super-secret-key-change-this
PORT=5000
ANTHROPIC_API_KEY=sk-ant-...   # Optional — enables AI Coach
```

**MongoDB Atlas Setup:**
1. Go to [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a free cluster
3. Add a database user (Database Access)
4. Allow your IP (Network Access → Add IP)
5. Click "Connect" → "Connect your application" → copy the URI

### 3. Seed Database

```bash
npm run seed
```

Output:
```
✅ Connected to MongoDB Atlas
🗑️  Cleared existing data
👩‍🏫 Created 2 mentors
📚 Created 6 courses (34 total lessons)
👩‍🎓 Created 3 students
📊 Created ~180 activity events
🎉 Seed complete!

MENTORS:  priya@learnhub.dev / mentor123
          rahul@learnhub.dev / mentor123
STUDENTS: aanya@student.dev / student123
          dev@student.dev / student123
          zara@student.dev / student123
```

### 4. Start Backend

```bash
npm run dev   # development (nodemon)
# or
npm start     # production
```

### 5. Open Frontend

Open `frontend/public/index.html` in your browser, or serve it:

```bash
npx serve frontend/public -p 3000
```

> The frontend uses `/api` proxy. If not using `react-scripts`, update `API_BASE` in `index.html` to `http://localhost:5000/api`.

---

## 📡 API Documentation

Base URL: `http://localhost:5000/api`

All protected routes require: `Authorization: Bearer <token>`

---

### 🔐 Authentication

#### `POST /auth/register`
Create a new account.

**Body:**
```json
{
  "name": "Aanya Kapoor",
  "email": "aanya@example.com",
  "password": "secret123",
  "role": "student"  // "student" | "mentor"
}
```

**Response `201`:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ...",
  "user": { "_id": "...", "name": "Aanya Kapoor", "email": "...", "role": "student" }
}
```

---

#### `POST /auth/login`

**Body:**
```json
{ "email": "aanya@student.dev", "password": "student123" }
```

**Response `200`:** Same as register.

---

#### `GET /auth/me` 🔒
Returns authenticated user object.

---

### 📚 Courses

#### `GET /courses` 🔒
List all published courses.

**Response `200`:**
```json
[
  {
    "_id": "...",
    "title": "Python for Data Science",
    "category": "Data Science",
    "difficulty": "beginner",
    "lessons": [...],
    "totalDuration": 325,
    "mentor": { "name": "Dr. Priya Sharma" }
  }
]
```

---

#### `GET /courses/:id` 🔒
Course details + student's progress (if enrolled).

**Response `200`:**
```json
{
  "course": { ...course },
  "progress": { "percentComplete": 50, "lessons": [...], "totalTimeSpent": 120 }
}
```

---

#### `POST /courses/:id/enroll` 🔒 [student]
Enroll in a course. Creates a Progress record.

**Response `201`:** Progress object.

---

#### `PUT /courses/:courseId/lessons/:lessonId/complete` 🔒 [student]
Mark a lesson complete.

**Body:**
```json
{ "timeSpent": 45, "score": 92 }
```

**Response `200`:** Updated progress object.

---

### 📊 Dashboard

#### `GET /dashboard/student` 🔒 [student]
Full student summary.

**Response `200`:**
```json
{
  "summary": {
    "totalCourses": 3,
    "completedCourses": 1,
    "inProgressCourses": 2,
    "totalTimeSpent": 480,
    "totalLessonsCompleted": 14
  },
  "courseDistribution": [
    { "courseId": "...", "title": "...", "percentComplete": 75, "totalTimeSpent": 280 }
  ],
  "recentLessons": [
    { "lessonTitle": "NumPy Arrays", "courseTitle": "Python for Data Science", "completedAt": "2024-06-10" }
  ],
  "progress": [...]
}
```

---

#### `GET /dashboard/timeseries?days=30` 🔒 [student]
Daily learning activity for the time-series chart.

**Response `200`:**
```json
[
  { "date": "2024-06-01", "duration": 45, "lessonsCompleted": 1 },
  { "date": "2024-06-02", "duration": 0, "lessonsCompleted": 0 },
  ...
]
```

---

#### `GET /dashboard/mentor` 🔒 [mentor]
Mentor overview: students enrolled in their courses.

**Response `200`:**
```json
{
  "totalStudents": 3,
  "students": [
    {
      "student": { "name": "...", "email": "..." },
      "avgCompletion": 62,
      "totalTime": 340,
      "courses": [...]
    }
  ],
  "courseStats": [
    { "title": "...", "enrolledCount": 3, "avgCompletion": 55, "completedCount": 1 }
  ]
}
```

---

#### `GET /dashboard/export` 🔒 [student]
Download progress as CSV.

**Response:** `text/csv` file download.

---

### 🤖 AI

#### `GET /ai/recommendations` 🔒 [student]
Claude-powered course recommendations based on learning history.

**Response `200`:**
```json
{
  "insight": "You're making strong progress in Data Science — your consistency is a real asset. Branching into ML Engineering next would compound your skills effectively.",
  "recommendations": [
    {
      "courseId": "...",
      "title": "LLM Engineering & RAG",
      "reason": "Your Python and ML foundations make this a natural next step — RAG pipelines are in high demand.",
      "course": { ...full course object }
    }
  ]
}
```

> Falls back to rule-based recommendations if `ANTHROPIC_API_KEY` is not set.

---

## 🎨 UI Screenshots

### Student Dashboard
- Stat cards (enrolled, lessons, time, in-progress)
- Time-series activity chart with 7/14/30 day toggle
- Donut chart for time distribution across courses
- Animated course progress bars
- Recent lessons completed list

### Course Catalog
- Grid of all courses with category, difficulty badges
- Enrolled state + live progress bar
- One-click enroll

### Course Detail
- Hero card with full stats and progress bar
- Lesson list with per-lesson completion & mark-done
- Inline time tracking

### AI Coach
- Personalized insight from Claude
- 3 recommended courses with specific reasons
- "Why this works" explanation card

### Mentor Dashboard
- Student roster with avg completion + time spent
- Course performance bars with enrollment counts

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Vanilla JS SPA, custom SVG charts |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB Atlas (Mongoose ODM) |
| **Auth** | JWT (jsonwebtoken + bcryptjs) |
| **AI** | Anthropic Claude (claude-haiku) |
| **Styling** | Custom CSS variables, responsive grid |

---

## 🔧 Extending

### Add a React Frontend
The backend is fully REST-compatible. Run `npx create-react-app frontend`, install `axios` and `recharts`, and connect using the same `/api` routes.

### Add a Quiz Feature
1. Add `quiz: [{ question, options, correct }]` to lesson schema
2. Add `POST /courses/:id/lessons/:lid/quiz` route
3. Store score in `Progress.lessons[].score`

### Production Deploy
- Backend: Railway, Render, or Fly.io
- Frontend: Vercel, Netlify (or serve from Express static)
- Set `CLIENT_URL` env var to your frontend domain

---

## 📄 License
MIT
