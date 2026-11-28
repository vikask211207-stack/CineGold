
const params = new URLSearchParams(window.location.search);
const showId = params.get("showId") || "1";

const seatContainer = document.getElementById("seatContainer");
const selectedSeatsText = document.getElementById("selectedSeats");
const seatCountText = document.getElementById("seatCount");
const continueBtn = document.getElementById("continueBtn");
const message = document.getElementById("message");

let selectedSeats = [];
let allSeats = [];

async function loadSeats() {
    try {
        const response = await fetch(
            `http://localhost:3000/api/seats/${showId}/seats`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load seats");
        }

        allSeats = data.seats;
        displaySeats();

    } catch (error) {
        console.error(error);
        seatContainer.textContent =
            "Unable to load seats. Please check that your server is running.";
    }
}

function displaySeats() {
    seatContainer.innerHTML = "";

    if (allSeats.length === 0) {
        seatContainer.textContent = "No seats found for this show.";
        return;
    }

    allSeats.forEach(seat => {
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = seat.seat_number;
        button.className = "seat";

        if (Number(seat.is_booked) === 1) {
            button.classList.add("booked");
            button.disabled = true;
        } else {
            button.classList.add("available");

            button.addEventListener("click", () => {
                toggleSeat(seat, button);
            });
        }

        seatContainer.appendChild(button);
    });
}

function toggleSeat(seat, button) {
    const alreadySelected = selectedSeats.some(
        item => item.seat_id === seat.seat_id
    );

    if (alreadySelected) {
        selectedSeats = selectedSeats.filter(
            item => item.seat_id !== seat.seat_id
        );

        button.classList.remove("selected");
        button.classList.add("available");

    } else {
        selectedSeats.push(seat);

        button.classList.remove("available");
        button.classList.add("selected");
    }

    updateSummary();
}

function updateSummary() {
    const seatNumbers = selectedSeats.map(
        seat => seat.seat_number
    );

    selectedSeatsText.textContent =
        seatNumbers.length ? seatNumbers.join(", ") : "None";

    seatCountText.textContent = selectedSeats.length;
    continueBtn.disabled = selectedSeats.length === 0;
    message.textContent = "";
}


continueBtn.addEventListener("click", () => {
    if (selectedSeats.length === 0) return;

    const seatIds = selectedSeats.map(seat => seat.seat_id);

    const url = new URL("customer.html", window.location.href);
    url.searchParams.set("showId", showId);
    url.searchParams.set("seatIds", seatIds.join(","));

    window.location.href = url.href;
});


loadSeats();
