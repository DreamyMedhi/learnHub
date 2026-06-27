const mongoose = require('mongoose');

const lessonProgressSchema = new mongoose.Schema({
  lessonId: { type: mongoose.Schema.Types.ObjectId, required: true },
  lessonTitle: { type: String },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date },
  timeSpent: { type: Number, default: 0 }, // minutes
  score: { type: Number, default: null }   // quiz score if applicable
});

const progressSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  lessons: [lessonProgressSchema],
  percentComplete: { type: Number, default: 0 },
  totalTimeSpent: { type: Number, default: 0 }, // minutes
  lastActivity: { type: Date, default: Date.now },
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: null },
  streakDays: { type: Number, default: 0 }
}, { timestamps: true });

progressSchema.index({ student: 1, course: 1 }, { unique: true });

progressSchema.methods.recalculate = function () {
  const completed = this.lessons.filter(l => l.completed).length;
  this.percentComplete = this.lessons.length > 0
    ? Math.round((completed / this.lessons.length) * 100)
    : 0;
  this.totalTimeSpent = this.lessons.reduce((sum, l) => sum + (l.timeSpent || 0), 0);
  if (this.percentComplete === 100 && !this.completedAt) {
    this.completedAt = new Date();
  }
};

module.exports = mongoose.model('Progress', progressSchema);
