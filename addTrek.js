import "dotenv/config";
import { DBconnect } from "./app/db.js";
import Trek from "./models/trek.js";

const addTrek = async () => {
    try {
        await DBconnect();

        const newTrek = await Trek.create({
            title: "Gosaikunda",
            duration: "5-7 days",
            difficulty: "Moderate",
            minPrice: 800,
            maxPrice: 1000,
            route: "Kutumgsang-Thade pati-Gosaikunda-Dhunche",
            image: "image/TserkoRi.jpg",
            description: "The Gosaikunda trek is a popular trekking route in the Himalayas that takes you to the sacred Gosaikunda Lake, located in the Langtang National Park. The trek offers stunning views of the surrounding mountains, including Langtang Lirung and Ganesh Himal, as well as a chance to experience the unique culture of the Tamang people who live in the region. The trek typically takes around 5-7 days and is considered a moderate trek due to the high altitude and rugged terrain. However, it is also one of the most rewarding treks."
        });

        console.log("New trek created");
        console.log(newTrek);
    } catch (error) {
        console.error("Error adding trek:", error.message);
    } finally {
        process.exit();
    }
};
addTrek();