
const path = require("path");
const express = require("express");
const cors = require("cors");

const seatRoutes = require("./routes/seats");

const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);
const authRoutes = require("./routes/auth");
const adminAuth = require("./middleware/adminAuth");

require("dotenv").config();
const sessionStore = new MySQLStore({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    createDatabaseTable: true
});

const db = require("./database");
const movieRoutes = require("./routes/movies");
const showRoutes = require("./routes/shows");
const bookingRoutes = require("./routes/bookings");


const app = express();

app.use(cors());
app.use(express.json());
app.use(session({
    name: "cinegold.sid",
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 4
    }
}));
app.use(express.static(path.join(__dirname, "../frontend")));
app.use("/api/movies", movieRoutes);
app.use("/api/shows", showRoutes);

app.use("/api/seats", seatRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/auth", authRoutes);


// Homepage test
app.get("/", (req, res) => {
    res.send("Movie Theatre Booking API is running!");
});

// Database connection test
app.get("/api/db-test", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT DATABASE() AS database_name"
        );

        res.json({
            success: true,
            message: "MySQL connected successfully!",
            database: rows[0].database_name
        });

    } catch (error) {
        console.error("Database error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed."
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

