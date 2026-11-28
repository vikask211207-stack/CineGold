
const express = require("express");
const router = express.Router();
const db = require("../database");

// ==========================================
// GET: All seats for a particular show
// ==========================================

router.get("/:showId/seats", async (req, res) => {
    try {
        const showId = Number(req.params.showId);

        if (!Number.isSafeInteger(showId) || showId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid show ID."
            });
        }

        // Check whether show exists
        const [shows] = await db.query(
            `SELECT show_id
             FROM shows
             WHERE show_id = ?`,
            [showId]
        );

        if (shows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Show not found."
            });
        }

        // Fetch every physical seat exactly once
        const [rows] = await db.query(
            `SELECT
                s.seat_id,
                s.seat_number,
                CASE
                    WHEN EXISTS (
                        SELECT 1
                        FROM booking_seats bs
                        JOIN bookings b
                            ON b.booking_id = bs.booking_id
                        WHERE bs.seat_id = s.seat_id
                        AND bs.show_id = sh.show_id
                        AND b.status IN ('PENDING', 'CONFIRMED')
                    )
                    THEN 1
                    ELSE 0
                END AS is_booked
             FROM shows sh
             JOIN seats s
                ON s.screen_id = sh.screen_id
             WHERE sh.show_id = ?
             ORDER BY s.seat_number`,
            [showId]
        );

        res.json({
            success: true,
            seats: rows
        });

    } catch (error) {
        console.error("Seat fetch error:", error);

        res.status(500).json({
            success: false,
            message: "Could not fetch seats."
        });
    }
});

module.exports = router;
