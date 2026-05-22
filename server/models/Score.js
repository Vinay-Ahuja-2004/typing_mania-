import mongoose from "mongoose";

const scoreSchema = new mongoose.Schema(
  {
    playerName: { type: String, required: true },
    wpm: { type: Number, required: true },
    accuracy: { type: Number, required: true },
    paragraph: { type: String, required: true },
  },
  { timestamps: true }
);

export const Score = mongoose.model("Score", scoreSchema);
