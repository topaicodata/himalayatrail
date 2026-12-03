import mongoose from "mongoose"

const bookingScheme = new mongoose.Schema(
    {
        source: {
            type: String,
            enum: ["POS", "Web"],
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            default: "",
        },
        address: {
            type: String,
            default: "",
        },
        city: {
            type: String,
            default: "",
        },
        country: {
            type: String,
            default: "",
        },
        contact: {
            type: String,
            default: "",
        },
        travellers: {
            type: Number,
            required: true,
            min: 1,
        },
        message: {
            type: String,
            default: "",
        },
        trekId: {
            type: Number,
            required: true,
        },
        trekTitle: {
            type: String,
            required: true,
        },
        startDate: {
            type: String,
            default: null,
        },
        endDate: {
            type: String,
            default: null,
        },

        options: {
            accommodation: {
                type: String,
                enum: ["Standard", "Deluxe", "Luxury"],
                default: "Standard",
            },
            airportPickup: {
                type: String,
                enum: ["yes", "no"],
                default: "yes",
            },
            transportation: {
                type: String,
                enum: ["public", "private"],
                default: "public",
            },
            guide: {
                type: String,
                enum: ["yes", "no"],
                default: "yes",
            },
            porter: {
                type: String,
                enum: ["yes", "no"],
                default: "no",
            },
            outdoorCamping: {
                type: String,
                enum: ["yes", "no"],
                default: "no",
            },
            motorcycleTour: {
                type: String,
                enum: ["yes", "no"],
                default: "no",
            },
        },

        days: {
            type: Number,
            required: true,
        },
        groupTier: {
            type: Number,
            required: true,
        },
        minPrice: {
            type: Number,
            required: true,
        },
        maxPrice: {
            type: Number,
            required: true,
        },
        subtotal: {
            type: Number,
            required: true,
        },
        discountRate: {
            type: Number,
            default: 0,
        },
        discount: {
            type: Number,
            default: 0,
        },
        pricePerPerson: {
            type: Number,
            required: true,
        },
        total: {
            type: Number,
            required: true,
        },

        status: {
            type: String,
            enum: ["pending", "confirmed", "cancelled"],
            default: "pending",
        },
    },
    {
        timestamps: true,
    }
);

const Booking = mongoose.model("Booking", bookingScheme)

export default Booking;