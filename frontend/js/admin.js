let csrfToken = null;

let treks = [];

async function adminFetch(path, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const headers = {
        ...(options.headers || {}),
    };

    if (
        csrfToken &&
        !["GET", "HEAD", "OPTIONS"].includes(method)
    ) {
        headers["x-csrf-token"] = csrfToken;
    }
    return fetch(path, {
        ...options,
        credentials: "same-origin",
        headers,
    });
}

//--- Login gate ---
function setupLogin() {
    const loginGate = document.getElementById("loginGate");
    const adminApp = document.getElementById("adminApp");
    const loginForm = document.getElementById("loginForm");
    const loginError = document.getElementById("loginError");
    const logoutBtn = document.getElementById("logoutBtn");

    // Remove any old admin key
    sessionStorage.removeItem("himalayaAdminKey");

    loginGate.hidden = false;
    adminApp.hidden = true;

    function showApp() {
        loginGate.hidden = true;
        adminApp.hidden = false;
        initAdminApp();
    }

    // Check if administrator session exists
    async function checkSession() {
        try {
            const res = await adminFetch("/api/admin/session");

            if (res.ok) {
                const data = await res.json();
                csrfToken = data.csrfToken;

                if (!csrfToken) {
                    throw new error("CSRF token is was not received");
                }
                
                showApp();
            }
        } catch (error) {
            console.error("Session check failed:", error);
        }
    }
    checkSession();

    // Admin login:
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const key = document.getElementById("adminKeyInput").value.trim();
        if (!key) {
            loginError.textContent = "Please enter your admin key";
            return;
        }

        try {
            const res = await adminFetch("/api/admin/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ key }),
            });

            const data = await res.json();

            if (!res.ok) {
                loginError.textContent = data.error || "Unable to verify login";
                
                return;
            }
            csrfToken = data.csrfToken;
            if (!csrfToken) {
                loginError.textContent = "Security token was not received";
                return;
            }

            document.getElementById("adminKeyInput").value = "";
            loginError.textContent = "";

            showApp();
        } catch (error) {
            console.error("Admin login error:", error);
            loginError.textContent = "Unable to connect to the server.";
        }
    });

    // Admin logout
    logoutBtn.addEventListener("click", async () => {
        try {
            const res = await adminFetch("/api/admin/logout", {
                method: "POST",
            });
            if (!res.ok) {
                throw new Error("Logout failed");
            }
            location.reload();
        } catch (error) {
            console.error("Logout error:", error);
            alert("Unable to logout. Please try again.");
        }
    });
}

// ---Tabs---
function setupTabs() {
    const tabBtns = document.querySelectorAll(".adminTabBtn");
    const panels = {
        sale: document.getElementById("panelSale"),
        requests: document.getElementById("panelRequests"),
    };

    tabBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            tabBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            Object.entries(panels).forEach(([key, panel]) => {
                panel.hidden = key !== btn.dataset.tab;
            });
            if (btn.dataset.tab === "requests") loadBookings();
        });
    });
}

