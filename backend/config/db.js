import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { isPureMockMode } from '../utils/mockData.js';

let mongoServer;

const shouldUseMockData = () => process.env.USE_MOCK_DATA === 'true';
const canFallbackToMemory = () =>
  process.env.NODE_ENV !== 'production' && process.env.ALLOW_MEMORY_FALLBACK !== 'false';

export const connectDB = async () => {
  if (isPureMockMode()) {
    console.warn('Starting backend in pure mock mode without MongoDB');
    return null;
  }

  let uri = process.env.MONGO_URI;

  if (!uri && !shouldUseMockData()) {
    throw new Error('MONGO_URI is not configured');
  }

  try {
    if (shouldUseMockData()) {
      mongoServer = await MongoMemoryServer.create();
      uri = mongoServer.getUri();
      console.log('MongoDB fallback enabled: using in-memory database');
    }

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });

    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    if (!shouldUseMockData() && canFallbackToMemory()) {
      console.warn(`MongoDB primary connection failed: ${error.message}`);
      console.warn('Falling back to pure mock mode for development startup');
      process.env.USE_PURE_MOCK = 'true';
      return null;
    }

    console.error(`MongoDB connection error: ${error.message}`);
    throw error;
  }
};
