import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['report', 'adoption', 'maintenance', 'system'],
      required: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 120,
    },
    message: {
      type: String,
      required: true,
      maxlength: 500,
    },
    tree: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tree',
      default: null,
    },
    report: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ConditionReport',
      default: null,
    },
    maintenanceTask: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MaintenanceTask',
      default: null,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
