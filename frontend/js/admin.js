
const bookingTableBody = document.getElementById("bookingTableBody");
let allBookings = [];

// ======================================
// CHECK ADMIN SESSION
// ======================================

async function checkAdminSession() {
    try {
        const response = await fetch("/api/auth/me", {
            credentials: "same-origin"
        });

        if (!response.ok) {
            window.location.replace("/login.html");
            return false;
        }

        return true;

    } catch (error) {
        console.error("Session check error:", error);
        window.location.replace("/login.html");
        return false;
    }
}

// ======================================
// LOAD ALL BOOKINGS
// ======================================

async function loadAdminBookings() {
    try {
        bookingTableBody.innerHTML = `
            <tr>
                <td colspan="10">Loading bookings...</td>
            </tr>
        `;

        const response = await fetch("/api/bookings", {
            credentials: "same-origin"
        });

        const result = await response.json();

        if (response.status === 401) {
            window.location.replace("/login.html");
            return;
        }

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to load bookings."
            );
        }

        const bookings = Array.isArray(result.bookings)
            ? result.bookings
            : [];

        allBookings = bookings;

        // UPDATE TOTAL BOOKINGS
        document.getElementById("totalBookings").textContent =
            bookings.length;

        // CALCULATE CONFIRMED REVENUE
        const revenue = bookings
            .filter(booking => booking.status === "CONFIRMED")
            .reduce((total, booking) => {
                return total + Number(booking.total_amount || 0);
            }, 0);

        document.getElementById("totalRevenue").textContent =
            "₹" + revenue.toFixed(2);

        // UPDATE CONFIRMED BOOKINGS
        document.getElementById("confirmedBookings").textContent =
            bookings.filter(
                booking => booking.status === "CONFIRMED"
            ).length;

        // CHECK EMPTY BOOKINGS
        if (bookings.length === 0) {
            bookingTableBody.innerHTML = `
                <tr>
                    <td colspan="10">No bookings found.</td>
                </tr>
            `;
            return;
        }

        // DISPLAY BOOKINGS
        bookingTableBody.innerHTML = bookings.map(booking => `
            <tr>
                <td>${Number(booking.booking_id)}</td>

                <td>${escapeHTML(booking.customer_name)}</td>

                <td>${escapeHTML(booking.movie_name)}</td>

                <td>${escapeHTML(booking.theatre_name)}</td>

                <td>${formatDate(booking.show_date)}</td>

                <td>${escapeHTML(String(booking.show_time || "-"))}</td>

                <td>${escapeHTML(booking.seats || "-")}</td>

                <td>
                    ₹${Number(booking.total_amount || 0).toFixed(2)}
                </td>

                <td>
                    <span class="booking-status">
                        ${escapeHTML(booking.status)}
                    </span>
                </td>

                <td>
                    <button
                        class="view-btn"
                        onclick="viewBookingDetails(${Number(booking.booking_id)})">
                        View
                    </button>

                    ${
                        booking.status === "CONFIRMED"
                        ? `
                            <button
                                class="cancel-btn"
                                onclick="cancelBooking(${Number(booking.booking_id)})">
                                Cancel
                            </button>
                        `
                        : "-"
                    }
                </td>
            </tr>
        `).join("");

    } catch (error) {
        console.error("Admin dashboard error:", error);

        bookingTableBody.innerHTML = `
            <tr>
                <td colspan="10">
                    Error: ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}

// ======================================
// CANCEL BOOKING
// ======================================

async function cancelBooking(bookingId) {

    const confirmCancel = confirm(
        "Are you sure you want to cancel booking #" +
        bookingId + "?"
    );

    if (!confirmCancel) return;

    try {
        const response = await fetch(
            `/api/bookings/${bookingId}/cancel`,
            {
                method: "PATCH",
                credentials: "same-origin"
            }
        );

        const result = await response.json();

        if (response.status === 401) {
            window.location.replace("/login.html");
            return;
        }

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Cancellation failed."
            );
        }

        alert("Booking cancelled successfully!");

        await loadAdminBookings();

    } catch (error) {
        console.error("Cancellation error:", error);
        alert(error.message || "Unable to cancel booking.");
    }
}

// ======================================
// PREVENT HTML INJECTION
// ======================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ======================================
// FORMAT DATE
// ======================================

function formatDate(value) {

    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "-";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "UTC"
    });
}

// ======================================
// VIEW BOOKING DETAILS
// ======================================

function viewBookingDetails(bookingId) {

    const booking = allBookings.find(
        b => Number(b.booking_id) === Number(bookingId)
    );

    if (!booking) {
        alert("Booking details not found.");
        return;
    }

    const details = document.getElementById(
        "bookingDetailsContent"
    );

    details.innerHTML = `
        <p>
            <strong>Booking ID:</strong>
            ${Number(booking.booking_id)}
        </p>

        <p>
            <strong>Customer:</strong>
            ${escapeHTML(booking.customer_name)}
        </p>

        <p>
            <strong>Email:</strong>
            ${escapeHTML(booking.email || "-")}
        </p>

        <p>
            <strong>Phone:</strong>
            ${escapeHTML(booking.phone || "-")}
        </p>

        <p>
            <strong>Movie:</strong>
            ${escapeHTML(booking.movie_name)}
        </p>

        <p>
            <strong>Theatre:</strong>
            ${escapeHTML(booking.theatre_name)}
        </p>

        <p>
            <strong>Screen:</strong>
            ${escapeHTML(booking.screen_name || "-")}
        </p>

        <p>
            <strong>Date:</strong>
            ${formatDate(booking.show_date)}
        </p>

        <p>
            <strong>Time:</strong>
            ${escapeHTML(String(booking.show_time || "-"))}
        </p>

        <p>
            <strong>Seats:</strong>
            ${escapeHTML(booking.seats || "-")}
        </p>

        <p>
            <strong>Total Amount:</strong>
            ₹${Number(booking.total_amount || 0).toFixed(2)}
        </p>

        <p>
            <strong>Status:</strong>
            <span class="booking-status">
                ${escapeHTML(booking.status)}
            </span>
        </p>
    `;

    document.getElementById("bookingModal").style.display = "flex";
}

// ======================================
// CLOSE BOOKING DETAILS POPUP
// ======================================

function closeBookingDetails() {
    document.getElementById("bookingModal").style.display = "none";
}

// ======================================
// ADMIN LOGOUT
// ======================================

document.getElementById("logoutBtn")?.addEventListener(
    "click",
    async () => {

        const logoutBtn = document.getElementById("logoutBtn");

        logoutBtn.disabled = true;
        logoutBtn.textContent = "Logging out...";

        try {
            const response = await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "same-origin"
            });

            if (!response.ok) {
                throw new Error("Logout failed.");
            }

            window.location.replace("/login.html");

        } catch (error) {
            console.error("Logout error:", error);

            alert(error.message);

            logoutBtn.disabled = false;
            logoutBtn.textContent = "Logout";
        }
    }
);

// ======================================
// START ADMIN DASHBOARD
// ======================================

async function initializeDashboard() {

    if (!bookingTableBody) {
        console.error("Booking table body not found.");
        return;
    }

    const authenticated = await checkAdminSession();

    if (!authenticated) return;

    await loadAdminBookings();
}

initializeDashboard();
