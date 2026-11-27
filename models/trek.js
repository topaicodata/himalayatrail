import mongoose from "mongoose";

const trekSchema = new mongoose.Schema({
    legacyId: { type: Number, unique: true },
    title: { type: String, required: true, trim: true },
    duration: { type: String, required: true },
    difficulty: { type: String, required: true, enum: ["Easy", "Moderate", "Hard"] },
    minPrice: { type: Number, required: true, min: 0 },
    maxPrice: { type: Number, required: true, min: 0 },
    route: { type: String, required: true },
    image: { type: String, required: true },
    description: { type: String, required: true },
});

const Trek = mongoose.model("Trek", trekSchema);

export default Trek;