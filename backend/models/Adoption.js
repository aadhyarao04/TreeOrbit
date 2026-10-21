import mongoose from 'mongoose';

const adoptionSchema = new mongoose.Schema(
  {
    tree: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tree',
      required: true,
    },
    adopter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'ended'],
      default: 'active',
      required: true,
    },
    adoptedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

adoptionSchema.index(
  { tree: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } }
);
adoptionSchema.index({ adopter: 1, status: 1, adoptedAt: -1 });

export default mongoose.model('Adoption', adoptionSchema);
