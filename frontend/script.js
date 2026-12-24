
const API = "http://localhost:5000";

// Unga existing Firebase Web API key-a inga paste pannunga
const FIREBASE_API_KEY = "AIzaSyAnFtPyUui9rd4KVntNCnHTxv7Dopez4kk";

const locations = {
    mall: ["Brookefields", "Prozone Mall", "Fun Mall"],
    hospital: ["KMCH", "GKNM Hospital", "PSG Hospitals"],
    college: ["PSG Tech", "CIT", "Kumaraguru College"],
    theatre: ["KG Cinemas", "Broadway Cinemas", "PVR Brookefields"]
};

// COMMON FUNCTIONS

function isLoggedIn() {
    return !!sessionStorage.getItem("smartparkToken");
}

function logout() {
    sessionStorage.removeItem("smartparkToken");
    sessionStorage.removeItem("smartparkEmail");
    sessionStorage.removeItem("smartparkCategory");
    sessionStorage.removeItem("smartparkLocation");
    window.location.href = "login.html";
}

function showMessage(message, type = "error") {
    const box = document.getElementById("message");

    if (!box) return;

    box.textContent = message;
    box.style.color =
        type === "success" ? "#c6ff00" : "#ff6b6b";
}

function protectPage() {
    const page = window.location.pathname.split("/").pop();

    if (
        ["dashboard.html", "booking.html"].includes(page) &&
        !isLoggedIn()
    ) {
        window.location.href = "login.html";
    }
}

function getCategory(place) {
    for (const category in locations) {
        if (locations[category].includes(place)) {
            return category;
        }
    }

    return "";
}

// REGISTER

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("regName").value.trim();
        const email = document.getElementById("regEmail").value.trim();
        const phone = document.getElementById("regPhone").value.trim();
        const password = document.getElementById("regPassword").value;

        try {
            const response = await fetch(API + "/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    phone,
                    password
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                showMessage(data.message || "Registration failed.");
                return;
            }

            alert("Registration successful! Please login.");
            window.location.href = "login.html";

        } catch (error) {
            showMessage("Backend connection failed. Check your server.");
        }
    });
}

