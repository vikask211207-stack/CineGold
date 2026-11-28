
const movieDetails = document.getElementById("movieDetails");
const showContainer = document.getElementById("showContainer");

const params = new URLSearchParams(window.location.search);
const movieId = params.get("id");

async function loadMovieDetails() {
    if (!movieId || !/^[1-9]\d*$/.test(movieId)) {
        movieDetails.textContent = "Invalid movie ID.";
        showContainer.textContent = "";
        return;
    }

    try {
        const [movieResponse, showResponse] = await Promise.all([
            fetch(`/api/movies/${movieId}`),
            fetch(`/api/shows/movie/${movieId}`)
        ]);

        const movieData = await movieResponse.json();
        const showData = await showResponse.json();

        if (!movieResponse.ok || !movieData.success) {
            throw new Error("Movie not found");
        }

        displayMovie(movieData.movie);

        if (!showResponse.ok || !showData.success) {
            throw new Error("Unable to load shows");
        }

        displayShows(showData.shows);

    } catch (error) {
        console.error(error);
        movieDetails.textContent = "Unable to load movie details.";
        showContainer.textContent = "Unable to load show timings.";
    }
}

function displayMovie(movie) {
    movieDetails.innerHTML = "";

    const wrapper = document.createElement("div");
    wrapper.className = "movie-detail-card";

    const poster = document.createElement("img");
    poster.className = "detail-poster";
    poster.src = movie.poster_url || "";
    poster.alt = movie.movie_name;

    poster.onerror = () => {
        poster.onerror = null;
        poster.src = "images/no-poster.png";
    };

    const info = document.createElement("div");
    info.className = "detail-info";

    const title = document.createElement("h1");
    title.textContent = movie.movie_name;

    const genre = document.createElement("p");
    genre.textContent = `Genre: ${movie.genre || "N/A"}`;

    const language = document.createElement("p");
    language.textContent = `Language: ${movie.language || "N/A"}`;

    const duration = document.createElement("p");
    duration.textContent = `Duration: ${movie.duration} minutes`;

    const release = document.createElement("p");
    release.textContent =
        `Release Date: ${movie.release_date ? new Date(movie.release_date).toLocaleDateString("en-IN") : "N/A"}`;

    info.append(title, genre, language, duration, release);
    wrapper.append(poster, info);
    movieDetails.appendChild(wrapper);
}


function displayShows(shows) {
    showContainer.innerHTML = "";

    if (shows.length === 0) {
        showContainer.textContent = "No shows currently available.";
        return;
    }

    shows.forEach(show => {
        const card = document.createElement("div");
        card.className = "show-card";

        const theatre = document.createElement("h3");
        theatre.textContent = show.theatre_name;

        const location = document.createElement("p");
        location.textContent = show.location;

        const screen = document.createElement("p");
        screen.textContent = show.screen_name;

        const date = document.createElement("p");
        const dateValue = new Date(show.show_date).toLocaleDateString("en-IN");
        date.textContent = `Date: ${dateValue}`;

        const time = document.createElement("p");
        time.textContent = `Time: ${show.show_time}`;

        const price = document.createElement("p");
        price.className = "show-price";
        price.textContent = `Ticket Price: ₹${Number(show.ticket_price).toFixed(2)}`;

        // Select Seats button
        const button = document.createElement("button");
        button.textContent = "Select Seats";
        button.className = "select-seats-btn";

        button.addEventListener("click", () => {
            window.location.href =
                `seats.html?showId=${show.show_id}`;
        });

        card.append(
            theatre,
            location,
            screen,
            date,
            time,
            price,
            button
        );

        showContainer.appendChild(card);
    });
}


loadMovieDetails();
