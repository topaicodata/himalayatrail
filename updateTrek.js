import "dotenv/config";
import { DBconnect } from "./app/db.js";
import Trek from "./models/trek.js";

const updateTrek = async () => {
    try {
        await DBconnect();
        const result = await Trek.updateOne(
            { title: "Gosaikunda" }, // Filter to find the trek to update
            { $set: { minPrice: 850, maxPrice: 1100 } } // Update the minPrice and maxPrice
        );
        console.log("Trek updated:", result);
    } catch (error) {
        console.error("Error connecting to the database:", error.message);
    } finally {
        process.exit();
    }
};
updateTrek();