require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Course = require('../models/Course');
const Progress = require('../models/Progress');
const Activity = require('../models/Activity');

const MONGO_URI = process.env.MONGODB_URI;

const coursesData = [
  {
    title: 'Python for Data Science',
    description: 'Master Python fundamentals and data science libraries from scratch.',
    category: 'Data Science',
    difficulty: 'beginner',
    tags: ['python', 'pandas', 'numpy', 'data'],
    lessons: [
      { title: 'Introduction to Python', description: 'Variables, types, and control flow', duration: 45, order: 1, tags: ['python'] },
      { title: 'Lists, Dicts & Functions', description: 'Core data structures', duration: 50, order: 2, tags: ['python'] },
      { title: 'NumPy Arrays', description: 'Fast numerical computation', duration: 55, order: 3, tags: ['numpy'] },
      { title: 'Pandas DataFrames', description: 'Data manipulation at scale', duration: 60, order: 4, tags: ['pandas'] },
      { title: 'Data Visualization', description: 'Matplotlib and Seaborn', duration: 50, order: 5, tags: ['visualization'] },
      { title: 'Intro to Scikit-Learn', description: 'Your first ML model', duration: 65, order: 6, tags: ['ml'] },
    ]
  },
  {
    title: 'Machine Learning Fundamentals',
    description: 'Understand supervised and unsupervised learning algorithms.',
    category: 'Machine Learning',
    difficulty: 'intermediate',
    tags: ['ml', 'sklearn', 'algorithms'],
    lessons: [
      { title: 'What is Machine Learning?', description: 'Types and paradigms', duration: 40, order: 1, tags: ['ml'] },
      { title: 'Linear Regression', description: 'Fitting a line', duration: 55, order: 2, tags: ['regression'] },
      { title: 'Logistic Regression', description: 'Classification problems', duration: 55, order: 3, tags: ['classification'] },
      { title: 'Decision Trees', description: 'Tree-based models', duration: 60, order: 4, tags: ['trees'] },
      { title: 'Random Forests & Boosting', description: 'Ensemble methods', duration: 65, order: 5, tags: ['ensemble'] },
      { title: 'Model Evaluation', description: 'Metrics and cross-validation', duration: 50, order: 6, tags: ['evaluation'] },
      { title: 'K-Means Clustering', description: 'Unsupervised learning', duration: 50, order: 7, tags: ['clustering'] },
    ]
  },
  {
    title: 'React & Modern Web Dev',
    description: 'Build production-ready React apps with hooks and modern tooling.',
    category: 'Web Development',
    difficulty: 'intermediate',
    tags: ['react', 'javascript', 'frontend', 'hooks'],
    lessons: [
      { title: 'JSX & Components', description: 'Building UI blocks', duration: 40, order: 1, tags: ['react'] },
      { title: 'State & Props', description: 'Data flow in React', duration: 50, order: 2, tags: ['react'] },
      { title: 'useEffect & Lifecycle', description: 'Side effects', duration: 55, order: 3, tags: ['hooks'] },
      { title: 'Context API', description: 'Global state management', duration: 50, order: 4, tags: ['state'] },
      { title: 'React Router v6', description: 'Client-side navigation', duration: 45, order: 5, tags: ['routing'] },
      { title: 'API Integration', description: 'Fetch and Axios', duration: 60, order: 6, tags: ['api'] },
      { title: 'Testing with Vitest', description: 'Unit and component tests', duration: 55, order: 7, tags: ['testing'] },
      { title: 'Deploying to Vercel', description: 'Production deployment', duration: 40, order: 8, tags: ['deployment'] },
    ]
  },
  {
    title: 'FastAPI Backend Development',
    description: 'Build fast, scalable REST APIs with FastAPI and Python.',
    category: 'Backend Development',
    difficulty: 'intermediate',
    tags: ['fastapi', 'python', 'api', 'backend'],
    lessons: [
      { title: 'FastAPI Basics', description: 'Your first endpoint', duration: 45, order: 1, tags: ['fastapi'] },
      { title: 'Pydantic Models', description: 'Validation and schemas', duration: 50, order: 2, tags: ['pydantic'] },
      { title: 'Path & Query Params', description: 'Routing patterns', duration: 40, order: 3, tags: ['routing'] },
      { title: 'Database with SQLAlchemy', description: 'ORM integration', duration: 65, order: 4, tags: ['database'] },
      { title: 'JWT Authentication', description: 'Secure your API', duration: 60, order: 5, tags: ['auth'] },
      { title: 'Async Programming', description: 'High-performance endpoints', duration: 55, order: 6, tags: ['async'] },
    ]
  },
  {
    title: 'LLM Engineering & RAG',
    description: 'Build production LLM applications with RAG pipelines and vector databases.',
    category: 'AI Engineering',
    difficulty: 'advanced',
    tags: ['llm', 'rag', 'langchain', 'openai', 'vector-db'],
    lessons: [
      { title: 'LLM API Foundations', description: 'OpenAI, Claude, Gemini', duration: 50, order: 1, tags: ['llm'] },
      { title: 'Prompt Engineering', description: 'Techniques that work', duration: 55, order: 2, tags: ['prompting'] },
      { title: 'Embeddings & Vector Search', description: 'Semantic similarity', duration: 65, order: 3, tags: ['embeddings'] },
      { title: 'Building a RAG Pipeline', description: 'Retrieval-augmented generation', duration: 75, order: 4, tags: ['rag'] },
      { title: 'LangChain Chains & Agents', description: 'Orchestration framework', duration: 70, order: 5, tags: ['langchain'] },
      { title: 'Evaluating LLM Systems', description: 'RAGAS and other evals', duration: 60, order: 6, tags: ['evaluation'] },
      { title: 'Deploying AI Apps', description: 'Production patterns', duration: 55, order: 7, tags: ['deployment'] },
    ]
  },
  {
    title: 'Docker & DevOps Essentials',
    description: 'Containerize applications and build CI/CD pipelines.',
    category: 'DevOps',
    difficulty: 'beginner',
    tags: ['docker', 'cicd', 'devops', 'linux'],
    lessons: [
      { title: 'Linux Command Line Basics', description: 'Navigate the terminal', duration: 40, order: 1, tags: ['linux'] },
      { title: 'Docker Containers', description: 'Images and containers', duration: 55, order: 2, tags: ['docker'] },
      { title: 'Docker Compose', description: 'Multi-service apps', duration: 50, order: 3, tags: ['docker'] },
      { title: 'GitHub Actions', description: 'Automated workflows', duration: 60, order: 4, tags: ['cicd'] },
      { title: 'Deploying to Cloud', description: 'AWS / GCP basics', duration: 65, order: 5, tags: ['cloud'] },
    ]
  }
];

