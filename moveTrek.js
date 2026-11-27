import { tasks } from "./app/myModule.js";

import "dotenv/config";
import { DBconnect } from "./app/db.js";
import Trek from "./models/trek.js";

const moveTrek = async () => {
    try {
        await DBconnect();
        const treks = tasks.map((task) => ({
            legacyId: task.id,
            title: task.title,
            duration: task.duration,
            difficulty: task.level.toLowerCase() === "high" ? "Hard" : "Moderate",
            minPrice: Number(task.price.match(/\d+/g)[0]),
            maxPrice: Number(task.price.match(/\d+/g)[1]),
            route: task.route,
            image: task.image,
            description: task.description,
        }));
        console.log(treks);
        const result = await Trek.bulkWrite(
            treks.map((trek) => ({
                updateOne: {
                    filter: { legacyId: trek.legacyId },
                    update: { $set: trek },
                    upsert: true,
                }
            }))
        );
        console.log("Moved from myModule:", result);
    } catch (error) {
        console.error("Error connecting to the database:", error.message);
    } finally {
        process.exit();
    }
};
moveTrek();