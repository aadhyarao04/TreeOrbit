import mongoose from 'mongoose';

export const connectDB = async (uri) => {
  const connection = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
};
