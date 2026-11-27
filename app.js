// Load environment variables from .env file
import "dotenv/config";

import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import { appName, slogan } from "./app/myModule.js";
import { DBconnect } from "./app/db.js";
import Trek from "./models/trek.js";

const app = express();
const PORT = process.env.PORT || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Only connects if MONGO_URI is set — otherwise the app keeps using the
// in-memory `tasks` array from app/myModule.js.
// await DBconnect();

app.use(cors());
app.use(express.json());

// Serve static files(website) from the frontend directory
app.use(express.static(path.join(__dirname, "frontend")));

// Get trekking destination
app.get("/api/data", async (req, res) => {
  try {
    const treks = await Trek.find().sort({ legacyId: 1 });

    const destination = treks.map((trek) => ({
      id: trek.legacyId,
      title: trek.title,
      level: trek.difficulty === "Hard" ? "High" : "Moderate",
      duration: trek.duration,
      price: `$${trek.minPrice} - $${trek.maxPrice}`,
      minPrice: trek.minPrice,
      maxPrice: trek.maxPrice,
      route: trek.route,
      image: trek.image,
      description: trek.description,
    }));

    res.json({
      destination,
      name: appName,
      tagline: slogan
    });
  } catch (error) {
    console.error("Error fetching treks:", error.message);
    res.status(500).json({ error: "Failed to fetch treks" });
  }
});

// Get one trek
app.get("/api/data/:productID", async (req, res) => {
  try {
    const { productID } = req.params;
    const trek = await Trek.findOne({ 
      legacyId: Number(productID) 
    });
    if (!trek) return res.status(404).send("Trek route does not exist");
    res.json({
      id: trek.legacyId,
      title: trek.title,
      level: trek.difficulty === "Hard" ? "High" : "Moderate",
      duration: trek.duration,
      price: `$${trek.minPrice} - $${trek.maxPrice}`,
      route: trek.route,
      image: trek.image,
      description: trek.description,
    });
  } catch (error) {
    console.error("Error fetching trek:", error.message);
    res.status(500).json({ error: "Failed to fetch trek" });
  }
});



//--- Admin / POS: bookings ---

const ADMIN_KEY = process.env.ADMIN_KEY || "himalayaAdmin"; //Change this for real use

if (!ADMIN_KEY) {
  throw new Error("ADMIN_KEY is not set");
}

// Store booking records
let bookings = [];
let nextBookingId = 1;

function requireAdmin(req, res, next) {
    
  if (req.get("x-admin-key") !== ADMIN_KEY) {
    return res.status(401).json({ error: "Missing Admin key" });
  }

  next();
}

function calculateBooking({
  trek, 
  travellers,
  startDate,
  endDate,
  options,
}) {
  const guestCount = Number(travellers);
  if (!Number.isInteger(guestCount) || guestCount < 1) {
    throw new Error("Travellers must be a positive whole number");
  }
  if (
    options !== undefined &&
    (options === null || typeof options !== "object" || Array.isArray(options))
  ) {
    throw new Error("Options Package Invalid");
  }
  const selectedOptions = options || {};
  
  // Default package options if not provided
  const packageOptions = {
    accommodation: selectedOptions.accommodation ?? "Standard",
    airportPickup: selectedOptions.airportPickup ?? "no",
    transportation: selectedOptions.transportation ?? "public",
    guide: selectedOptions.guide ?? "no",
    porter: selectedOptions.porter ?? "no",
    outdoorCamping: selectedOptions.outdoorCamping ?? "no",
    motorcycleTour: selectedOptions.motorcycleTour ?? "no",
  };

  const validOptions = {
    accommodation: ["Standard", "Deluxe", "Luxury"],
    airportPickup: ["yes", "no"],
    transportation: ["public", "private"],
    guide: ["yes", "no"],
    porter: ["yes", "no"],
    outdoorCamping: ["yes", "no"],
    motorcycleTour: ["yes", "no"],
  };

  for (const [key, allowedValues] of Object.entries(validOptions)) {
    if (!allowedValues.includes(packageOptions[key])) {
      throw new Error(`Invalid selection for ${key}.`);
    }
  }
  
  // Calculate days
  let days = 1;
  
  if (startDate && endDate) {
    const perseDate = (value) => {
      if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
      ) {
        return null;
      }
      
      const [year, month, day] = value.split("-").map(Number);
      const timestamp = Date.UTC(year, month - 1, day);
      const date = new Date(timestamp);
      if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
      ) {
        return null;
      }
      return timestamp;
    };
    
    const start = perseDate(startDate);
    const end = perseDate(endDate);
    
    if (start === null || end === null || end < start) {
      throw new Error("Invalid date range");
    }
    days = Math.floor((end - start) / 86400000) + 1;
  }
  
  const hasDailyOptions = 
  packageOptions.guide === "yes" ||
  packageOptions.porter === "yes" ||
  packageOptions.outdoorCamping === "yes" ||
  packageOptions.motorcycleTour === "yes";
  
  if (hasDailyOptions && (!startDate || !endDate)) {
    throw new Error("StartDate and EndDate are required for daily options");
  }
  
  const groupTier = Math.ceil(guestCount / 7);
  const basePrice = Number(trek.minPrice);
  const accommodationPrice = {
    Standard: 0,
    Deluxe: 20,
    Luxury: 50,
  };
  
  const accommodationCost = accommodationPrice[packageOptions.accommodation];
  const campingCost = packageOptions.outdoorCamping === "yes" ? 60 * days : 0;
  const motorcycleCost = packageOptions.motorcycleTour === "yes" ? 90 * days : 0;
  const perPersonOption = accommodationCost + campingCost + motorcycleCost;
  
  const airportCost = packageOptions.airportPickup === "yes" ? 20 : 0;
  const transportCost = packageOptions.transportation === "private" ? 50 : 0;
  const guideCost = packageOptions.guide === "yes" ? 80 * days : 0;
  const porterCost = packageOptions.porter === "yes" ? 40 * days : 0;
  const groupOptions = (airportCost + transportCost + guideCost + porterCost) * groupTier;

  const subTotal = (basePrice + perPersonOption) * guestCount + groupOptions;

  const discountRate = guestCount >= 2 ? 0.05 : 0;
  const discount = subTotal * discountRate;
  const total = subTotal - discount;
  
  const money = (amount) => 
    Math.round((amount + Number.EPSILON) * 100) / 100;
  
  return {
    options: packageOptions,
    days,
    groupTier,
    basePrice,
    perPersonOption: money(perPersonOption),
    groupOptions: money(groupOptions),
    subTotal: money(subTotal),
    discountRate,
    discount: money(discount),
    pricePerPerson: money(total / guestCount),
    total: money(total),
  };
}


