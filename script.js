const API_KEY = "61ae36bb";

// DOM Elements
const searchBtn = document.getElementById("searchBtn");
const searchInput = document.getElementById("searchInput");
const moviesDiv = document.getElementById("movies");
const typeFilter = document.getElementById("typeFilter");
const sortFilter = document.getElementById("sortFilter");
const loadMoreBtn = document.getElementById("loadMoreBtn");
const loader = document.getElementById("loader");

// Navigation Tabs
const navHomeBtn = document.getElementById("navHomeBtn");
const navFavBtn = document.getElementById("navFavBtn");
const favBadge = document.getElementById("favBadge");
const viewTitle = document.getElementById("viewTitle");
const controlSection = document.getElementById("controlSection");

// Modal Elements
const movieModal = document.getElementById("movieModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalBody = document.getElementById("modalBody");

// Toast Container
const toastContainer = document.getElementById("toastContainer");

// Application State
let currentQuery = "";
let currentPage = 1;
let totalResults = 0;
let fetchedMovies = []; // Stores search results for the current query
let displayedMovies = []; // Stores currently displayed sorted/filtered list
let currentTab = "home"; // "home" or "favorites"

// Initialize App
function init() {
    updateFavBadge();
    
    // Perform a default load so the home screen isn't empty
    currentQuery = "Marvel";
    fetchMovies(1, false);
    
    // Add Event Listeners
    setupEventListeners();
}

// Event Listeners
function setupEventListeners() {
    // Search Trigger
    searchBtn.addEventListener("click", performSearch);
    
    searchInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            performSearch();
        }
    });

    // Pagination
    loadMoreBtn.addEventListener("click", () => {
        if (currentTab === "home") {
            currentPage++;
            fetchMovies(currentPage, true);
        }
    });

    // Filters and Sorts
    typeFilter.addEventListener("change", () => {
        // Perform a fresh search when changing type to get accurate OMDB API paginated results
        performSearch();
    });

    sortFilter.addEventListener("change", () => {
        applySortingAndDisplay();
    });

    // Navigation Tabs
    navHomeBtn.addEventListener("click", () => switchTab("home"));
    navFavBtn.addEventListener("click", () => switchTab("favorites"));

    // Modal Close
    closeModalBtn.addEventListener("click", hideModal);
    
    movieModal.addEventListener("click", (e) => {
        if (e.target === movieModal) {
            hideModal();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !movieModal.classList.contains("hidden")) {
            hideModal();
        }
    });
}

// Switch Tabs
function switchTab(tab) {
    if (currentTab === tab) return;
    
    currentTab = tab;
    
    if (tab === "home") {
        navHomeBtn.classList.add("active");
        navFavBtn.classList.remove("active");
        controlSection.classList.remove("hidden");
        
        viewTitle.textContent = currentQuery ? `Search Results: "${currentQuery}"` : "Trending Discoveries";
        
        if (fetchedMovies.length > 0) {
            applySortingAndDisplay();
        } else {
            moviesDiv.innerHTML = `<div class="empty-state"><i class="fa-solid fa-clapperboard"></i><p>Search for your favorite movies above!</p></div>`;
            loadMoreBtn.classList.add("hidden");
        }
    } else {
        navFavBtn.classList.add("active");
        navHomeBtn.classList.remove("active");
        controlSection.classList.add("hidden");
        loadMoreBtn.classList.add("hidden");
        
        viewTitle.textContent = "My Saved Favorites";
        renderFavorites();
    }
}

// Perform New Search
function performSearch() {
    const query = searchInput.value.trim();
    
    if (query === "") {
        showToast("Please enter a movie name", "error");
        return;
    }
    
    currentQuery = query;
    currentPage = 1;
    fetchedMovies = [];
    
    // Switch to Home if we searched from another tab
    if (currentTab !== "home") {
        switchTab("home");
    } else {
        viewTitle.textContent = `Search Results: "${currentQuery}"`;
        fetchMovies(1, false);
    }
}

