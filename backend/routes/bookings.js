
const express = require("express");
const router = express.Router();
const db = require("../database");
const adminAuth = require("../middleware/adminAuth");
const crypto = require("crypto");


// ==========================================
// GET: View all bookings (Admin)
// ==========================================

router.get("/", adminAuth, async (req, res) => {
    try {
        const [bookings] = await db.query(`
            SELECT
                b.booking_id,
                b.customer_name,
                b.customer_email AS email,
                b.customer_phone AS phone,
                m.movie_name,
                t.theatre_name,
                s.screen_name,
                sh.show_date,
                sh.show_time,
                b.total_amount,
                b.status,
                GROUP_CONCAT(
                    se.seat_number
                    ORDER BY se.seat_number
                ) AS seats
            FROM bookings b
            JOIN customers c
                ON b.customer_id = c.customer_id
            JOIN shows sh
                ON b.show_id = sh.show_id
            JOIN movies m
                ON sh.movie_id = m.movie_id
            JOIN screens s
                ON sh.screen_id = s.screen_id
            JOIN theatres t
                ON s.theatre_id = t.theatre_id
            LEFT JOIN booking_seats bs
                ON b.booking_id = bs.booking_id
            LEFT JOIN seats se
                ON bs.seat_id = se.seat_id
            GROUP BY b.booking_id
            ORDER BY b.created_at DESC
        `);

        res.json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {
        console.error("Admin bookings error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch bookings."
        });
    }
});


// ==========================================
// GET: Secure customer ticket using token
// ==========================================

router.get("/ticket/:token", async (req, res) => {
    try {
        const token = req.params.token;

        if (!/^[a-f0-9]{64}$/i.test(token)) {
            return res.status(400).json({
                success: false,
                message: "Invalid ticket token."
            });
        }

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const [rows] = await db.query(
            `SELECT
                b.booking_id,
                b.total_amount,
                b.status,
                b.customer_name,
                m.movie_name,
                t.theatre_name,
                sc.screen_name,
                s.show_date,
                s.show_time,
                GROUP_CONCAT(
                    st.seat_number
                    ORDER BY st.seat_number
                    SEPARATOR ', '
                ) AS seats
             FROM bookings b
             JOIN shows s
                ON b.show_id = s.show_id
             JOIN movies m
                ON s.movie_id = m.movie_id
             JOIN screens sc
                ON s.screen_id = sc.screen_id
             JOIN theatres t
                ON sc.theatre_id = t.theatre_id
             JOIN booking_seats bs
                ON b.booking_id = bs.booking_id
             JOIN seats st
                ON bs.seat_id = st.seat_id
             WHERE b.ticket_token_hash = ?
             GROUP BY b.booking_id`,
            [tokenHash]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Ticket not found."
            });
        }

        res.json({
            success: true,
            booking: rows[0]
        });

    } catch (error) {
        console.error("Secure ticket error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load ticket."
        });
    }
});


// ==========================================
// GET: Booking details by ID (Admin only)
// ==========================================

router.get("/:bookingId", adminAuth, async (req, res) => {
    try {
        const bookingId = Number(req.params.bookingId);

        if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID."
            });
        }

        const [rows] = await db.query(
            `SELECT
                b.booking_id,
                b.total_amount,
                b.status,
                b.customer_name,
                b.customer_email,
                b.customer_phone,
                m.movie_name,
                t.theatre_name,
                sc.screen_name,
                s.show_date,
                s.show_time,
                GROUP_CONCAT(
                    st.seat_number
                    ORDER BY st.seat_number
                    SEPARATOR ', '
                ) AS seats
             FROM bookings b
             JOIN customers c
                ON b.customer_id = c.customer_id
             JOIN shows s
                ON b.show_id = s.show_id
             JOIN movies m
                ON s.movie_id = m.movie_id
             JOIN screens sc
                ON s.screen_id = sc.screen_id
             JOIN theatres t
                ON sc.theatre_id = t.theatre_id
             JOIN booking_seats bs
                ON b.booking_id = bs.booking_id
             JOIN seats st
                ON bs.seat_id = st.seat_id
             WHERE b.booking_id = ?
             GROUP BY b.booking_id`,
            [bookingId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Booking not found."
            });
        }

        res.json({
            success: true,
            booking: rows[0]
        });

    } catch (error) {
        console.error("Booking details error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load booking details."
        });
    }
});


// ==========================================
// POST: Create a new booking
// ==========================================