// LOGIN

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        try {
            const response = await fetch(
                `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email,
                        password,
                        returnSecureToken: true
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                showMessage(data.error?.message || "Login failed.");
                return;
            }

            sessionStorage.setItem("smartparkToken", data.idToken);
            sessionStorage.setItem("smartparkEmail", data.email);

            const category =
                sessionStorage.getItem("smartparkCategory");

            const place =
                sessionStorage.getItem("smartparkLocation");

            let destination = "dashboard.html";

            if (category) {
                destination +=
                    "?category=" + encodeURIComponent(category);

                if (place) {
                    destination +=
                        "&location=" + encodeURIComponent(place);
                }
            }

            window.location.href = destination;

        } catch (error) {
            showMessage("Unable to connect to Firebase.");
        }
    });
}

// BOOKING PAGE LOCATION SETUP

const categorySelect =
    document.getElementById("parkingCategory");

const locationSelect =
    document.getElementById("parkingLocation");

function populateBookingLocations(category, selectedPlace = "") {
    if (!categorySelect || !locationSelect) return;

    categorySelect.value = category;

    locationSelect.innerHTML =
        '<option value="">Select Location</option>';

    (locations[category] || []).forEach(place => {
        const option = document.createElement("option");

        option.value = place;
        option.textContent = place;

        locationSelect.appendChild(option);
    });

    if (selectedPlace) {
        locationSelect.value = selectedPlace;
    }
}

if (categorySelect && locationSelect) {
    const params = new URLSearchParams(window.location.search);

    const category =
        params.get("category") ||
        sessionStorage.getItem("smartparkCategory") || "";

    const place =
        params.get("location") ||
        sessionStorage.getItem("smartparkLocation") || "";

    if (category) {
        populateBookingLocations(category, place);
    }

    categorySelect.addEventListener("change", function () {
        populateBookingLocations(this.value);
    });
}

// BOOKING SUBMISSION

const bookingForm = document.getElementById("bookingForm");

if (bookingForm) {
    bookingForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const booking = {
            name: document.getElementById("userName").value.trim(),
            vehicle: document.getElementById("vehicleNumber").value.trim(),
            category: document.getElementById("parkingCategory").value,
            location: document.getElementById("parkingLocation").value,
            slot: document.getElementById("parkingSlot").value,
            date: document.getElementById("bookingDate").value,
            entry: document.getElementById("entryTime").value,
            exit: document.getElementById("exitTime").value,
            email: sessionStorage.getItem("smartparkEmail")
        };

        if (
            !booking.name ||
            !booking.vehicle ||
            !booking.category ||
            !booking.location ||
            !booking.slot ||
            !booking.date ||
            !booking.entry ||
            !booking.exit
        ) {
            alert("Please fill all booking details.");
            return;
        }

        if (booking.entry >= booking.exit) {
            alert("Exit time must be later than entry time.");
            return;
        }

        try {
            const response = await fetch(API + "/booking", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization":
                        "Bearer " + sessionStorage.getItem("smartparkToken")
                },
                body: JSON.stringify(booking)
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                alert(data.message || "Booking failed.");
                return;
            }

            sessionStorage.setItem(
                "smartparkCategory",
                booking.category
            );

            sessionStorage.setItem(
                "smartparkLocation",
                booking.location
            );

            alert("Parking booked successfully!");

            window.location.href =
                "dashboard.html?category=" +
                encodeURIComponent(booking.category) +
                "&location=" +
                encodeURIComponent(booking.location);

        } catch (error) {
            alert("Backend connection failed. Check your server.");
        }
    });
}

// DASHBOARD

let allBookings = [];
let currentLevel = 1;
let currentLocation = "";

const dashboardLocation =
    document.getElementById("dashboardLocation");

// SHOW PARKING LEVEL

function showLevel(level) {
    currentLevel = level;

    document.querySelectorAll(".level-btn").forEach((button, index) => {
        button.classList.toggle("active", index === level - 1);
    });

    const container = document.getElementById("slotContainer");

    if (!container) return;

    container.innerHTML = "";

    const start = (level - 1) * 10 + 1;
    const end = level * 10;

    for (let i = start; i <= end; i++) {
        const slot = "P" + String(i).padStart(2, "0");

        const booked = allBookings.some(booking =>
            booking.location === currentLocation &&
            booking.slot === slot &&
            booking.status === "Booked"
        );

        const button = document.createElement("button");

        button.className = booked
            ? "slot booked"
            : "slot available";

        // CAR EMOJI FOR ALL PARKING SLOTS
        button.textContent = "🚗 " + slot;

        button.style.fontSize = "17px";
        button.style.fontWeight = "bold";

        if (booked) {
            button.disabled = true;
            button.title = "Booked";
        } else {
            button.title = "Available";
        }

        container.appendChild(button);
    }
}

// BOOKING HISTORY

function renderBookingHistory() {
    const table = document.getElementById("bookingTable");

    if (!table) return;

    table.innerHTML = "";

    const email = sessionStorage.getItem("smartparkEmail");

    const userBookings = allBookings.filter(booking => {
        const bookingEmail = booking.email || booking.userEmail;

        // Older bookings without saved email are also displayed.
        return !bookingEmail || bookingEmail === email;
    });

    if (userBookings.length === 0) {
        table.innerHTML =
            '<tr><td colspan="10">No bookings found.</td></tr>';
        return;
    }

    userBookings.forEach(booking => {
        const row = document.createElement("tr");

        const values = [
            booking.name,
            booking.vehicle,
            booking.category,
            booking.location,
            booking.slot,
            booking.date,
            booking.entry,
            booking.exit,
            booking.status
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value || "-";
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        if (booking.status === "Booked") {
            const cancelButton = document.createElement("button");

            cancelButton.textContent = "Cancel";
            cancelButton.onclick = function () {
                cancelBooking(booking.id);
            };

            actionCell.appendChild(cancelButton);
        } else {
            actionCell.textContent = "-";
        }

        row.appendChild(actionCell);
        table.appendChild(row);
    });
}

// LOAD DASHBOARD DATA

async function loadDashboard() {
    if (!document.getElementById("slotContainer")) return;

    const params = new URLSearchParams(window.location.search);

    const category =
        params.get("category") ||
        sessionStorage.getItem("smartparkCategory") || "";

    const place =
        params.get("location") ||
        sessionStorage.getItem("smartparkLocation") || "";

    if (place) {
        currentLocation = place;
    }

    if (dashboardLocation && currentLocation) {
        dashboardLocation.value = currentLocation;
    }

    const selectedText =
        document.getElementById("selectedLocationText");

    if (selectedText) {
        selectedText.textContent =
            currentLocation || "Select a parking location";
    }

    try {
        const response = await fetch(API + "/bookings");
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Unable to load bookings.");
        }

        allBookings = data.bookings || [];

        const locationBookings = allBookings.filter(booking =>
            booking.location === currentLocation &&
            booking.status === "Booked"
        );

        const total = 30;
        const booked = locationBookings.length;
        const available = Math.max(0, total - booked);

        const totalElement =
            document.getElementById("totalSlots");

        const availableElement =
            document.getElementById("availableSlots");

        const bookedElement =
            document.getElementById("bookedSlots");

        if (totalElement) totalElement.textContent = total;
        if (availableElement) availableElement.textContent = available;
        if (bookedElement) bookedElement.textContent = booked;

        showLevel(1);
        renderBookingHistory();

    } catch (error) {
        console.error("Dashboard error:", error);
    }
}

// DASHBOARD LOCATION CHANGE

if (dashboardLocation) {
    dashboardLocation.addEventListener("change", function () {
        currentLocation = this.value;

        const category = getCategory(currentLocation);

        sessionStorage.setItem("smartparkCategory", category);
        sessionStorage.setItem("smartparkLocation", currentLocation);

        const selectedText =
            document.getElementById("selectedLocationText");

        if (selectedText) {
            selectedText.textContent = currentLocation;
        }

        const url = new URL(window.location.href);

        url.searchParams.set("category", category);
        url.searchParams.set("location", currentLocation);

        window.history.replaceState({}, "", url);

        loadDashboard();
    });
}

// BOOK PARKING LINK

document.querySelectorAll('a[href="booking.html"]').forEach(link => {
    link.addEventListener("click", function (event) {
        if (!dashboardLocation) return;

        event.preventDefault();

        const place =
            dashboardLocation.value || currentLocation;

        const category = getCategory(place);

        if (!place || !category) {
            alert("Please select a parking location first.");
            return;
        }

        sessionStorage.setItem("smartparkCategory", category);
        sessionStorage.setItem("smartparkLocation", place);

        window.location.href =
            "booking.html?category=" +
            encodeURIComponent(category) +
            "&location=" +
            encodeURIComponent(place);
    });
});

// CANCEL BOOKING

async function cancelBooking(id) {
    if (!confirm("Are you sure you want to cancel this booking?")) {
        return;
    }

    try {
        const response = await fetch(
            API + "/booking/cancel/" + id,
            {
                method: "PUT"
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "Cancellation failed.");
            return;
        }

        alert("Booking cancelled successfully!");

        loadDashboard();

    } catch (error) {
        alert("Unable to cancel booking.");
    }
}

// PAGE INITIALIZATION

protectPage();

if (document.getElementById("slotContainer")) {
    loadDashboard();
}