// Fetch Movies from API
function fetchMovies(page, append = false) {
    showLoader(true);
    
    const typeValue = typeFilter.value;
    const typeQuery = typeValue ? `&type=${typeValue}` : "";
    
    fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&s=${currentQuery}${typeQuery}&page=${page}`)
        .then(response => response.json())
        .then(data => {
            showLoader(false);
            
            if (data.Response === "True") {
                totalResults = parseInt(data.TotalResults) || 0;
                
                if (append) {
                    fetchedMovies = [...fetchedMovies, ...data.Search];
                } else {
                    fetchedMovies = data.Search;
                }
                
                applySortingAndDisplay(append);
            } else {
                if (!append) {
                    moviesDiv.innerHTML = `
                        <div class="empty-state">
                            <i class="fa-solid fa-magnifying-glass-minus"></i>
                            <p>No results found for "${currentQuery}" with chosen type</p>
                        </div>`;
                    loadMoreBtn.classList.add("hidden");
                } else {
                    showToast("No more results to load", "info");
                    loadMoreBtn.classList.add("hidden");
                }
            }
        })
        .catch(error => {
            console.error("API Error:", error);
            showLoader(false);
            showToast("Something went wrong with the movie search", "error");
            
            if (!append) {
                moviesDiv.innerHTML = `
                    <div class="empty-state">
                        <i class="fa-solid fa-triangle-exclamation"></i>
                        <p>Unable to retrieve data. Check your connection.</p>
                    </div>`;
            }
        });
}

// Apply Client-Side Sorting
function applySortingAndDisplay(append = false) {
    const sortVal = sortFilter.value;
    let sortedList = [...fetchedMovies];

    if (sortVal === "year-desc") {
        sortedList.sort((a, b) => getYearNum(b.Year) - getYearNum(a.Year));
    } else if (sortVal === "year-asc") {
        sortedList.sort((a, b) => getYearNum(a.Year) - getYearNum(b.Year));
    } else if (sortVal === "title-asc") {
        sortedList.sort((a, b) => a.Title.localeCompare(b.Title));
    } else if (sortVal === "title-desc") {
        sortedList.sort((a, b) => b.Title.localeCompare(a.Title));
    }
    
    displayedMovies = sortedList;
    renderMovies(displayedMovies, append);
    
    // Handle Show/Hide Load More Button
    if (fetchedMovies.length < totalResults) {
        loadMoreBtn.classList.remove("hidden");
    } else {
        loadMoreBtn.classList.add("hidden");
    }
}

// Utility to parse OMDB Release Year (handles formats like "2019-2022" or "2015-")
function getYearNum(yearStr) {
    if (!yearStr) return 0;
    const match = yearStr.match(/\d{4}/);
    return match ? parseInt(match[0]) : 0;
}

// Render Movies Grid
function renderMovies(movies, append = false) {
    if (!append) {
        moviesDiv.innerHTML = "";
    }
    
    const favorites = getFavorites();
    
    movies.forEach(movie => {
        // Prevent duplicate renders when appends happen
        if (append && document.querySelector(`[data-id="${movie.imdbID}"]`)) {
            return;
        }

        const isFav = favorites.some(fav => fav.imdbID === movie.imdbID);
        const card = document.createElement("div");
        card.classList.add("movie-card");
        card.setAttribute("data-id", movie.imdbID);
        
        // Handle missing poster
        const posterUrl = movie.Poster !== "N/A" ? movie.Poster : "";
        const imageMarkup = posterUrl 
            ? `<img src="${posterUrl}" alt="${movie.Title}" loading="lazy">` 
            : `<div class="card-img-placeholder">
                 <i class="fa-solid fa-video"></i>
                 <span>No Poster Available</span>
               </div>`;

        card.innerHTML = `
            <div class="card-img-wrapper">
                <span class="rating-badge rating-badge-lazy hidden" id="rating-${movie.imdbID}">
                    <i class="fa-solid fa-spinner fa-spin"></i>
                </span>
                ${imageMarkup}
            </div>
            
            <div class="movie-info">
                <h3 class="movie-title" title="${movie.Title}">${movie.Title}</h3>
                <div class="movie-meta">
                    <span class="movie-year">${movie.Year}</span>
                    <span class="movie-type-badge">${movie.Type}</span>
                </div>
                <div class="movie-actions">
                    <button class="btn-icon-only favorite-btn ${isFav ? 'active' : ''}" title="${isFav ? 'Remove from Favorites' : 'Add to Favorites'}">
                        <i class="fa-${isFav ? 'solid' : 'regular'} fa-heart"></i>
                    </button>
                    <button class="btn btn-card-details details-btn">
                        <i class="fa-solid fa-circle-info"></i> Details
                    </button>
                </div>
            </div>
        `;
        
        // Event Listeners for actions
        const favBtn = card.querySelector(".favorite-btn");
        favBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleFavorite(movie, favBtn);
        });
        
        const detailsBtn = card.querySelector(".details-btn");
        detailsBtn.addEventListener("click", () => {
            showMovieDetails(movie.imdbID);
        });
        
        moviesDiv.appendChild(card);
        
        // Dynamic fetch of IMDb ratings for a premium view
        const ratingBadge = document.getElementById(`rating-${movie.imdbID}`);
        lazyLoadRating(movie.imdbID, ratingBadge);
    });
}

// Lazy Load IMDb Rating
function lazyLoadRating(imdbID, element) {
    fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&i=${imdbID}`)
        .then(response => response.json())
        .then(movie => {
            if (movie && movie.imdbRating && movie.imdbRating !== "N/A") {
                element.innerHTML = `<i class="fa-solid fa-star"></i> ${movie.imdbRating}`;
                element.classList.remove("hidden");
            } else {
                element.classList.add("hidden");
            }
        })
        .catch(() => {
            element.classList.add("hidden");
        });
}

