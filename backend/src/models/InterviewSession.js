const mongoose = require('mongoose');

const InterviewSessionSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true }, // Can be ObjectId or anonymous UUID
    resumeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume' },
    mode: {
      type: String,
      enum: ['resume', 'field'],
      required: true,
      default: 'field',
    },
    field: { type: String, default: '' }, // e.g. "React", "Python", "Data Science"
    type: {
      type: String,
      enum: ['hr', 'technical', 'behavioral', 'aptitude'],
      required: true,
    },
    domain: { type: String, default: 'general' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
    },
    startedAt: { type: Date },
    completedAt: { type: Date },
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
    responseIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Response' }],
    // Movement/integrity metrics aggregated from frontend
    integrityMetrics: {
      tabSwitchCount: { type: Number, default: 0 },
      faceOutOfFrameCount: { type: Number, default: 0 },
      excessiveMovementCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InterviewSession', InterviewSessionSchema);
