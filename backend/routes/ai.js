const express = require('express')
const router = express.Router()
const { GoogleGenerativeAI } = require('@google/generative-ai')
const Progress = require('../models/Progress')
const Course = require('../models/Course')
const { protect, requireRole } = require('../middleware/auth')

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

async function askGemini(prompt) {
const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
});
  const result = await model.generateContent(prompt)
  const text = result.response.text()
  console.log('✅ Gemini raw response:', text)
  return text
}

function parseJSON(text) {
  const cleaned = text
    .replace(/```json/g, '')
    .replace(/```/g, '')
    .trim()
  return JSON.parse(cleaned)
}

// ─── Student recommendations ────────────────────────────────────────────────

router.get('/recommendations', protect, requireRole('student'), async (req, res) => {
  try {
    const allProgress = await Progress.find({ student: req.user._id })
      .populate('course', 'title category difficulty tags totalDuration')

    const validProgress = allProgress.filter(p => p.course && p.course._id)

    const allCourses = await Course.find({ isPublished: true })
    const enrolled = validProgress.map(p => p.course._id.toString())
    const notEnrolled = allCourses.filter(c => !enrolled.includes(c._id.toString()))

    const progressSummary = validProgress.map(p => ({
      course: p.course.title,
      category: p.course.category,
      difficulty: p.course.difficulty,
      percent: p.percentComplete,
      timeSpent: p.totalTimeSpent
    }))

    const availableCourses = notEnrolled.map(c => ({
      id: c._id.toString(),
      title: c.title,
      category: c.category,
      difficulty: c.difficulty,
      duration: c.totalDuration
    }))

    const prompt = `You are an adaptive learning coach. Based on this student's progress, recommend the top 3 next courses with a short motivational insight.

Student progress:
${JSON.stringify(progressSummary, null, 2)}

Available courses:
${JSON.stringify(availableCourses, null, 2)}

Respond ONLY with valid JSON, no markdown, no extra text:
{
  "insight": "1-2 sentence observation about this student's learning pattern and what they should focus on next",
  "recommendations": [
    {
      "courseId": "<id field from available courses>",
      "title": "<course title>",
      "reason": "<specific reason tailored to this student's progress>"
    }
  ]
}`

    const text = await askGemini(prompt)

    let parsed
    try {
      parsed = parseJSON(text)
    } catch {
      console.error('JSON parse failed:', text)
      parsed = { insight: 'Keep up the great work!', recommendations: [] }
    }

    parsed.recommendations = (parsed.recommendations || []).map(rec => {
      const course = notEnrolled.find(c => c._id.toString() === rec.courseId)
      return { ...rec, course: course || null }
    }).filter(r => r.course)

    res.json(parsed)

  } catch (err) {
    console.error('Student AI error:', err.message)

    try {
      const allProgress = await Progress.find({ student: req.user._id })
      const enrolled = allProgress.filter(p => p.course).map(p => p.course.toString())
      const suggestions = await Course.find({ _id: { $nin: enrolled }, isPublished: true }).limit(3)

      res.json({
        insight: 'Here are some courses that match your learning path.',
        recommendations: suggestions.map(c => ({
          courseId: c._id,
          title: c.title,
          reason: 'This course will help expand your skills.',
          course: c
        }))
      })
    } catch (fallbackErr) {
      res.status(500).json({ message: 'Could not load recommendations' })
    }
  }
})

// ─── Mentor cohort insights ──────────────────────────────────────────────────

