
const params = new URLSearchParams(window.location.search);

const showId = Number(params.get("showId"));
const seatIds = (params.get("seatIds") || "")
    .split(",")
    .map(Number);

const form = document.getElementById("customerForm");
const summary = document.getElementById("bookingSummary");
const formMessage = document.getElementById("formMessage");
const confirmBtn = document.getElementById("confirmBtn");

const validDetails =
    Number.isInteger(showId) &&
    showId > 0 &&
    seatIds.length > 0 &&
    seatIds.every(id => Number.isInteger(id) && id > 0) &&
    new Set(seatIds).size === seatIds.length;

if (!validDetails) {
    form.hidden = true;
    formMessage.textContent =
        "Invalid booking details. Please select your seats again.";
} else {
    summary.textContent =
        `Show ID: ${showId} | Selected seats: ${seatIds.length}`;
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!validDetails) return;

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();

    if (!name || !email || !/^[0-9]{10}$/.test(phone)) {
        formMessage.textContent =
            "Please enter valid customer details.";
        return;
    }

    confirmBtn.disabled = true;
    confirmBtn.textContent = "Processing...";
    formMessage.textContent = "";

    try {
        const response = await fetch("/api/bookings", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                email,
                phone,
                show_id: showId,
                seat_ids: seatIds
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Booking failed.");
        }

        if (!data.ticket_token) {
            throw new Error("Booking succeeded, but the ticket token was not returned.");
        }

        window.location.href =
            `confirmation.html?token=${encodeURIComponent(data.ticket_token)}`;

    } catch (error) {
        formMessage.textContent = error.message;
        confirmBtn.disabled = false;
        confirmBtn.textContent = "Confirm Booking";
    }
});
