import mongoose, { Document, Model, Schema } from "mongoose";

export interface ITrip extends Document {
  _id: string;
  userId: string;
  title: string;
  destination: string;
  startDate: Date;
  endDate: Date;
  budget?: number;
  description?: string;
  itinerary?: {
    day: number;
    activities: string[];
    location: string;
  }[];
  images?: string[];
  status: "draft" | "published" | "completed";
  createdAt: Date;
  updatedAt: Date;
}

const TripSchema = new Schema<ITrip>(
  {
    userId: {
      type: String,
      required: true,
      ref: "User",
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    destination: {
      type: String,
      required: true,
      trim: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    budget: {
      type: Number,
      min: 0,
    },
    description: {
      type: String,
      trim: true,
    },
    itinerary: [
      {
        day: {
          type: Number,
          required: true,
        },
        activities: [
          {
            type: String,
            trim: true,
          },
        ],
        location: {
          type: String,
          trim: true,
        },
      },
    ],
    images: [
      {
        type: String,
      },
    ],
    status: {
      type: String,
      enum: ["draft", "published", "completed"],
      default: "draft",
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes for faster queries
TripSchema.index({ userId: 1 });
TripSchema.index({ destination: 1 });
TripSchema.index({ createdAt: -1 });

const Trip: Model<ITrip> =
  mongoose.models.Trip || mongoose.model<ITrip>("Trip", TripSchema);

export default Trip;