// Submit a booking
app.post("/api/bookings", async (req, res) => {
  try {
    const {
      name, 
      email, 
      address, 
      city, 
      country, 
      contact, 
      travellers, 
      message, 
      trekId, 
      startDate, 
      endDate, 
      source,
      options,
    } = req.body;
    console.log("Booking", req.body);
    console.log("Travellers reveived",travellers);

    // Find the selected trek in MondoDB
    const trek = await Trek.findOne({ legacyId: Number(trekId) });
    if (!trek) {
      return res.status(400).json({ error: "Invalid trekId selected" });
    }

    const pricing = calculateBooking({
      trek,
      travellers,
      startDate,
      endDate,
      options
    });

    // const guestCount = Math.max(1, Number(travellers) || 1);
    const newBooking = {
      id: nextBookingId++,
      source: source === "pos" ? "POS" : "Web",
      name: name || "Walk-in customer",
      email: email || "",
      address: address || "",
      city: city || "",
      country: country || "",
      contact: contact || "",
      travellers: Number(travellers),
      message: message || "",
      trekId: trek.legacyId,
      trekTitle: trek.title,

      // Admin Only:
      
      startDate: startDate || null,
      endDate: endDate || null,
      
      options: pricing.options,
      
      days: pricing.days,
      groupTier: pricing.groupTier,
      minPrice: trek.minPrice,
      maxPrice: trek.maxPrice,
      subtotal: pricing.subTotal,
      discountRate: pricing.discountRate,
      discount: pricing.discount,
      pricePerPerson: pricing.pricePerPerson,
      total: pricing.total,

      status: source === "pos" ? "confirmed" : "pending",
      createdAt: new Date().toISOString(),
    };
    bookings.push(newBooking);

    const {
      minPrice,
      maxPrice,
      ...customerBooking
    } = newBooking; // Exclude minPrice and maxPrice from the response

    res.status(201).json(customerBooking);
  } catch (error) {
    console.error("Error processing booking:", error.message);
    res.status(400).json({ error: error.message || "Failed to process booking" });
  }
});

//Admin: View all bookings (web requests + POS sales)
app.get("/api/bookings", requireAdmin, (req, res) => {
  res.json({ bookings });
});

//Admin: confirm / cancel a request
app.patch("/api/bookings/:id/status", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!["pending", "confirmed", "cancelled"].includes(status)) {
    return res.status(400).json({ error: "Invalid status value" });
  }
  const booking = bookings.find((b) => b.id === id);
  if (!booking) return res.status(404).json({ error: "Booking not found" });
  booking.status = status;
  res.json(booking);
});

//Admin: delete a booking entirely: (requireAdmin) Protect admin route
app.delete("/api/bookings/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const before = bookings.length;
  bookings = bookings.filter((b) => b.id !== id);
  if (bookings.length === before) {
    return res.status(404).json({ error: "Booking not found" });
  }
  res.status(204).end();
});

app.use((req, res) => {
  res.status(404).send("<h1>Not found</h1>");
});

// Start backend server
async function startServer() {
  try {
    await DBconnect();
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
}
startServer();   
