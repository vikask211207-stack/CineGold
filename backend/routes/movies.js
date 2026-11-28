
const express = require("express");
const router = express.Router();

const db = require("../database");

// GET: Display all movies
router.get("/", async (req, res) => {
    try {
        const [movies] = await db.query(
            "SELECT * FROM movies ORDER BY movie_id DESC"
        );

        res.json({
            success: true,
            count: movies.length,
            movies: movies
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch movies"
        });
    }
});

// GET: Display movie by ID
router.get("/:id", async (req, res) => {
    try {
        const movieId = Number(req.params.id);

        if (!Number.isInteger(movieId) || movieId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid movie ID"
            });
        }

        const [movies] = await db.query(
            "SELECT * FROM movies WHERE movie_id = ?",
            [movieId]
        );

        if (movies.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        res.json({
            success: true,
            movie: movies[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch movie"
        });
    }
});

// POST: Add a new movie
router.post("/", async (req, res) => {
    try {
        const {
            movie_name,
            genre,
            language,
            duration,
            release_date,
            poster_url
        } = req.body;

        if (!movie_name || !duration || Number(duration) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Movie name and valid duration are required"
            });
        }

        const [result] = await db.query(
            `INSERT INTO movies
            (movie_name, genre, language, duration, release_date, poster_url)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                movie_name,
                genre || null,
                language || null,
                Number(duration),
                release_date || null,
                poster_url || null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Movie added successfully",
            movie_id: result.insertId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to add movie"
        });
    }
});

module.exports = router;
