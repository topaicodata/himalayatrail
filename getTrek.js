import "dotenv/config";
import { DBconnect } from "./app/db.js";
import Trek from "./models/trek.js";

const getTrek = async () => {
    try {
        await DBconnect();
        const treks = await Trek.find();
        console.log("total treks:", treks.length);
        console.log(treks);
    } catch (error) {
        console.error("Error fetching treks:", error.message);
    } finally {
        process.exit();
    }
};
getTrek();