router.post("/", async (req, res) => {

    const {
        name,
        email,
        phone,
        show_id,
        seat_ids
    } = req.body || {};

    // Clean customer details
    const cleanName =
        typeof name === "string" ? name.trim() : "";

    const cleanEmail =
        typeof email === "string"
            ? email.trim().toLowerCase()
            : "";

    const cleanPhone =
        typeof phone === "string" ? phone.trim() : "";

    // Validate customer details
    const validName =
        cleanName.length >= 2 &&
        cleanName.length <= 100;

    const validEmail =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) &&
        cleanEmail.length <= 150;

    const validPhone =
        /^\+?[0-9]{10,15}$/.test(cleanPhone);

    const validShowId =
        Number.isSafeInteger(Number(show_id)) &&
        Number(show_id) > 0;

    const validSeats =
        Array.isArray(seat_ids) &&
        seat_ids.length > 0 &&
        seat_ids.length <= 10 &&
        seat_ids.every(
            id =>
                Number.isSafeInteger(Number(id)) &&
                Number(id) > 0
        ) &&
        new Set(seat_ids.map(Number)).size === seat_ids.length;

    if (
        !validName ||
        !validEmail ||
        !validPhone ||
        !validShowId ||
        !validSeats
    ) {
        return res.status(400).json({
            success: false,
            message: "Please enter valid customer details and select valid seats."
        });
    }

    const showId = Number(show_id);
    const ids = seat_ids.map(Number);

    // Generate secure ticket token
    const ticketToken = crypto.randomBytes(32).toString("hex");

    const ticketTokenHash = crypto
        .createHash("sha256")
        .update(ticketToken)
        .digest("hex");

    let connection;

    try {
        connection = await db.getConnection();

        await connection.beginTransaction();

        // Check show and lock its row
        const [shows] = await connection.query(
            `SELECT show_id, screen_id, ticket_price
             FROM shows
             WHERE show_id = ?
             FOR UPDATE`,
            [showId]
        );

        if (shows.length === 0) {
            throw new Error("Show not found.");
        }

        const show = shows[0];

        // Verify selected seats belong to the show screen
        const [seats] = await connection.query(
            `SELECT seat_id
             FROM seats
             WHERE screen_id = ?
             AND seat_id IN (${ids.map(() => "?").join(",")})
             ORDER BY seat_id
             FOR UPDATE`,
            [show.screen_id, ...ids]
        );

        if (seats.length !== ids.length) {
            throw new Error(
                "One or more selected seats do not belong to this show."
            );
        }

        // Check whether seats are already booked
        const [alreadyBooked] = await connection.query(
            `SELECT bs.seat_id
             FROM booking_seats bs
             JOIN bookings b
                ON b.booking_id = bs.booking_id
             WHERE bs.show_id = ?
             AND bs.seat_id IN (${ids.map(() => "?").join(",")})
             AND b.status IN ('PENDING', 'CONFIRMED')`,
            [showId, ...ids]
        );

        if (alreadyBooked.length > 0) {
            throw new Error(
                "One or more selected seats are already booked."
            );
        }

        // Find existing customer
        const [customers] = await connection.query(
            `SELECT customer_id
             FROM customers
             WHERE email = ?`,
            [cleanEmail]
        );

        let customerId;

        if (customers.length > 0) {

            customerId = customers[0].customer_id;

            await connection.query(
                `UPDATE customers
                 SET name = ?, phone = ?
                 WHERE customer_id = ?`,
                [cleanName, cleanPhone, customerId]
            );

        } else {

            const [customerResult] = await connection.query(
                `INSERT INTO customers
                 (name, email, phone)
                 VALUES (?, ?, ?)`,
                [cleanName, cleanEmail, cleanPhone]
            );

            customerId = customerResult.insertId;
        }

        // Calculate total amount
        const totalAmount =
            Number(show.ticket_price) * ids.length;

        if (
            !Number.isFinite(totalAmount) ||
            totalAmount <= 0
        ) {
            throw new Error("Invalid ticket price.");
        }

        // Create booking with customer snapshot and token hash
        const [bookingResult] = await connection.query(
            `INSERT INTO bookings
             (
                customer_id,
                show_id,
                total_amount,
                status,
                customer_name,
                customer_email,
                customer_phone,
                ticket_token_hash
             )
             VALUES (?, ?, ?, 'CONFIRMED', ?, ?, ?, ?)`,
            [
                customerId,
                showId,
                totalAmount,
                cleanName,
                cleanEmail,
                cleanPhone,
                ticketTokenHash
            ]
        );

        const bookingId = bookingResult.insertId;

        // Save selected seats
        for (const seatId of ids) {
            await connection.query(
                `INSERT INTO booking_seats
                 (booking_id, show_id, seat_id)
                 VALUES (?, ?, ?)`,
                [bookingId, showId, seatId]
            );
        }

        // Commit transaction
        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Booking created successfully.",
            ticket_token: ticketToken,
            total_amount: totalAmount
        });

    } catch (error) {

        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error("Rollback error:", rollbackError);
            }
        }

        console.error("Booking error:", error);

        const clientErrors = [
            "Show not found.",
            "One or more selected seats do not belong to this show.",
            "One or more selected seats are already booked.",
            "Invalid ticket price."
        ];

        const isClientError =
            clientErrors.includes(error.message);

        res.status(isClientError ? 400 : 500).json({
            success: false,
            message: isClientError
                ? error.message
                : "Booking failed. Please try again."
        });

    } finally {

        if (connection) {
            connection.release();
        }
    }
});


// ==========================================
// PATCH: Cancel a booking (Admin)
// ==========================================

router.patch("/:bookingId/cancel", adminAuth, async (req, res) => {

    const bookingId = req.params.bookingId;

    if (!/^[1-9]\d*$/.test(bookingId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid booking ID."
        });
    }

    try {
        const [result] = await db.query(
            `UPDATE bookings
             SET status = 'CANCELLED'
             WHERE booking_id = ?
             AND status = 'CONFIRMED'`,
            [bookingId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Booking not found or already cancelled."
            });
        }

        res.json({
            success: true,
            message: "Booking cancelled successfully."
        });

    } catch (error) {
        console.error("Cancellation error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to cancel booking."
        });
    }
});


module.exports = router;
