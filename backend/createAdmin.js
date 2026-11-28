
const readline = require("readline");
const bcrypt = require("bcryptjs");
const db = require("./database");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise(resolve => {
        rl.question(question, resolve);
    });
}

async function createAdmin() {
    try {
        const username = (await ask("Enter admin username: ")).trim();
        const email = (await ask("Enter admin email: ")).trim().toLowerCase();
        const password = await ask("Enter admin password: ");

        if (
            username.length < 3 ||
            username.length > 50 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            password.length < 12
        ) {
            throw new Error(
                "Invalid details. Username must be 3-50 characters, email valid, and password at least 12 characters."
            );
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await db.query(
            `INSERT INTO admins (username, email, password_hash)
             VALUES (?, ?, ?)`,
            [username, email, passwordHash]
        );

        console.log("\nAdmin account created successfully!");

    } catch (error) {
        console.error("\nError:", error.code === "ER_DUP_ENTRY"
            ? "Username or email already exists."
            : error.message
        );
    } finally {
        rl.close();
        await db.end();
    }
}

createAdmin();
