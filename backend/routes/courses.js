const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const Progress = require('../models/Progress');
const Activity = require('../models/Activity');
const { protect, requireRole } = require('../middleware/auth');

// GET /api/courses - list all courses
router.get('/', protect, async (req, res) => {
  try {
    const courses = await Course.find({ isPublished: true })
      .populate('mentor', 'name avatar')
      .select('-lessons.videoUrl');
    res.json(courses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/courses/:id - course details
router.get('/:id', protect, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).populate('mentor', 'name avatar bio');
    if (!course) return res.status(404).json({ message: 'Course not found' });

    let progress = null;
    if (req.user.role === 'student') {
      progress = await Progress.findOne({ student: req.user._id, course: course._id });
    }
    res.json({ course, progress });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/courses/:id/enroll
router.post('/:id/enroll', protect, requireRole('student'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const existing = await Progress.findOne({ student: req.user._id, course: course._id });
    if (existing) return res.status(409).json({ message: 'Already enrolled' });

    const lessonProgress = course.lessons.map(l => ({
      lessonId: l._id,
      lessonTitle: l.title,
      completed: false,
      timeSpent: 0
    }));

    const progress = await Progress.create({
      student: req.user._id,
      course: course._id,
      lessons: lessonProgress
    });

    await Activity.create({
      student: req.user._id,
      course: course._id,
      type: 'course_enroll'
    });

    res.status(201).json(progress);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/courses/:courseId/lessons/:lessonId/complete
router.put('/:courseId/lessons/:lessonId/complete', protect, requireRole('student'), async (req, res) => {
  try {
    const { timeSpent, score } = req.body;
    const progress = await Progress.findOne({
      student: req.user._id,
      course: req.params.courseId
    });
    if (!progress) return res.status(404).json({ message: 'Progress not found, enroll first' });

    const lesson = progress.lessons.find(l => l.lessonId.toString() === req.params.lessonId);
    if (!lesson) return res.status(404).json({ message: 'Lesson not found in progress' });

    lesson.completed = true;
    lesson.completedAt = new Date();
    lesson.timeSpent = (lesson.timeSpent || 0) + (timeSpent || 0);
    if (score !== undefined) lesson.score = score;

    progress.lastActivity = new Date();
    progress.recalculate();
    await progress.save();

    await Activity.create({
      student: req.user._id,
      course: req.params.courseId,
      lessonId: req.params.lessonId,
      type: 'lesson_complete',
      duration: timeSpent || 0,
      score: score || null
    });

    res.json(progress);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
