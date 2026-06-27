const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  duration: { type: Number, required: true }, // minutes
  order: { type: Number, required: true },
  videoUrl: { type: String },
  resources: [{ title: String, url: String }],
  tags: [String]
});

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
  thumbnail: { type: String, default: '' },
  mentor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lessons: [lessonSchema],
  totalDuration: { type: Number, default: 0 },
  tags: [String],
  isPublished: { type: Boolean, default: true }
}, { timestamps: true });

courseSchema.pre('save', function (next) {
  this.totalDuration = this.lessons.reduce((sum, l) => sum + l.duration, 0);
  next();
});

module.exports = mongoose.model('Course', courseSchema);