// Show Movie Details Modal
function showMovieDetails(imdbID) {
    showModal();
    modalBody.innerHTML = `
        <div style="display: flex; justify-content: center; align-items: center; min-height: 250px;">
            <div class="loader"></div>
        </div>
    `;
    
    fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&i=${imdbID}&plot=full`)
        .then(response => response.json())
        .then(movie => {
            if (movie.Response === "False") {
                modalBody.innerHTML = `<p>Error loading movie metadata.</p>`;
                return;
            }
            
            const favorites = getFavorites();
            const isFav = favorites.some(fav => fav.imdbID === movie.imdbID);
            const posterUrl = movie.Poster !== "N/A" ? movie.Poster : "";
            
            const imageHtml = posterUrl 
                ? `<img src="${posterUrl}" class="modal-poster" alt="${movie.Title}">`
                : `<div class="card-img-placeholder modal-poster" style="height: 360px;">
                     <i class="fa-solid fa-video" style="font-size: 3rem; margin-bottom: 10px;"></i>
                     <span>No Poster Available</span>
                   </div>`;
                   
            const genresHtml = movie.Genre.split(",")
                .map(g => `<span class="genre-tag">${g.trim()}</span>`)
                .join("");

            modalBody.innerHTML = `
                <div class="movie-details-layout">
                    <div>
                        ${imageHtml}
                    </div>
                    <div class="modal-info">
                        <h2 class="modal-title">${movie.Title}</h2>
                        
                        <div class="modal-quick-meta">
                            <span class="modal-rating"><i class="fa-solid fa-star"></i> ${movie.imdbRating || 'N/A'}</span>
                            <span><i class="fa-solid fa-calendar"></i> ${movie.Year}</span>
                            <span><i class="fa-solid fa-clock"></i> ${movie.Runtime}</span>
                            <span><i class="fa-solid fa-film"></i> Rated ${movie.Rated}</span>
                        </div>
                        
                        <div class="modal-genres">
                            ${genresHtml}
                        </div>
                        
                        <div class="modal-divider"></div>
                        
                        <p class="modal-plot">${movie.Plot}</p>
                        
                        <div class="modal-divider"></div>
                        
                        <div class="modal-crew">
                            <span class="crew-label">Director:</span>
                            <span class="crew-value">${movie.Director}</span>
                            
                            <span class="crew-label">Actors:</span>
                            <span class="crew-value">${movie.Actors}</span>
                            
                            <span class="crew-label">Writer:</span>
                            <span class="crew-value">${movie.Writer}</span>
                            
                            <span class="crew-label">Awards:</span>
                            <span class="crew-value">${movie.Awards}</span>
                        </div>
                        
                        <div class="modal-footer">
                            <button id="modalFavToggleBtn" class="btn btn-secondary" style="width: 100%; max-width: 250px;">
                                <i class="fa-${isFav ? 'solid' : 'regular'} fa-heart" style="color: ${isFav ? '#ff2a5f' : 'inherit'};"></i>
                                ${isFav ? 'Saved in Favorites' : 'Add to Favorites'}
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            // Wire up internal Modal Favorite Toggle button
            const modalFavToggleBtn = document.getElementById("modalFavToggleBtn");
            modalFavToggleBtn.addEventListener("click", () => {
                // Find matching card button on grid to sync states
                const gridCardBtn = document.querySelector(`[data-id="${movie.imdbID}"] .favorite-btn`);
                const state = toggleFavorite(movie, gridCardBtn);
                
                if (state) {
                    modalFavToggleBtn.innerHTML = `<i class="fa-solid fa-heart" style="color: #ff2a5f;"></i> Saved in Favorites`;
                } else {
                    modalFavToggleBtn.innerHTML = `<i class="fa-regular fa-heart"></i> Add to Favorites`;
                    
                    // If we're on the favorites page and remove it, re-render immediately
                    if (currentTab === "favorites") {
                        hideModal();
                        renderFavorites();
                    }
                }
            });
        })
        .catch(error => {
            console.error("Modal fetch error:", error);
            modalBody.innerHTML = `<p style="color: red;">Could not fetch movie details. Please try again.</p>`;
        });
}

