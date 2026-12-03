// Load environment variables from .env file
import "dotenv/config";

import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import { appName, slogan } from "./app/myModule.js";
import { DBconnect } from "./app/db.js";
import Trek from "./models/trek.js";
import Booking from "./models/bookings.js";

import session from "express-session";
import MongoStore from "connect-mongo";
import { rateLimit } from "express-rate-limit";
import { randomBytes, timingSafeEqual } from "node:crypto";

const app = express();
const PORT = process.env.PORT || 3000;

const ADMIN_KEY = process.env.ADMIN_KEY?.trim();
if (!ADMIN_KEY) {
  throw new Error("ADMIN_KEY is not set");
}

const SESSION_SECRET = process.env.SESSION_SECRET?.trim();
if (!SESSION_SECRET) {
  throw new Error("SESSION_SECRET is not configured");
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Only connects if MONGO_URI is set — otherwise the app keeps using the
// in-memory `tasks` array from app/myModule.js.
// await DBconnect();

app.use(cors());
app.use(express.json());

app.use(
  session({
    name: "himalayatrail.sid",
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    store: MongoStore.create({
      mongoUrl: process.env.MONGO_URI,
      collectionName: "session",
      ttl: 8 * 60 * 60,
    }),

    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 8 * 60 * 60 * 1000,
    },
  })
);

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
      legacyId: selectTrekId 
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

// check if the browser has an authenticated administrator session
function requireAdminSession(req, res, next) {
  if (req.session?.isAdmin !== true) {
    return res.status(401).json({
      error: "Administrator authentication required"
    });
  }
  next();
}

function requireCsrfToken(req, res, next) {
  const expectedToken = req.session?.csrfToken;
  const receivedToken = req.get("x-csrf-token");

  if (
    typeof expectedToken !== "string" || typeof receivedToken !== "string"
  ) {
    return res.status(403).json({
      error: "CSRF token missing"
    });
  }
  const expected = Buffer.from(expectedToken, "utf8");
  const received = Buffer.from(receivedToken, "utf8");

  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    return res.status(403).json({
      error: "Invalid CSRF token"
    });
  }
  next();
}

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: false,

  message: {
    error: "Too many login attempts. Please try again in 15 minutes.",
  },
});

// Admin: Login
app.post("/api/admin/login", adminLoginLimiter, (req, res) => {
  const key = typeof req.body?.key === "string"
  ? req.body.key.trim()
  : "";

  if (!key || key !== ADMIN_KEY) {
    return res.status(401).json({
      error: "Incorrect admin key"
    });
  }

  // Generates the new session ID after successful login
  req.session.regenerate((error) => {
    if (error) {
      console.error("Session regeneration failed:", error.message);

      return res.status(500).json({
        error: "Unable to create admin session"
      });
    }
    req.session.isAdmin = true;
    req.session.csrfToken = randomBytes(32).toString("hex");

    // Save session before responding
    req.session.save((error) => {
      if (error) {
        console.error("Session save failed:", error.message);

        return res.status(500).json({
          error: "Unable to save admin session"
        });
      }
      res.json({
        message: "Login successful",
        csrfToken: req.session.csrfToken
      });
    });
  });
});

// ADMIN: Check current session
app.get("/api/admin/session", requireAdminSession, (req, res) => {
  if (!req.session.csrfToken) {
    req.session.csrfToken = randomBytes(32).toString("hex");
  }
  req.session.save((error) => {
    if (error) {
      console.error("CSRF session save failed:", error.message);
      return res.status(500).json({
        error: "Unable to retrieve security token",
      });
    }
    res.json({
      authenticate: true,
      csrfToken: req.session.csrfToken
    });
  });
});
      
// function requireAdminSession(req, res, next) {
//   console.log("Admin session check:", {
//     sessionExists: Boolean(req.session),
//     isAdmin: req.session?.isAdmin,
//     sessionIdExists: Boolean(req.sessionID),
//   });
//   if (req.session?.isAdmin !== true) {
//     return res.status(401).json({
//       error: "Administrator authentication requirred",
//     });
//   }
//   next();
// }


// Admin: Logout
app.post("/api/admin/logout", requireAdminSession, requireCsrfToken, (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error("Session destruction failed", error.message);

      return res.status(500).json({
        error: "Unable to logout"
      });
    }
    res.clearCookie("himalayatrail.sid", {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax"
    });
    res.status(204).end();
  });
});

