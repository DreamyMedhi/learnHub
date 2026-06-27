const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  lessonId: { type: mongoose.Schema.Types.ObjectId },
  type: {
    type: String,
    enum: ['lesson_start', 'lesson_complete', 'quiz_attempt', 'course_enroll', 'login', 'resource_view'],
    required: true
  },
  duration: { type: Number, default: 0 }, // minutes for the session
  score: { type: Number },
  metadata: { type: mongoose.Schema.Types.Mixed },
  date: { type: Date, default: Date.now }
}, { timestamps: false });

activitySchema.index({ student: 1, date: -1 });
activitySchema.index({ student: 1, course: 1, date: -1 });

module.exports = mongoose.model('Activity', activitySchema);
