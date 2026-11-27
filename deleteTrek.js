import "dotenv/config";
import { DBconnect } from "./app/db.js";
import Trek from "./models/trek.js";

const deleteTrek = async () => {
    try {
        await DBconnect();
        const result = await Trek.deleteMany({});
        console.log(`Deleted ${result.deletedCount} treks from the database.`);
    } catch (error) {
        console.error("Error deleting treks:", error.message);
    } finally {
        process.exit();
    }
};
deleteTrek();