// --- POS: new sale form ---
function setupPOSForm() {
    const posForm = document.getElementById("posForm");
    const posTrek = document.getElementById("posTrek");
    const posTravellers = document.getElementById("posTravellers");
    const posTotalAmount = document.getElementById("posTotalAmount");
    const posNote = document.getElementById("posNote");
    const posStart = document.getElementById("posStart");
    const posEnd = document.getElementById("posEnd");
    const posAccommodation = document.getElementById("posAccommodation");
    const posAirport = document.getElementById("posAirport");
    const posTransport = document.getElementById("posTransport");
    const posGuide = document.getElementById("posGuide");
    const posPorter = document.getElementById("posPorter");
    const posCamping = document.getElementById("posCamping");
    const posMotorcycle = document.getElementById("posMotorcycle");

    const now = new Date();
    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
    ].join("-");

    posStart.min = today;
    posEnd.min = today;

    function getTrekDays(startDate, endDate) {
        const [startYear, startMonth, startDay] = startDate.split("-").map(Number);
        const [endYear, endMonth, endDay] = endDate.split("-").map(Number);

        const start = new Date(startYear, startMonth - 1, startDay);
        const end = new Date(endYear, endMonth - 1, endDay);

        return Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
    }

    function updateTotal() {
        const trek = treks.find((t) => String(t.id) === posTrek.value);
        const travellers = Math.max(1, Number(posTravellers.value) || 1);
        const startDate = posStart.value;
        const endDate = posEnd.value;

        if (!trek || !startDate || !endDate) {
            posTotalAmount.textContent = "$0.00";
            return;
        }

        const days = getTrekDays(startDate, endDate);
        if(days < 1) {
            posEnd.setCustomValidity("End date must be after start date");
            posTotalAmount.textContent = "$0.00";
            return;
        }
        posEnd.setCustomValidity("");

        const groupTier = Math.ceil(travellers / 7);
        const basePrice = trek.minPrice;
        const accommodationPrice = {
            "Standard": 0,
            "Deluxe": 20,
            "Luxury": 50,
        }

        const accommodationCost = accommodationPrice[posAccommodation.value] || 0;
        const campingCost = posCamping.value === "yes" ? 60 * days : 0;
        const motorcycleCost = posMotorcycle.value === "yes" ? 90 * days : 0;
        const perPersonOption = accommodationCost + campingCost + motorcycleCost;

        const airportCost = posAirport.value === "yes" ? 20 : 0;
        const transportCost = posTransport.value === "private" ? 50 : 0;

        const guideCost = posGuide.value === "yes" ? 80 * days : 0;
        const porterCost = posPorter.value === "yes" ? 40 * days : 0;

        const groupOption = (airportCost + transportCost + guideCost + porterCost) * groupTier;

        const subTotal = (basePrice + perPersonOption) * travellers + groupOption;

        const discountRate = travellers >= 2 ? 0.05 : 0;
        const discount = subTotal * discountRate;
        const total = subTotal - discount;

        posTotalAmount.textContent = `$${total.toFixed(2)}`;
    }

    posStart.addEventListener("change", () => {
        posEnd.min = posStart.value || today;
        if (posEnd.value && posEnd.value < posStart.value) {
            posEnd.value = posStart.value;
        }
        updateTotal();
    });

    [
        posTrek,
        posTravellers,
        posEnd,
        posAccommodation,
        posAirport,
        posTransport,
        posGuide,
        posPorter,
        posCamping,
        posMotorcycle,
    ].forEach((element) => {
        element.addEventListener("change", updateTotal);
    });

    posTravellers.addEventListener("input", updateTotal);

    posForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        posNote.textContent = "Recording POS sale...";

        try {
            const res = await adminFetch("/api/bookings", {
                method: "POST",
                headers: { 
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    trekId: posTrek.value,
                    travellers: Number(posTravellers.value),
                    startDate: posStart.value,
                    endDate: posEnd.value,
                    name: document.getElementById("posName").value,
                    contact: document.getElementById("posContact").value,
                    email: document.getElementById("posEmail").value,

                    options: {
                        accommodation: posAccommodation.value,
                        airportPickup: posAirport.value,
                        transportation: posTransport.value,
                        guide: posGuide.value,
                        porter: posPorter.value,
                        outdoorCamping: posCamping.value,
                        motorcycleTour: posMotorcycle.value,
                    },
                    source: "pos",
                }),
            });
            if (!res.ok) throw new Error("Failed to record sale");

            posNote.textContent = "sale recorded successfully!";
            posForm.reset();
            posTravellers.value = 1;
            updateTotal();
            loadStats();
        } catch (err) {
            console.log(err);
            posNote.textContent = "Failed to record sale. Please try again.";
        }
    });

    updateTotal();
}

