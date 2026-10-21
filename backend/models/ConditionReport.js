import mongoose from 'mongoose';

const conditionReportSchema = new mongoose.Schema(
  {
    tree: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tree',
      required: true,
      index: true,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['Healthy', 'Needs Water', 'Damaged', 'Dead'],
      required: true,
    },
    comment: {
      type: String,
      maxlength: 1000,
      trim: true,
      default: '',
    },
    photoUrl: {
      type: String,
      default: '',
    },
    reviewStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewComment: {
      type: String,
      maxlength: 1000,
      trim: true,
      default: '',
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

conditionReportSchema.index({ reviewStatus: 1, createdAt: -1 });
conditionReportSchema.index({ submittedBy: 1, createdAt: -1 });
conditionReportSchema.index({ tree: 1, reviewStatus: 1, createdAt: -1 });

export default mongoose.model('ConditionReport', conditionReportSchema);