// Show/Hide Loader
function showLoader(isVisible) {
    if (isVisible) {
        loader.classList.remove("hidden");
    } else {
        loader.classList.add("hidden");
    }
}

// Show/Hide Modal
function showModal() {
    movieModal.classList.remove("hidden");
    document.body.style.overflow = "hidden"; // Disable background scrolling
}

function hideModal() {
    movieModal.classList.add("hidden");
    document.body.style.overflow = "auto"; // Re-enable background scrolling
}

// --- Favorites Management ---

// Get Favorites List from LocalStorage
function getFavorites() {
    return JSON.parse(localStorage.getItem("favorites")) || [];
}

// Toggle Favorite Status
function toggleFavorite(movie, gridButton) {
    let favorites = getFavorites();
    const idx = favorites.findIndex(fav => fav.imdbID === movie.imdbID);
    let added = false;
    
    if (idx === -1) {
        favorites.push({
            Title: movie.Title,
            Year: movie.Year,
            Poster: movie.Poster,
            imdbID: movie.imdbID,
            Type: movie.Type
        });
        added = true;
        showToast(`"${movie.Title}" added to favorites`, "success");
    } else {
        favorites.splice(idx, 1);
        showToast(`Removed "${movie.Title}" from favorites`, "info");
    }
    
    localStorage.setItem("favorites", JSON.stringify(favorites));
    updateFavBadge();
    
    // Sync Card Visual Elements
    if (gridButton) {
        const heartIcon = gridButton.querySelector("i");
        if (added) {
            gridButton.classList.add("active");
            gridButton.setAttribute("title", "Remove from Favorites");
            heartIcon.className = "fa-solid fa-heart";
        } else {
            gridButton.classList.remove("active");
            gridButton.setAttribute("title", "Add to Favorites");
            heartIcon.className = "fa-regular fa-heart";
            
            // If currently viewing favorites list, remove from grid instantly
            if (currentTab === "favorites") {
                const card = document.querySelector(`[data-id="${movie.imdbID}"]`);
                if (card) {
                    card.style.opacity = 0;
                    card.style.transform = "scale(0.8)";
                    setTimeout(() => {
                        card.remove();
                        // Show empty state if count goes to 0
                        if (getFavorites().length === 0) {
                            renderFavorites();
                        }
                    }, 300);
                }
            }
        }
    }
    
    return added;
}

// Update Header Favorites Counter Badge
function updateFavBadge() {
    const favorites = getFavorites();
    favBadge.textContent = favorites.length;
    
    if (favorites.length > 0) {
        favBadge.classList.remove("hidden");
    } else {
        favBadge.classList.add("hidden");
    }
}

// Render Favorites Tab
function renderFavorites() {
    const favorites = getFavorites();
    moviesDiv.innerHTML = "";
    
    if (favorites.length === 0) {
        moviesDiv.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; width: 100%; text-align: center; padding: 60px 0;">
                <i class="fa-regular fa-heart" style="font-size: 3rem; color: var(--text-muted); margin-bottom: 20px; display: block;"></i>
                <h3 style="margin-bottom: 10px; font-weight: 600;">No favorites saved yet</h3>
                <p style="color: var(--text-secondary); max-width: 400px; margin: 0 auto;">Search for your favorite movies and click the heart icon to save them here.</p>
            </div>
        `;
        return;
    }
    
    renderMovies(favorites, false);
}

// --- Toast System ---
function showToast(message, type = "info") {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    
    let iconClass = "fa-circle-info";
    if (type === "success") iconClass = "fa-circle-check";
    if (type === "error") iconClass = "fa-circle-exclamation";
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass} toast-icon"></i>
        <span class="toast-message">${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto-dismiss setup
    setTimeout(() => {
        toast.classList.add("toast-fade-out");
        toast.addEventListener("transitionend", () => {
            toast.remove();
        });
    }, 3000);
}

// Run application setup on window load
window.addEventListener("DOMContentLoaded", init);