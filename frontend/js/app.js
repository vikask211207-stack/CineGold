
const movieContainer = document.getElementById("movieContainer");
const movieCount = document.getElementById("movieCount");

async function loadMovies() {
    try {
        const response = await fetch("/api/movies");

        if (!response.ok) {
            throw new Error("Unable to load movies");
        }

        const data = await response.json();

        movieContainer.innerHTML = "";

        movieCount.textContent =
            `${data.count} Movies Available`;

        if (data.movies.length === 0) {
            movieContainer.textContent = "No movies available.";
            return;
        }

        data.movies.forEach(movie => {
            const card = document.createElement("div");
            card.className = "movie-card";
            card.style.cursor = "pointer";

card.addEventListener("click", () => {
    window.location.href = `movie.html?id=${movie.movie_id}`;
});

            const poster = document.createElement("img");
            poster.className = "movie-poster";
            poster.alt = movie.movie_name;

            poster.src = movie.poster_url || "";
            poster.onerror = () => {
                poster.onerror = null;
                poster.src = "images/no-poster.png";
            };

            const info = document.createElement("div");
            info.className = "movie-info";

            const title = document.createElement("h3");
            title.textContent = movie.movie_name;

            const meta = document.createElement("div");
            meta.className = "movie-meta";

            const language = document.createElement("span");
            language.textContent = movie.language || "N/A";

            const duration = document.createElement("span");
            duration.textContent = `${movie.duration} min`;

            meta.append(language, duration);

            const genre = document.createElement("span");
            genre.className = "movie-genre";
            genre.textContent = movie.genre || "General";

            info.append(title, meta, genre);
            card.append(poster, info);

            movieContainer.appendChild(card);
        });

    } catch (error) {
        console.error(error);

        movieCount.textContent = "";

        movieContainer.textContent =
            "Unable to load movies. Please check the server.";
        movieContainer.className = "error-message";
    }
}

loadMovies();
