
const express = require("express");
const cors = require("cors");
const { db, auth } = require("./firebase");

const app = express();

app.use(cors());
app.use(express.json());

const locations = {
    mall: ["Brookefields", "Prozone Mall", "Fun Mall"],
    hospital: ["KMCH", "GKNM Hospital", "PSG Hospitals"],
    college: ["PSG Tech", "CIT", "Kumaraguru College"],
    theatre: ["KG Cinemas", "Broadway Cinemas", "PVR Brookefields"]
};

app.get("/", (req, res) => {
    res.send("SmartPark Backend is Running!");
});

// REGISTER
app.post("/register", async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        if (!name || !email || !phone || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters"
            });
        }

        const userRecord = await auth.createUser({
            email,
            password,
            displayName: name
        });

        await db.collection("users").doc(userRecord.uid).set({
            name,
            email,
            phone,
            createdAt: new Date()
        });

        res.status(201).json({
            success: true,
            message: "Registration Successful!"
        });

    } catch (error) {
        console.error("Registration Error:", error);

        res.status(400).json({
            success: false,
            message: error.code === "auth/email-already-exists"
                ? "Email already registered"
                : "Registration Failed"
        });
    }
});

// MULTI-LOCATION BOOKING
app.post("/booking", async (req, res) => {
    try {
        const {
            name,
            vehicle,
            category,
            location,
            slot,
            date,
            entry,
            exit
        } = req.body;

        if (
            !name || !vehicle || !category ||
            !location || !slot || !date ||
            !entry || !exit
        ) {
            return res.status(400).json({
                success: false,
                message: "All booking details are required"
            });
        }

        if (
            !locations[category] ||
            !locations[category].includes(location)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid parking location"
            });
        }

        const validSlot = /^P(0[1-9]|[12][0-9]|30)$/;

        if (!validSlot.test(slot)) {
            return res.status(400).json({
                success: false,
                message: "Invalid parking slot. Choose P01 to P30."
            });
        }

        if (
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(entry) ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(exit) ||
            entry >= exit
        ) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid time range."
            });
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking date"
            });
        }

        const snapshot = await db.collection("bookings")
            .where("slot", "==", slot)
            .where("date", "==", date)
            .where("location", "==", location)
            .get();

        const isOverlapping = snapshot.docs.some(doc => {
            const booking = doc.data();

            return (
                booking.status === "Booked" &&
                entry < booking.exit &&
                exit > booking.entry
            );
        });

        if (isOverlapping) {
            return res.status(409).json({
                success: false,
                message: "This slot is already booked at this location for the selected time!"
            });
        }

        const bookingRef = await db.collection("bookings").add({
            name,
            vehicle,
            category,
            location,
            slot,
            date,
            entry,
            exit,
            status: "Booked",
            createdAt: new Date()
        });

        res.status(201).json({
            success: true,
            message: "Parking Booked Successfully!",
            bookingId: bookingRef.id
        });

    } catch (error) {
        console.error("Booking Error:", error);

        res.status(500).json({
            success: false,
            message: "Booking Failed"
        });
    }
});

// CANCEL BOOKING
app.put("/booking/cancel/:id", async (req, res) => {
    try {
        const bookingRef = db.collection("bookings").doc(req.params.id);
        const bookingDoc = await bookingRef.get();

        if (!bookingDoc.exists) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        if (bookingDoc.data().status === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Booking already cancelled"
            });
        }

        await bookingRef.update({
            status: "Cancelled"
        });

        res.json({
            success: true,
            message: "Booking Cancelled Successfully!"
        });

    } catch (error) {
        console.error("Cancel Booking Error:", error);

        res.status(500).json({
            success: false,
            message: "Cancellation Failed"
        });
    }
});

// FETCH BOOKINGS
app.get("/bookings", async (req, res) => {
    try {
        const snapshot = await db.collection("bookings")
            .orderBy("createdAt", "desc")
            .get();

        const bookings = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        res.json({
            success: true,
            bookings
        });

    } catch (error) {
        console.error("Fetch Booking Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch bookings"
        });
    }
});

const PORT = 5000;

app.listen(PORT, () => {
    console.log("Firebase Connected Successfully!");
    console.log(`SmartPark Server running on port ${PORT}`);
});
