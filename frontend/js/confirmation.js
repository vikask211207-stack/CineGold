
const ticketDetails = document.getElementById("ticketDetails");

const params = new URLSearchParams(window.location.search);
const ticketToken = params.get("token");

async function loadTicket() {

    if (!ticketToken || !/^[a-f0-9]{64}$/i.test(ticketToken)) {
        ticketDetails.textContent = "Invalid ticket link.";
        return;
    }

    try {
        const response = await fetch(
            `/api/bookings/ticket/${encodeURIComponent(ticketToken)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Ticket not found.");
        }

        const booking = data.booking;

        const heading = document.createElement("h2");
        heading.textContent = "CineGold Movie Ticket";

        const details = [
            `Booking ID: ${booking.booking_id}`,
            `Customer: ${booking.customer_name}`,
            `Movie: ${booking.movie_name}`,
            `Theatre: ${booking.theatre_name}`,
            `Screen: ${booking.screen_name}`,
            `Date: ${new Date(booking.show_date).toLocaleDateString("en-IN", {
                timeZone: "UTC"
            })}`,
            `Time: ${booking.show_time}`,
            `Seats: ${booking.seats}`,
            `Total Amount: ₹${Number(booking.total_amount).toFixed(2)}`,
            `Status: ${booking.status}`
        ];

        ticketDetails.innerHTML = "";
        ticketDetails.appendChild(heading);

        details.forEach(item => {
            const p = document.createElement("p");
            p.textContent = item;
            ticketDetails.appendChild(p);
        });

    } catch (error) {
        console.error("Ticket loading error:", error);
        ticketDetails.textContent = error.message;
    }
}

loadTicket();
