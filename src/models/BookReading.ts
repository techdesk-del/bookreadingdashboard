import mongoose, { Schema, Document, Model } from 'mongoose';
import type { ReadingStatus, PresentationStatus } from '@/types/dashboard';

export interface IBookReading extends Document {
  employeeName: string;
  employeeId: string;
  department: string;
  bookTitle: string;
  author: string;
  startDate: string | null;
  endDate: string | null;
  totalPages: number;
  pagesRead: number;
  status: ReadingStatus;
  presentation: PresentationStatus;
  remarks: string;
  createdAt: Date;
  updatedAt: Date;
}

const BookReadingSchema = new Schema<IBookReading>(
  {
    employeeName: { type: String, required: true, trim: true, index: true },
    employeeId: { type: String, default: '', trim: true },
    department: { type: String, default: '', trim: true, index: true },
    bookTitle: { type: String, required: true, trim: true },
    author: { type: String, default: '', trim: true },
    startDate: { type: String, default: null },
    endDate: { type: String, default: null },
    totalPages: { type: Number, default: 0, min: 0 },
    pagesRead: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['Reading', 'Completed', 'Dropped'],
      default: 'Reading',
      index: true,
    },
    presentation: {
      type: String,
      enum: ['Done', '-'],
      default: '-',
    },
    remarks: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

export const BookReading: Model<IBookReading> =
  mongoose.models.BookReading ||
  mongoose.model<IBookReading>('BookReading', BookReadingSchema);
