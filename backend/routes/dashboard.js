const express = require('express');
const router = express.Router();
const Progress = require('../models/Progress');
const Activity = require('../models/Activity');
const Course = require('../models/Course');
const User = require('../models/User');
const { protect, requireRole } = require('../middleware/auth');

// GET /api/dashboard/student — student summary
router.get('/student', protect, requireRole('student'), async (req, res) => {
  try {
    const studentId = req.user._id;

    // All progress records
    const allProgress = await Progress.find({ student: studentId }).populate('course', 'title category thumbnail difficulty totalDuration');

    const totalCourses = allProgress.length;
    const completedCourses = allProgress.filter(p => p.percentComplete === 100).length;
    const inProgressCourses = allProgress.filter(p => p.percentComplete > 0 && p.percentComplete < 100).length;
    const totalTimeSpent = allProgress.reduce((sum, p) => sum + p.totalTimeSpent, 0);
    const totalLessonsCompleted = allProgress.reduce((sum, p) =>
      sum + p.lessons.filter(l => l.completed).length, 0);

    // Course completion distribution for pie chart
    const courseDistribution = allProgress.map(p => ({
      courseId: p.course._id,
      title: p.course.title,
      category: p.course.category,
      percentComplete: p.percentComplete,
      totalTimeSpent: p.totalTimeSpent
    }));

    // Recent lessons completed
    const recentLessons = allProgress.flatMap(p =>
      p.lessons
        .filter(l => l.completed && l.completedAt)
        .map(l => ({ ...l.toObject(), courseTitle: p.course.title, courseId: p.course._id }))
    ).sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt)).slice(0, 5);

    res.json({
      summary: { totalCourses, completedCourses, inProgressCourses, totalTimeSpent, totalLessonsCompleted },
      courseDistribution,
      recentLessons,
      progress: allProgress
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/dashboard/timeseries?days=30 — time series data
router.get('/timeseries', protect, requireRole('student'), async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const since = new Date();
    since.setDate(since.getDate() - days);

    const activities = await Activity.find({
      student: req.user._id,
      date: { $gte: since },
      type: { $in: ['lesson_complete', 'lesson_start'] }
    }).sort({ date: 1 });

    // Group by date
    const grouped = {};
    activities.forEach(a => {
      const dateKey = a.date.toISOString().split('T')[0];
      if (!grouped[dateKey]) grouped[dateKey] = { date: dateKey, duration: 0, lessonsCompleted: 0 };
      grouped[dateKey].duration += a.duration || 0;
      if (a.type === 'lesson_complete') grouped[dateKey].lessonsCompleted += 1;
    });

    // Fill missing days
    const result = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      result.push(grouped[key] || { date: key, duration: 0, lessonsCompleted: 0 });
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/dashboard/mentor — mentor overview of all students
router.get('/mentor', protect, requireRole('mentor'), async (req, res) => {
  try {
    // Get courses mentored
    const courses = await Course.find({ mentor: req.user._id });
    const courseIds = courses.map(c => c._id);

    // Get all progress records for those courses
    const allProgress = await Progress.find({ course: { $in: courseIds } })
      .populate('student', 'name email avatar')
      .populate('course', 'title category');

    // Build per-student summary
    const studentMap = {};
    allProgress.forEach(p => {
      const sid = p.student._id.toString();
      if (!studentMap[sid]) {
        studentMap[sid] = {
          student: p.student,
          courses: [],
          totalTime: 0,
          avgCompletion: 0
        };
      }
      studentMap[sid].courses.push({
        courseId: p.course._id,
        title: p.course.title,
        percentComplete: p.percentComplete,
        totalTimeSpent: p.totalTimeSpent,
        lastActivity: p.lastActivity
      });
      studentMap[sid].totalTime += p.totalTimeSpent;
    });

    const students = Object.values(studentMap).map(s => ({
      ...s,
      avgCompletion: s.courses.length > 0
        ? Math.round(s.courses.reduce((a, c) => a + c.percentComplete, 0) / s.courses.length)
        : 0
    }));

    const courseStats = courses.map(c => {
      const progs = allProgress.filter(p => p.course._id.toString() === c._id.toString());
      return {
        courseId: c._id,
        title: c.title,
        category: c.category,
        enrolledCount: progs.length,
        avgCompletion: progs.length > 0
          ? Math.round(progs.reduce((a, p) => a + p.percentComplete, 0) / progs.length)
          : 0,
        completedCount: progs.filter(p => p.percentComplete === 100).length
      };
    });

    res.json({ students, courseStats, totalStudents: students.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/dashboard/export — CSV export
router.get('/export', protect, requireRole('student'), async (req, res) => {
  try {
    const allProgress = await Progress.find({ student: req.user._id }).populate('course', 'title category');

    const rows = [['Course', 'Category', '% Complete', 'Time Spent (min)', 'Lessons Completed', 'Last Activity']];
    allProgress.forEach(p => {
      const completedLessons = p.lessons.filter(l => l.completed).length;
      rows.push([
        p.course.title,
        p.course.category,
        p.percentComplete,
        p.totalTimeSpent,
        completedLessons,
        p.lastActivity ? p.lastActivity.toISOString().split('T')[0] : 'N/A'
      ]);
    });

    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=progress.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