router.get('/mentor-insights', protect, requireRole('mentor'), async (req, res) => {
  try {
    const mentorCourses = await Course.find({ mentor: req.user._id })
    const courseIds = mentorCourses.map(c => c._id)

    const allProgress = await Progress.find({ course: { $in: courseIds } })
      .populate('student', 'name email')
      .populate('course', 'title category difficulty totalDuration')

    const daysSince = d => d ? Math.floor((Date.now() - new Date(d)) / 86400000) : 999

    const studentMap = {}
    allProgress.forEach(p => {
      if (!p.student) return
      const sid = p.student._id.toString()
      if (!studentMap[sid]) {
        studentMap[sid] = { student: p.student, courses: [], totalTime: 0 }
      }
      studentMap[sid].courses.push({
        title: p.course?.title,
        category: p.course?.category,
        percentComplete: p.percentComplete,
        totalTimeSpent: p.totalTimeSpent,
        lastActivity: p.lastActivity
      })
      studentMap[sid].totalTime += p.totalTimeSpent
    })

    const students = Object.values(studentMap).map(s => ({
      ...s,
      avgCompletion: s.courses.length > 0
        ? Math.round(s.courses.reduce((a, c) => a + c.percentComplete, 0) / s.courses.length)
        : 0,
      lastSeen: s.courses.reduce((latest, c) => {
        if (!c.lastActivity) return latest
        return !latest || new Date(c.lastActivity) > new Date(latest) ? c.lastActivity : latest
      }, null)
    }))

    const activeThisWeek = students.filter(s => daysSince(s.lastSeen) < 7).length
    const atRisk         = students.filter(s => { const d = daysSince(s.lastSeen); return d >= 7 && d < 14 }).length
    const inactive       = students.filter(s => daysSince(s.lastSeen) >= 14).length
    const avgCompletion  = students.length > 0
      ? Math.round(students.reduce((a, s) => a + s.avgCompletion, 0) / students.length)
      : 0
    const totalTimeSpent = students.reduce((a, s) => a + s.totalTime, 0)

    const courseStats = mentorCourses.map(c => {
      const progs = allProgress.filter(p => p.course?._id?.toString() === c._id.toString())
      return {
        title: c.title,
        category: c.category,
        enrolledCount: progs.length,
        avgCompletion: progs.length > 0
          ? Math.round(progs.reduce((a, p) => a + p.percentComplete, 0) / progs.length)
          : 0,
        completedCount: progs.filter(p => p.percentComplete === 100).length
      }
    })

    const dataForAI = {
      totalStudents: students.length,
      activeThisWeek,
      atRisk,
      inactive,
      avgCompletion,
      totalTimeSpent,
      students: students.map(s => ({
        name: s.student.name,
        id: s.student._id.toString(),
        avgCompletion: s.avgCompletion,
        totalTime: s.totalTime,
        lastSeenDaysAgo: daysSince(s.lastSeen),
        courses: s.courses.map(c => ({
          title: c.title,
          percent: c.percentComplete,
          lastActivityDaysAgo: daysSince(c.lastActivity)
        }))
      })),
      courses: courseStats
    }

    const prompt = `You are an expert learning analytics coach helping a mentor understand their student cohort.

Here is the complete cohort data:
${JSON.stringify(dataForAI, null, 2)}

Generate a comprehensive mentor insight report. Respond ONLY with valid JSON, no markdown, no extra text:
{
  "summary": "3-4 sentence executive summary of the cohort overall state, key trends, and what needs immediate attention",
  "cohortHealth": {
    "score": <number 0-100 based on engagement, completion rates, and activity>,
    "verdict": "<one line verdict like Healthy and growing or Needs intervention>",
    "detail": "2-3 sentences explaining the score and what is driving it"
  },
  "atRiskStudents": [
    {
      "id": "<student id string>",
      "name": "<student name>",
      "reason": "<specific reason why they need attention based on their data>",
      "urgency": "<high|medium|low>"
    }
  ],
  "topPerformers": [
    {
      "id": "<student id string>",
      "name": "<student name>",
      "highlight": "<what makes them stand out, e.g. 91% avg completion, 22h logged>"
    }
  ],
  "courseInsights": [
    {
      "title": "<course name>",
      "insight": "<observation about this course engagement or completion rate>",
      "action": "<specific action the mentor should take, or null if none needed>"
    }
  ],
  "recommendations": [
    {
      "action": "<short action title, max 6 words>",
      "detail": "<specific actionable recommendation for the mentor to act on>"
    }
  ]
}`

    const text = await askGemini(prompt)

    let report
    try {
      report = parseJSON(text)
    } catch {
      throw new Error('Failed to parse Gemini response: ' + text)
    }

    res.json({
      report,
      rawData: {
        totalStudents: students.length,
        activeThisWeek,
        atRisk,
        inactive,
        avgCompletion,
        totalTimeSpent,
        totalCourses: mentorCourses.length,
        rawStudents: students
      }
    })

  } catch (err) {
    console.error('Mentor AI error:', err.message)
    res.status(500).json({ message: err.message || 'Failed to generate mentor insights' })
  }
})

module.exports = router