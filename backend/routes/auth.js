
const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../database");

const router = express.Router();

// ADMIN LOGIN
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body || {};

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter username and password."
            });
        }

        const login = username.trim();

        const [admins] = await db.query(
            `SELECT admin_id, username, email, password_hash
             FROM admins
             WHERE username = ? OR email = ?
             LIMIT 1`,
            [login, login.toLowerCase()]
        );

        if (admins.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        const admin = admins[0];

        const passwordMatch = await bcrypt.compare(
            password,
            admin.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        // Regenerate session after successful login
        req.session.regenerate((error) => {
            if (error) {
                console.error("Session error:", error);

                return res.status(500).json({
                    success: false,
                    message: "Unable to create login session."
                });
            }

            req.session.admin = {
                id: admin.admin_id,
                username: admin.username
            };

            req.session.save((saveError) => {
                if (saveError) {
                    console.error("Session save error:", saveError);

                    return res.status(500).json({
                        success: false,
                        message: "Unable to save login session."
                    });
                }

                res.json({
                    success: true,
                    message: "Admin login successful.",
                    admin: {
                        username: admin.username
                    }
                });
            });
        });

    } catch (error) {
        console.error("Admin login error:", error);

        res.status(500).json({
            success: false,
            message: "Login failed. Please try again."
        });
    }
});


// CHECK LOGIN STATUS
router.get("/me", (req, res) => {
    if (!req.session || !req.session.admin) {
        return res.status(401).json({
            success: false,
            message: "Not logged in."
        });
    }

    res.json({
        success: true,
        admin: req.session.admin
    });
});


// ADMIN LOGOUT
router.post("/logout", (req, res) => {
    if (!req.session) {
        return res.json({
            success: true,
            message: "Logged out."
        });
    }

    req.session.destroy((error) => {
        if (error) {
            console.error("Logout error:", error);

            return res.status(500).json({
                success: false,
                message: "Logout failed."
            });
        }

        res.clearCookie("cinegold.sid");

        res.json({
            success: true,
            message: "Logged out successfully."
        });
    });
});

module.exports = router;
