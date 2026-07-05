// Connect to a database
import mongoose from "mongoose";

const DBconnect = async () => {
    if (!process.env.Mongo_URI) {
        console.log("MONGO_URI not set - skipping MongoDB connection, using in-memory data");
        return;
    }

    try{
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected");
        
    } catch (err) {
        console.error("MongoDB connection failed:", err.message);
        process.exit(1);
    }
};

export { DBconnect };