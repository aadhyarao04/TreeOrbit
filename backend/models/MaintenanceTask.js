import mongoose from 'mongoose';

const maintenanceTaskSchema = new mongoose.Schema(
  {
    tree: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tree',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 1000,
    },
    taskType: {
      type: String,
      enum: ['watering', 'protection', 'soil-care', 'pest-control', 'inspection', 'other'],
      required: true,
    },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high', 'urgent'],
      default: 'normal',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'assigned', 'in_progress', 'completed', 'verified', 'rejected'],
      default: 'pending',
      required: true,
      index: true,
    },
    completionDetails: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    completionPhotoUrl: {
      type: String,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewComment: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

maintenanceTaskSchema.index({ assignedTo: 1, status: 1, updatedAt: -1 });
maintenanceTaskSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('MaintenanceTask', maintenanceTaskSchema);