async function loadTreks() {
    const res = await fetch("/api/data");
    const data = await res.json();
    treks = data.destination;

    const posTrek = document.getElementById("posTrek");
    posTrek.innerHTML = "";
    treks.forEach((trek) => {
        const option = document.createElement("option");
        option.value = trek.id;
        option.textContent = `${trek.title} - ${trek.price}/person`;
        posTrek.appendChild(option);
    });
}

// --- Requests table ---
function statusBadge(status) {
    return `<span class="statusBadge status${status}">${status}</span>`;
}

function buildBookingRow(booking) {
    const tr = document.createElement("tr");
    const dates = booking.startDate ? `${booking.startDate} &rarr; ${booking.endDate || "?"}` : "-";

    tr.innerHTML = `
        <td>
            <strong>${booking.name}</strong>
            ${booking.email ? `<br><span class="muted">${booking.email}</span>` : ""}
        </td>
        <td>${booking.trekTitle}</td>
        <td>${dates}</td>
        <td>${booking.travellers}</td>
        <td>${booking.total}</td>
        <td>${booking.source === "pos" ? "Front Desk" : "Website"}</td>
        <td>${statusBadge(booking.status)}</td>
        <td class="rowActions"></td>
    `;

    const actions = tr.querySelector(".rowActions");

    if (booking.status !== "confirmed") {
        const confirmBtn = document.createElement("button");
        confirmBtn.textContent = "Confirm";
        confirmBtn.addEventListener("click", async () => updateStatus(booking._id, "confirmed"));
        actions.appendChild(confirmBtn);
    }
    if (booking.status !== "cancelled") {
        const cancelBtn = document.createElement("button");
        cancelBtn.textContent = "Cancel";
        cancelBtn.addEventListener("click", async () => updateStatus(booking._id, "cancelled"));
        actions.appendChild(cancelBtn);
    }
    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.classList.add("dangerBtn");
    deleteBtn.addEventListener("click", () => deleteBooking(booking._id));
    actions.appendChild(deleteBtn);

    return tr;
}

async function loadBookings() {
    const tbody = document.getElementById("bookingsBody");
    try {
        const res = await adminFetch("/api/bookings");
        if (!res.ok) throw new Error("Failed to load bookings");
        const { bookings } = await res.json();

        tbody.innerHTML = "";
        if (bookings.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8">No bookings found</td></tr>`;
            return;
        }
        bookings
            .slice()
            .reverse()
            .forEach((b) => tbody.appendChild(buildBookingRow(b)));

        renderStats(bookings);
    } catch (err) {
        console.error(err);
        tbody.innerHTML = `<tr><td colspan="8">Could not load requests.</td></tr>`;
    }
};

async function loadStats() {
    const res = await adminFetch("/api/bookings");
    if (!res.ok) return;
    const { bookings } = await res.json();
    renderStats(bookings);
}

function renderStats(bookings) {
    const pending = bookings.filter((b) => b.status === "pending").length;
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const revenue = bookings
        .filter((b) => b.status === "confirmed")
        .reduce((sum, b) => sum + (b.total || 0), 0);

    document.getElementById("statPending").textContent = pending;
    document.getElementById("statConfirmed").textContent = confirmed;
    document.getElementById("statRevenue").textContent = `$${revenue}`;
}

async function updateStatus(id, status) {
    await adminFetch(`/api/bookings/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
    });
    loadBookings();
}

async function deleteBooking(id) {
    if (!confirm("Are you sure you want to delete this booking?")) return;
    await adminFetch(`/api/bookings/${id}`, { method: "DELETE" });
    loadBookings();
}

//  ---Clock---
function setupAdminDate() {
    const el = document.getElementById("adminDate");
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        timeZone: "Asia/Kathmandu",
    });
}

function initAdminApp() {
    setupAdminDate();
    setupTabs();
    loadTreks().then(setupPOSForm);
    loadBookings();
}

setupLogin();