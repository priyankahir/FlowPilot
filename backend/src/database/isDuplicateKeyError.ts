import mongoose from "mongoose";

const DUPLICATE_KEY = 11000;

export const isDuplicateKeyError = (error: unknown): boolean =>
  error instanceof mongoose.mongo.MongoServerError &&
  error.code === DUPLICATE_KEY;
