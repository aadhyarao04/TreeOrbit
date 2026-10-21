import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
{
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80,
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
  },

  password: {
    type: String,
    required: true,
    minlength: 8,
  },

  role: {
    type: String,
    enum: ['citizen','volunteer','officer'],
    default: 'citizen',
  },

  /* NEW ADDRESS FIELDS */

  address: {
    street: String,
    city: String,
    state: String,
    pincode: String
  },

  locationCoords: {
    latitude: Number,
    longitude: Number
  },

  profilePhoto: {
    type: String,
    default: '',
  }

},
{
  timestamps: true,
}
);

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

const User = mongoose.model('User', userSchema);
export default User;
