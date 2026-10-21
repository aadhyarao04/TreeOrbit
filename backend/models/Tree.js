import mongoose from 'mongoose';

const treeSchema = new mongoose.Schema(
  {
    species: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    plantationDate: {
      type: Date,
      required: true,
    },
    locationCoords: {
      latitude: {
        type: Number,
        required: true,
        min: -90,
        max: 90,
      },
      longitude: {
        type: Number,
        required: true,
        min: -180,
        max: 180,
      },
    },
    locationType: {
      type: String,
      enum: ['roadside', 'government land', 'forest', 'private'],
      required: true,
    },
    status: {
      type: String,
      enum: ['Healthy', 'Needs Water', 'Damaged', 'Dead'],
      default: 'Healthy',
    },
    qrCodeId: {
      type: String,
      required: true,
      unique: true,
    },
    photoUrl: {
      type: String, // URL from storage
      default: '',
    },
    plantedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    maintenanceHistory: [
      {
        action: String, // e.g. "Watered", "Weeded"
        performedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        date: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

treeSchema.index({ createdAt: -1 });
treeSchema.index({ status: 1, createdAt: -1 });

const Tree = mongoose.model('Tree', treeSchema);
export default Tree;
