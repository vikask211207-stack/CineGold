
const express = require("express");
const router = express.Router();
const db = require("../database");

// Get all shows for a particular movie
router.get("/movie/:movieId", async (req, res) => {
    try {
        const movieId = Number(req.params.movieId);

        if (!Number.isInteger(movieId) || movieId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID"
            });
        }

        const [shows] = await db.query(
            `SELECT
                s.show_id,
                s.show_date,
                s.show_time,
                s.ticket_price,
                sc.screen_id,
                sc.screen_name,
                t.theatre_id,
                t.theatre_name,
                t.location
             FROM shows s
             JOIN screens sc ON s.screen_id = sc.screen_id
             JOIN theatres t ON sc.theatre_id = t.theatre_id
             WHERE s.movie_id = ?
             ORDER BY s.show_date, s.show_time`,
            [movieId]
        );

        res.json({
            success: true,
            count: shows.length,
            shows: shows
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch shows"
        });
    }
});

module.exports = router;
