//imports mongoose library that let Node.js applications connect to MongoDB
import mongoose from "mongoose";

// Create the connection function
const DBconnect = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is not set in .env");
        return;
    }
// Connect to MongoDB
    try{
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected");
        
    } catch (err) {
        console.error("MongoDB connection failed:", err.message);
        process.exit(1);
    }
};

export { DBconnect };