function validateBookingId(req, res, next) {
  const id = req.params.id;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return res.status(400).json({
      error: "Invalid booking ID",
    });
  }
  next();
}

function requireAdminForPOS(req, res, next) {
  if (req.body.source === "pos") {
    return requireAdminSession(req, res, next);
  }
  next()
}

function requireCsrfForPOS(req, res, next) {
  if (req.body?.source === "pos") {
    return requireCsrfToken(req, res, next);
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

  // reject unsupported option
  for (const key of Object.keys(selectedOptions)) {
    if (!Object.prototype.hasOwnProperty.call(validOptions, key)) {
      throw new Error(`Unknown booking option ${key}`);
    }
  }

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
app.post("/api/bookings", requireAdminForPOS, requireCsrfForPOS, async (req, res) => {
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

    const bookingSource = source ?? "Web";
    if (!["web", "pos"].includes(bookingSource)) {
      return res.status(400).json({
        error: "Invalid booking source"
      });
    }

    // Validate traveller count
    const guestCount = Number(travellers);
    if (!Number.isInteger(guestCount) || guestCount < 1) {
      return res.status(400).json({
        error: "Travellers must be positive whole number",
      });
    }

    // Clean customer information
    const customerName = typeof name === "string" ? name.trim() : "";
    const customerEmail = typeof email === "string" ? email.trim() : "";
    const customerContact = typeof contact === "string" ? contact.trim() : "";

    // Website booking must include name and contact
    if (bookingSource === "web" &&  !customerName) {
      return res.status(400).json({
        error: "Customer name is required"
      });
    }

    // Validate email if provided
    if (
      customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) 
    ) {
      return res.status(400).json({
        error: "please provide the valid email",
      });
    }

    // Validate contact if provided
    if (customerContact) {
      const digits = customerContact.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        return res.status(400).json({
          error: "Please provide the valid contact"
        });
      }
    }

    console.log("Booking", req.body);
    console.log("Travellers reveived",travellers);
    
    // Valid TrekId
    const selectTrekId = Number(trekId);
    if (!Number.isInteger(selectTrekId) || selectTrekId < 1) {
      return res.status(400).json({
        error: "Invalid trek ID",
      });
    }
    
    // Find the selected trek in MondoDB
    const trek = await Trek.findOne({ legacyId: selectTrekId });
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
      source: bookingSource === "pos" ? "POS" : "Web",
      name: customerName || "Walk-in customer",
      email: customerEmail || "",
      address: address || "",
      city: city || "",
      country: country || "",
      contact: customerContact || "",
      travellers: guestCount,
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

      status: bookingSource === "pos" ? "confirmed" : "pending",
      createdAt: new Date().toISOString(),
    };



    if (Boolean(startDate) !== Boolean(endDate)) {
      return res.status(400).json({
        error: "Both start and end date required",
      });
    }

    // Save booking in MongoDB
    const saveBooking = await Booking.create(newBooking);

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
app.get("/api/bookings", requireAdminSession, async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1});
    res.json({ bookings });
  } catch (error) {
    console.error("Error fetching booking:", error.message);
    res.status(500).json({ error: "Failed to fetch booking"});
  }
});

//Admin: confirm / cancel a request
app.patch("/api/bookings/:id/status", requireAdminSession, requireCsrfToken, validateBookingId, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["pending", "confirmed", "cancelled"].includes(status)) {
      return res.status(400).json({ error: "Invalid status value" });
    }

      const booking = await Booking.findById(req.params.id);
      if (!booking) return res.status(404).json({ error: "Booking not found" });

      booking.status = status; //Update booking status
      await booking.save(); //Save changes to MongoDB
      res.json(booking);
  } catch (error) {
    console.error("Error updating booking:", error.message);
    res.status(500).json({error: "Failed to update booking"});
    }
});

//Admin: delete a booking entirely: (requireAdmin) Protect admin route
app.delete("/api/bookings/:id", requireAdminSession, requireCsrfToken, validateBookingId, async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }
    
    res.status(204).end();
  } catch (error) {
    console.error("Error deleting booking:", error.message);
    res.status(500).json({ error: "Failed to delete booking"});
  }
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