function randomDate(daysAgo, daysAgoEnd = 0) {
  const start = new Date();
  start.setDate(start.getDate() - daysAgo);
  const end = new Date();
  end.setDate(end.getDate() - daysAgoEnd);
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB Atlas');

    // Clean up
    await Promise.all([
      User.deleteMany({}),
      Course.deleteMany({}),
      Progress.deleteMany({}),
      Activity.deleteMany({})
    ]);
    console.log('🗑️  Cleared existing data');

    // Create mentors
    const mentors = await User.create([
      { name: 'Dr. Priya Sharma', email: 'priya@learnhub.dev', password: 'mentor123', role: 'mentor', bio: 'Data scientist with 10+ years in ML and teaching.' },
      { name: 'Rahul Verma', email: 'rahul@learnhub.dev', password: 'mentor123', role: 'mentor', bio: 'Full-stack engineer & open-source contributor.' },
    ]);
    console.log(`👩‍🏫 Created ${mentors.length} mentors`);

    // Create courses with mentors
    const createdCourses = [];
    for (let i = 0; i < coursesData.length; i++) {
      const mentor = mentors[i % mentors.length];
      const course = await Course.create({ ...coursesData[i], mentor: mentor._id });
      createdCourses.push(course);
    }
    console.log(`📚 Created ${createdCourses.length} courses`);

    // Create students
    const studentsData = [
      { name: 'Aanya Kapoor', email: 'aanya@student.dev', password: 'student123' },
      { name: 'Dev Malhotra', email: 'dev@student.dev', password: 'student123' },
      { name: 'Zara Khan', email: 'zara@student.dev', password: 'student123' },
    ];
    const students = await User.create(studentsData.map(s => ({ ...s, role: 'student' })));
    console.log(`👩‍🎓 Created ${students.length} students`);

    // Create progress for each student
    const activities = [];

    for (const student of students) {
      const numCourses = Math.floor(Math.random() * 3) + 2;
      const shuffled = [...createdCourses].sort(() => 0.5 - Math.random());
      const enrolledCourses = shuffled.slice(0, numCourses);

      for (const course of enrolledCourses) {
        const lessonProgress = course.lessons.map(l => ({
          lessonId: l._id,
          lessonTitle: l.title,
          completed: false,
          timeSpent: 0
        }));

        const numCompleted = Math.floor(Math.random() * course.lessons.length);
        const completionDates = [];

        for (let i = 0; i < numCompleted; i++) {
          const completedAt = randomDate(60, 1);
          completionDates.push(completedAt);
          lessonProgress[i].completed = true;
          lessonProgress[i].completedAt = completedAt;
          lessonProgress[i].timeSpent = course.lessons[i].duration + Math.floor(Math.random() * 15) - 5;
          if (lessonProgress[i].timeSpent < 0) lessonProgress[i].timeSpent = course.lessons[i].duration;

          activities.push({
            student: student._id,
            course: course._id,
            lessonId: lessonProgress[i].lessonId,
            type: 'lesson_complete',
            duration: lessonProgress[i].timeSpent,
            date: completedAt
          });
        }

        const prog = new Progress({
          student: student._id,
          course: course._id,
          lessons: lessonProgress,
          lastActivity: numCompleted > 0 ? completionDates[completionDates.length - 1] : randomDate(30),
          startedAt: randomDate(65)
        });
        prog.recalculate();
        await prog.save();

        activities.push({
          student: student._id,
          course: course._id,
          type: 'course_enroll',
          date: randomDate(65)
        });
      }

      // Add some login activities
      for (let i = 0; i < 20; i++) {
        activities.push({
          student: student._id,
          type: 'login',
          date: randomDate(30)
        });
      }
    }

    if (activities.length > 0) {
      await Activity.insertMany(activities);
    }
    console.log(`📊 Created ${activities.length} activity events`);

    console.log('\n🎉 Seed complete! Login credentials:');
    console.log('MENTORS:  priya@learnhub.dev / mentor123');
    console.log('          rahul@learnhub.dev / mentor123');
    console.log('STUDENTS: aanya@student.dev / student123');
    console.log('          dev@student.dev / student123');
    console.log('          zara@student.dev / student123');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  }
}

seed();
