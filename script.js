/* ==========================================
   FOODLOOP - INTELLIGENT FOOD RESCUE NETWORK
   Frontend Hackathon Demonstration
========================================== */

const STORAGE_KEY = "foodloop_donations_v1";

const demoNGOs = [
    {
        id: "ngo1",
        name: "Hope Foundation",
        location: "Pune",
        address: "Deccan Gymkhana, Pune, Maharashtra, India",
        distance: 2,
        capacity: 40,
        needs: ["meals", "vegetarian", "rice", "bread"]
    },
    {
        id: "ngo2",
        name: "Helping Hands NGO",
        location: "Pune",
        address: "Swargate, Pune, Maharashtra, India",
        distance: 4,
        capacity: 60,
        needs: ["meals", "vegetarian", "snacks"]
    },
    {
        id: "ngo3",
        name: "Care & Share Trust",
        location: "Pune",
        address: "Kothrud, Pune, Maharashtra, India",
        distance: 6,
        capacity: 25,
        needs: ["meals", "bread", "snacks"]
    }
];

/* DYNAMIC NGO DIRECTORY */

const NGO_STORAGE_KEY = "foodloop_ngos_v1";

function loadNGOs() {
    try {
        const saved = localStorage.getItem(NGO_STORAGE_KEY);
        return saved ? JSON.parse(saved) : [...demoNGOs];
    } catch (error) {
        console.warn("Could not load NGOs:", error);
        return [...demoNGOs];
    }
}

let ngos = loadNGOs();

function saveNGOs() {
    localStorage.setItem(NGO_STORAGE_KEY, JSON.stringify(ngos));
}

const sampleDonations = [
    {
        id: "FL1001",
        restaurant: "Green Bowl Cafe",
        food: "Vegetarian Meals",
        category: "vegetarian",
        quantity: 30,
        location: "Pune",
        deadline: Date.now() + 2 * 60 * 60 * 1000,
        status: "available",
        ngo: "",
        volunteer: "Pending",
        demo: true
    },
    {
        id: "FL1002",
        restaurant: "Fresh Bites Restaurant",
        food: "Rice & Curry",
        category: "rice",
        quantity: 20,
        location: "Pune",
        deadline: Date.now() + 90 * 60 * 1000,
        status: "available",
        ngo: "",
        volunteer: "Pending",
        demo: true
    },
    {
        id: "FL1003",
        restaurant: "Daily Bread Bakery",
        food: "Fresh Bread Packets",
        category: "bread",
        quantity: 15,
        location: "Pune",
        deadline: Date.now() + 3 * 60 * 60 * 1000,
        status: "available",
        ngo: "",
        volunteer: "Pending",
        demo: true
    }
];

function loadDonations() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? JSON.parse(saved) : sampleDonations;
    } catch (error) {
        console.warn("Could not load saved donations:", error);
        return sampleDonations;
    }
}

let donations = loadDonations();

function saveDonations() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(donations));
    } catch (error) {
        alert("Unable to save data in this browser.");
    }
}

/* SAFE DISPLAY HELPERS */

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function formatTime(deadline) {
    const remaining = Math.max(0, deadline - Date.now());

    const hours = Math.floor(remaining / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);

    return `${hours}h ${minutes}m ${seconds}s`;
}

function isUrgent(donation) {
    return donation.deadline - Date.now() < 60 * 60 * 1000;
}

function getNGOAddress(ngoName) {
    const ngo = ngos.find(item => item.name === ngoName);
    return ngo ? ngo.address : "";
}

function getGoogleMapsRoute(origin, destination) {
    const params = new URLSearchParams({
        api: "1",
        origin: origin,
        destination: destination,
        travelmode: "driving"
    });

    return `https://www.google.com/maps/dir/?${params.toString()}`;
}

/* SMARTMATCH ENGINE */

function smartMatch(donation) {
    return ngos
        .map(ngo => {
            const distanceScore = Math.max(0, 100 - ngo.distance * 10);

            const quantityScore =
                donation.quantity <= ngo.capacity
                    ? 100
                    : Math.max(
                        0,
                        100 - ((donation.quantity - ngo.capacity) / donation.quantity) * 100
                    );

            const needScore = ngo.needs.includes(donation.category) ? 100 : 35;
            const urgencyScore = isUrgent(donation) ? 100 : 70;

            const score = Math.round(
                distanceScore * 0.30 +
                quantityScore * 0.25 +
                needScore * 0.30 +
                urgencyScore * 0.15
            );

            return { ...ngo, score };
        })
        .filter(ngo => ngo.capacity > 0)
        .sort((a, b) => b.score - a.score);
}

/* SMARTSPLIT ENGINE */

function smartSplit(donation) {
    let remaining = donation.quantity;

    const matches = smartMatch(donation);
    const allocations = [];

    matches.forEach(ngo => {
        if (remaining <= 0) return;

        const amount = Math.min(remaining, ngo.capacity);

        if (amount > 0) {
            allocations.push({
                ngo: ngo.name,
                quantity: amount
            });

            remaining -= amount;
        }
    });

    return {
        allocations,
        unallocated: remaining
    };
}

/* IMPACT DASHBOARD */

function updateImpact() {
    const completed = donations.filter(
        item => item.status === "delivered"
    );

    const meals = completed.reduce(
        (total, item) => total + Number(item.quantity), 0
    );

    const partners = new Set(
        donations.map(item => item.restaurant)
    ).size;

    const kgSaved = (meals * 0.45).toFixed(1);

    animateCounter("mealsCount", meals);
    animateCounter("donationsCount", completed.length);
    animateCounter("partnersCount", partners);
    animateCounter("wasteCount", kgSaved);
}

function animateCounter(id, target) {
    const element = document.getElementById(id);
    if (!element) return;

    const end = Number(target);
    element.textContent = end.toLocaleString("en-IN");
}

/* MOBILE NAVIGATION */

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
        const isOpen = navLinks.classList.toggle("show");
        menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("show");
            menuToggle.setAttribute("aria-expanded", "false");
        });
    });
}

/* ROLE DASHBOARDS */

const appPanel = document.getElementById("appPanel");
const panelContent = document.getElementById("panelContent");
const panelTitle = document.getElementById("panelTitle");
const closePanel = document.getElementById("closePanel");

function openPanel(role) {
    if (!appPanel || !panelContent) return;

    appPanel.hidden = false;
    appPanel.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    if (role === "restaurant") {
        panelTitle.textContent = "🏪 Restaurant Portal";
        showRestaurantDashboard();
    }

    if (role === "ngo") {
        panelTitle.textContent = "🤝 NGO Rescue Portal";
        showNGODashboard();
    }

    if (role === "volunteer") {
        panelTitle.textContent = "🚴 Volunteer Portal";
        showVolunteerDashboard();
    }
}

document.querySelectorAll(".role-card").forEach(card => {
    card.addEventListener("click", () => {
        openPanel(card.dataset.role);
    });
});

if (closePanel) {
    closePanel.addEventListener("click", () => {
        appPanel.hidden = true;
    });
}

/* RESTAURANT DASHBOARD */

function showRestaurantDashboard() {
    const total = donations.length;
    const available = donations.filter(
        item => item.status === "available"
    ).length;

    panelContent.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <h3>${total}</h3>
                <p>Total Donations</p>
            </div>
            <div class="stat-card">
                <h3>${available}</h3>
                <p>Available Donations</p>
            </div>
        </div>

        <h3 style="margin:25px 0 15px;color:#8cf0b9">
            + Publish Surplus Food
        </h3>

        <form id="donationForm" class="food-form">

            <label>Restaurant Name</label>
            <input name="restaurant" required maxlength="60"
                placeholder="Enter restaurant name">

            <label>Food Name</label>
            <input name="food" required maxlength="60"
                placeholder="Example: Vegetarian Meal Packets">

            <label>Food Category</label>
            <select name="category" required>
                <option value="vegetarian">Vegetarian</option>
                <option value="rice">Rice & Meals</option>
                <option value="bread">Bread & Bakery</option>
                <option value="snacks">Snacks</option>
                <option value="meals">Other Meals</option>
            </select>

            <label>Quantity (Meal Packets)</label>
            <input name="quantity" type="number"
                min="1" max="10000" required placeholder="Example: 50">

            <label>Restaurant Full Address</label>
            <input name="location" required maxlength="200"
                placeholder="Street, area, city, PIN code">

            <label>Collection Deadline</label>
            <input name="deadline" type="datetime-local" required>

            <label>Food Safety Information</label>
            <textarea name="safety" required maxlength="300"
                placeholder="Preparation time, storage conditions and allergen details"></textarea>

            <button class="btn-primary" type="submit">
                Publish Food Donation →
            </button>

        </form>

        <div id="restaurantMessage" aria-live="polite"></div>
    `;
}

/* NGO DASHBOARD */

let activeNGOId = "";

function showNGODashboard() {
    const available = donations.filter(
        item => item.status === "available"
    );

    const selectedNGO = ngos.find(
        ngo => ngo.id === activeNGOId
    );

    panelContent.innerHTML = `
        <h3 style="margin-bottom:15px;color:#8cf0b9">
            Available Food Donations
        </h3>

        <p style="color:#a1b9aa;margin-bottom:15px">
            Select your NGO to find food that matches your requirements.
        </p>

        <label for="activeNGOSelect">Select Your NGO</label>

        <select id="activeNGOSelect" class="food-form"
            style="width:100%;padding:12px;margin:10px 0 20px">
            <option value="">-- Choose your NGO --</option>

            ${ngos.map(ngo => `
                <option value="${escapeHTML(ngo.id)}"
                    ${ngo.id === activeNGOId ? "selected" : ""}>
                    ${escapeHTML(ngo.name)}
                </option>
            `).join("")}
        </select>

        ${!selectedNGO ? `
            <p style="color:#a1b9aa">
                Please select your NGO to view matching food donations.
            </p>
        ` : `
            <p style="color:#8cf0b9;margin-bottom:15px">
                Your food requirements:
                ${selectedNGO.needs.map(need => escapeHTML(need)).join(", ")}
            </p>

            <div id="donationListings">
                ${available.length ? available.map(item => {
                    const matches = selectedNGO.needs.includes(item.category);

                    return `
                        <article class="solution-card"
                            style="margin-bottom:15px">

                            <span class="solution-number">
                                ${matches ? "MATCHING DONATION" : "OTHER DONATION"}
                            </span>

                            <h3>${escapeHTML(item.food)}</h3>

                            <p>
                                Restaurant: ${escapeHTML(item.restaurant)}<br>
                                Quantity: ${item.quantity} packets<br>
                                Location: ${escapeHTML(item.location)}<br>
                                Category: ${escapeHTML(item.category)}<br>
                                RescueClock:
                                <strong class="countdown"
                                    data-deadline="${item.deadline}">
                                    ${formatTime(item.deadline)}
                                </strong>
                            </p>

                            ${matches ? `
                                <button class="btn-primary"
                                    data-action="claim"
                                    data-id="${escapeHTML(item.id)}"
                                    data-ngo-id="${escapeHTML(selectedNGO.id)}">
                                    Book This Food →
                                </button>
                            ` : `
                                <p style="color:#a1b9aa">
                                    This food does not match your current requirements.
                                </p>
                            `}
                        </article>
                    `;
                }).join("") : "<p>No available donations right now.</p>"}
            </div>
        `}

        <div id="ngoMessage" aria-live="polite"></div>
    `;
}

/* UPDATE THE SELECTED NGO */

document.addEventListener("change", event => {
    if (event.target.id !== "activeNGOSelect") return;

    activeNGOId = event.target.value;
    showNGODashboard();
});

/* VOLUNTEER DASHBOARD */

function showVolunteerDashboard() {
    const assigned = donations.filter(
        item => item.status === "claimed" ||
                item.status === "picked" ||
                item.status === "delivered"
    );

    panelContent.innerHTML = `
        <h3 style="color:#8cf0b9;margin-bottom:15px">
            Rescue Delivery Center
        </h3>

        <p style="color:#a1b9aa;margin-bottom:20px">
            Navigate from restaurant pickup to NGO delivery.
        </p>

        ${assigned.length ? assigned.map(item => {
            const ngoAddress = getNGOAddress(item.ngo);

            const routeUrl = ngoAddress
                ? getGoogleMapsRoute(item.location, ngoAddress)
                : "";

            return `
                <article class="solution-card" style="margin-bottom:15px">

                    <h3>${escapeHTML(item.food)}</h3>

                    <p>
                        Donation ID: ${escapeHTML(item.id)}<br>
                        Restaurant: ${escapeHTML(item.restaurant)}<br>
                        NGO: ${escapeHTML(item.ngo || "Not assigned")}<br>
                        Quantity: ${item.quantity} packets<br>
                        Status: <strong>${item.status.toUpperCase()}</strong>
                    </p>

                    <div class="route-details">
                        <div>
                            <span>📍 PICKUP ADDRESS</span>
                            <p>${escapeHTML(item.location)}</p>
                        </div>

                        <div>
                            <span>🏢 DELIVERY ADDRESS</span>
                            <p>${escapeHTML(ngoAddress || "Address unavailable")}</p>
                        </div>
                    </div>

                    ${routeUrl ? `
                        <a class="map-route-button"
                           href="${escapeHTML(routeUrl)}"
                           target="_blank"
                           rel="noopener noreferrer">
                           🗺️ Open Route in Google Maps →
                        </a>
                    ` : ""}

                    ${item.status === "claimed" ? `
                        <button class="btn-primary"
                            data-action="pickup"
                            data-id="${escapeHTML(item.id)}">
                            Confirm Pickup →
                        </button>
                    ` : ""}

                    ${item.status === "picked" ? `
                        <button class="btn-primary"
                            data-action="deliver"
                            data-id="${escapeHTML(item.id)}">
                            Confirm Delivery →
                        </button>
                    ` : ""}

                    ${item.status === "delivered" ? `
                        <span style="color:#36d68a">
                            ✓ Rescue Successfully Completed
                        </span>
                    ` : ""}

                </article>
            `;
        }).join("") : "<p>No assigned deliveries yet. Ask an NGO to claim a donation first.</p>"}
    `;
}

/* EVENT HANDLING: RESTAURANT DONATION */

document.addEventListener("submit", event => {
    if (event.target.id !== "donationForm") return;

    event.preventDefault();

    const form = event.target;
    const data = new FormData(form);

    const restaurant = data.get("restaurant").trim();
    const food = data.get("food").trim();
    const category = data.get("category");
    const quantity = Number(data.get("quantity"));
    const location = data.get("location").trim();
    const deadline = new Date(data.get("deadline")).getTime();
    const safety = data.get("safety").trim();

    if (!restaurant || !food || !location || !safety ||
        !Number.isInteger(quantity) || quantity < 1 ||
        !Number.isFinite(deadline) || deadline <= Date.now()) {
        alert("Please check all details and enter a future collection deadline.");
        return;
    }

    const donation = {
        id: "FL" + Date.now(),
        restaurant,
        food,
        category,
        quantity,
        location,
        deadline,
        safety,
        status: "available",
        ngo: "",
        volunteer: "Pending",
        demo: false
    };

    donations.unshift(donation);
    saveDonations();
    updateImpact();

    const message = document.getElementById("restaurantMessage");

    if (message) {
        message.innerHTML = `
            <p style="color:#36d68a;margin-top:20px">
                ✓ Donation successfully published!
                Donation ID: ${donation.id}
            </p>
        `;
    }

    form.reset();
});

/* CLAIM, SPLIT, PICKUP AND DELIVERY */

document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    const donation = donations.find(item => item.id === id);
    if (!donation) return;

    if (action === "claim") {
        if (donation.status !== "available") {
            alert("This donation is no longer available.");
            return;
        }

        const ngoId = button.dataset.ngoId;

        const selectedNGO = ngos.find(
            ngo => ngo.id === ngoId
        );

        if (!selectedNGO) {
            alert("Please select your NGO first.");
            return;
        }

        if (!selectedNGO.needs.includes(donation.category)) {
            alert("This food does not match your NGO requirements.");
            return;
        }

        donation.status = "claimed";
        donation.ngo = selectedNGO.name;
        donation.ngoId = selectedNGO.id;

        saveDonations();
        updateImpact();
        showNGODashboard();

        const message = document.getElementById("ngoMessage");

        if (message) {
            message.innerHTML = `
                <p style="color:#36d68a;margin-top:15px">
                    ✓ ${escapeHTML(donation.food)} successfully booked
                    by ${escapeHTML(selectedNGO.name)}!
                </p>
            `;
        }
    }

    if (action === "split") {
        const result = smartSplit(donation);

        const details = result.allocations
            .map(item => `${item.ngo}: ${item.quantity} packets`)
            .join("\n");

        alert(
            `SMARTSPLIT ALLOCATION\n\n${details}\n\n` +
            `Unallocated: ${result.unallocated} packets\n\n` +
            `This is a proposed allocation simulation.`
        );
    }

    if (action === "pickup") {
        if (donation.status !== "claimed") return;

        donation.status = "picked";
        donation.volunteer = "Pickup confirmed";

        saveDonations();
        showVolunteerDashboard();

        alert("Pickup successfully confirmed!");
    }

    if (action === "deliver") {
        if (donation.status !== "picked") return;

        donation.status = "delivered";
        donation.volunteer = "Delivery completed";

        saveDonations();
        updateImpact();
        showVolunteerDashboard();

        alert("🎉 Food rescue successfully completed!");
    }
});

/* RESCUECLOCK LIVE COUNTDOWN */

function updateCountdowns() {
    document.querySelectorAll(".countdown").forEach(element => {
        const deadline = Number(element.dataset.deadline);
        element.textContent = formatTime(deadline);

        if (deadline <= Date.now()) {
            element.textContent = "Deadline reached";
            element.style.color = "#ff8b8b";
        }
    });
}

/* INITIALIZE */

document.addEventListener("DOMContentLoaded", () => {
    updateImpact();
    updateCountdowns();
});

setInterval(updateCountdowns, 1000);

/* =========================================
   FOODLOOP 2.0 - SUSTAINABILITY MODULES
   PART 1: MODULE NAVIGATION + WASTE REPORTS
========================================= */

const SUSTAINABILITY_STORAGE_KEY = "foodloop_sustainability_v1";

const defaultWasteReports = [
    {
        id: "WR1001",
        category: "Plastic Waste",
        location: "College Campus",
        description: "Plastic bottles near the main entrance",
        status: "Pending"
    },
    {
        id: "WR1002",
        category: "Food Waste",
        location: "Community Garden",
        description: "Uncollected food waste",
        status: "Assigned"
    }
];

function loadSustainabilityData() {
    const defaults = {
        wasteReports: defaultWasteReports,
        resourceEntries: [],
        challenges: [],
        challengeCompletions: [],
        resourceCorrections: []
    };

    try {
        const saved = JSON.parse(
            localStorage.getItem(SUSTAINABILITY_STORAGE_KEY)
        );

        return saved && typeof saved === "object"
            ? { ...defaults, ...saved }
            : defaults;

    } catch (error) {
        console.warn("Sustainability data could not be loaded:", error);
        return defaults;
    }
}

/* OPEN AND CLOSE SUSTAINABILITY MODULES */

const sustainabilityPanel = document.getElementById(
    "sustainabilityPanel"
);

const sustainabilityPanelTitle = document.getElementById(
    "sustainabilityPanelTitle"
);

const sustainabilityPanelContent = document.getElementById(
    "sustainabilityPanelContent"
);

document.querySelectorAll(".sustainability-card").forEach(card => {
    card.addEventListener("click", () => {
        openSustainabilityModule(card.dataset.module);
    });
});

function openSustainabilityModule(moduleName) {
    if (!sustainabilityPanel || !sustainabilityPanelContent) return;

    sustainabilityPanel.hidden = false;

    sustainabilityPanel.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    if (moduleName === "waste") {
        sustainabilityPanelTitle.textContent = "♻️ Waste Management";
        renderWasteModule();
    } else if (moduleName === "resources") {
    sustainabilityPanelTitle.textContent = "💧 Resource Monitoring";
    renderResourceModule();
    } else if (moduleName === "challenges") {
        sustainabilityPanelTitle.textContent = "🏆 Eco Challenges";
        sustainabilityPanelContent.innerHTML =
            "<p>Eco Challenges will be built in Part 3.</p>";
    } else if (moduleName === "latveria") {
        sustainabilityPanelTitle.textContent = "🌍 Latveria Control Centre";
        sustainabilityPanelContent.innerHTML =
            "<p>Latveria Control Centre will be built in Part 4.</p>";
    }
}

const closeSustainabilityPanel = document.getElementById(
    "closeSustainabilityPanel"
);

if (closeSustainabilityPanel) {
    closeSustainabilityPanel.addEventListener("click", () => {
        sustainabilityPanel.hidden = true;
    });
}

/* WASTE REPORTING DASHBOARD */

function renderWasteModule() {
    const reports = sustainabilityData.wasteReports;

    const pending = reports.filter(r => r.status === "Pending").length;
    const assigned = reports.filter(r => r.status === "Assigned").length;
    const completed = reports.filter(r => r.status === "Completed").length;

    sustainabilityPanelContent.innerHTML = `
        <div class="stats-grid">

            <div class="stat-card">
                <h3>${pending}</h3>
                <p>Pending</p>
            </div>

            <div class="stat-card">
                <h3>${assigned}</h3>
                <p>Assigned</p>
            </div>

            <div class="stat-card">
                <h3>${completed}</h3>
                <p>Completed</p>
            </div>

        </div>

        <h3 style="color:#8cf0b9;margin:25px 0 15px">
            + Report New Waste
        </h3>

        <form id="wasteReportForm" class="food-form">

            <label>Waste Category</label>
            <select name="category" required>
                <option value="Plastic Waste">Plastic Waste</option>
                <option value="Food Waste">Food Waste</option>
                <option value="Paper Waste">Paper Waste</option>
                <option value="Electronic Waste">Electronic Waste</option>
                <option value="Other Waste">Other Waste</option>
            </select>

            <label>Location</label>
            <input name="location"
                maxlength="150"
                required
                placeholder="Enter waste location">

            <label>Description</label>
            <textarea name="description"
                maxlength="300"
                required
                placeholder="Describe the waste issue"></textarea>

            <button type="submit" class="btn-primary">
                Submit Waste Report →
            </button>

        </form>

        <div id="wasteReportMessage" aria-live="polite"></div>

        <h3 style="color:#8cf0b9;margin:30px 0 15px">
            Waste Collection Tracking
        </h3>

        <div id="wasteReportList">
            ${reports.length ? reports.map(report => `
                <article class="solution-card"
                    style="margin-bottom:15px">

                    <span class="solution-number">
                        ${escapeHTML(report.status.toUpperCase())}
                    </span>

                    <h3>${escapeHTML(report.category)}</h3>

                    <p>
                        Report ID: ${escapeHTML(report.id)}<br>
                        Location: ${escapeHTML(report.location)}<br>
                        Description: ${escapeHTML(report.description)}
                    </p>

                    <p style="color:#8cf0b9;margin-top:10px">
                        Status: <strong>${escapeHTML(report.status)}</strong>
                    </p>

                    ${report.status === "Pending" ? `
                        <button class="btn-primary"
                            data-waste-action="assign"
                            data-waste-id="${escapeHTML(report.id)}">
                            Assign Collection →
                        </button>
                    ` : ""}

                    ${report.status === "Assigned" ? `
                        <button class="btn-primary"
                            data-waste-action="complete"
                            data-waste-id="${escapeHTML(report.id)}">
                            Mark Collection Completed →
                        </button>
                    ` : ""}

                    ${report.status === "Completed" ? `
                        <span style="color:#36d68a">
                            ✓ Collection completed
                        </span>
                    ` : ""}

                </article>
            `).join("") : "<p>No waste reports yet.</p>"}
        </div>
    `;
}

/* SUBMIT A WASTE REPORT */

document.addEventListener("submit", event => {
    if (event.target.id !== "wasteReportForm") return;

    event.preventDefault();

    const formData = new FormData(event.target);

    const category = formData.get("category");
    const location = formData.get("location").trim();
    const description = formData.get("description").trim();

    if (!location || !description) {
        alert("Please fill in all waste report details.");
        return;
    }

    const newReport = {
        id: "WR" + Date.now(),
        category,
        location,
        description,
        status: "Pending"
    };

    sustainabilityData.wasteReports.unshift(newReport);

    saveSustainabilityData();
    renderWasteModule();
});

/* UPDATE WASTE COLLECTION STATUS */

document.addEventListener("click", event => {
    const button = event.target.closest("[data-waste-action]");
    if (!button) return;

    const reportId = button.dataset.wasteId;
    const action = button.dataset.wasteAction;

    const report = sustainabilityData.wasteReports.find(
        item => item.id === reportId
    );

    if (!report) return;

    if (action === "assign" && report.status === "Pending") {
        report.status = "Assigned";
    } else if (action === "complete" && report.status === "Assigned") {
        report.status = "Completed";
    } else {
        return;
    }

    saveSustainabilityData();
    renderWasteModule();
});

/* ==========================================
   FOODLOOP 2.0 - RESOURCE MONITORING
   Water and Electricity Consumption Tracker
========================================== */

function getCurrentMonthKey() {
    const now = new Date();

    return `${now.getFullYear()}-${String(
        now.getMonth() + 1
    ).padStart(2, "0")}`;
}

function getMonthLabel(monthKey) {
    const [year, month] = monthKey.split("-");

    return new Date(Number(year), Number(month) - 1)
        .toLocaleDateString("en-IN", {
            month: "short",
            year: "2-digit"
        });
}

function getLastSixMonths() {
    const months = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
        const date = new Date(
            now.getFullYear(),
            now.getMonth() - i,
            1
        );

        months.push(
            `${date.getFullYear()}-${String(
                date.getMonth() + 1
            ).padStart(2, "0")}`
        );
    }

    return months;
}

function getResourceTotal(type, entries) {
    return entries
        .filter(entry => entry.type === type)
        .reduce((total, entry) => total + Number(entry.amount), 0);
}

function renderResourceChart(type, title, unit) {
    const months = getLastSixMonths();

    const values = months.map(month => {
        return sustainabilityData.resourceEntries
            .filter(entry =>
                entry.type === type &&
                entry.date.startsWith(month)
            )
            .reduce(
                (total, entry) => total + Number(entry.amount),
                0
            );
    });

    const maximum = Math.max(...values, 1);

    return `
        <div class="resource-chart">
            <h3>${title}</h3>

            <div class="resource-bars">
                ${months.map((month, index) => {
                    const value = values[index];

                    const height = value > 0
                        ? Math.max(5, (value / maximum) * 100)
                        : 2;

                    return `
                        <div class="resource-bar-column">

                            <strong>${value.toLocaleString("en-IN")}</strong>

                            <div class="resource-bar-track">
                                <div class="resource-bar"
                                    style="height:${height}%">
                                </div>
                            </div>

                            <small>${getMonthLabel(month)}</small>

                        </div>
                    `;
                }).join("")}
            </div>

            <p class="resource-unit">
                Monthly consumption (${unit})
            </p>
        </div>
    `;
}

function renderResourceModule() {
    const entries = sustainabilityData.resourceEntries || [];

    const currentMonth = getCurrentMonthKey();

    const monthlyEntries = entries.filter(
        entry => entry.date.startsWith(currentMonth)
    );

    const waterTotal = getResourceTotal("water", entries);
    const electricityTotal = getResourceTotal("electricity", entries);

    const monthlyWater = getResourceTotal("water", monthlyEntries);
    const monthlyElectricity = getResourceTotal(
        "electricity",
        monthlyEntries
    );

    const sortedEntries = [...entries].sort(
        (a, b) => b.createdAt - a.createdAt
    );

    sustainabilityPanelContent.innerHTML = `

        <div class="resource-intro">
            <span>🌱 RESOURCE INTELLIGENCE</span>
            <p>
                Record and monitor water and electricity consumption.
                All figures are demonstration records stored in this browser.
            </p>
        </div>

        <div class="resource-summary-grid">

            <article class="resource-stat">
                <span>💧</span>
                <p>Total Water Recorded</p>
                <h3>${waterTotal.toLocaleString("en-IN")} L</h3>
            </article>

            <article class="resource-stat">
                <span>⚡</span>
                <p>Total Electricity Recorded</p>
                <h3>${electricityTotal.toLocaleString("en-IN")} kWh</h3>
            </article>

            <article class="resource-stat">
                <span>💧</span>
                <p>This Month's Water</p>
                <h3>${monthlyWater.toLocaleString("en-IN")} L</h3>
            </article>

            <article class="resource-stat">
                <span>⚡</span>
                <p>This Month's Electricity</p>
                <h3>${monthlyElectricity.toLocaleString("en-IN")} kWh</h3>
            </article>

        </div>

        <h3 class="resource-section-title">
            + Record Resource Consumption
        </h3>

        <form id="resourceForm" class="food-form">

            <label>Resource Type</label>

            <select name="type" required>
                <option value="water">💧 Water Consumption</option>
                <option value="electricity">⚡ Electricity Consumption</option>
            </select>

            <label>Consumption Amount</label>

            <input name="amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="Enter consumption amount">

            <label>Consumption Date</label>

            <input name="date"
                type="date"
                max="${new Date().toISOString().slice(0, 10)}"
                value="${new Date().toISOString().slice(0, 10)}"
                required>

            <label>Building / Location</label>

            <input name="location"
                maxlength="100"
                required
                placeholder="Example: Main Building">

            <button type="submit" class="btn-primary">
                Save Resource Record →
            </button>

        </form>

        <div id="resourceMessage" aria-live="polite"></div>

        <h3 class="resource-section-title">
            📊 Consumption Analytics
        </h3>

        <div class="resource-chart-grid">

            ${renderResourceChart(
                "water",
                "💧 Water Consumption",
                "Litres"
            )}

            ${renderResourceChart(
                "electricity",
                "⚡ Electricity Consumption",
                "kWh"
            )}

        </div>

        <h3 class="resource-section-title">
            Recent Consumption Records
        </h3>

        <div class="resource-records">

            ${sortedEntries.length ? sortedEntries.slice(0, 10).map(entry => `
                <article class="resource-record">

                    <div>
                        <strong>
                            ${entry.type === "water"
                                ? "💧 Water"
                                : "⚡ Electricity"}
                        </strong>

                        <p>${escapeHTML(entry.location)}</p>

                        <small>${escapeHTML(entry.date)}</small>
                    </div>

                    <strong class="resource-record-value">
                        ${Number(entry.amount).toLocaleString("en-IN")}
                        ${entry.type === "water" ? "L" : "kWh"}
                    </strong>

                </article>
            `).join("") : `
                <p class="resource-empty">
                    No resource records yet. Add your first record above.
                </p>
            `}

        </div>

        <p class="resource-disclaimer">
            *Demo analytics. Consumption values are manually entered
            and are not connected to live meters.
        </p>
    `;
}

/* SAVE RESOURCE CONSUMPTION */

document.addEventListener("submit", event => {
    if (event.target.id !== "resourceForm") return;

    event.preventDefault();

    const formData = new FormData(event.target);

    const type = formData.get("type");
    const amount = Number(formData.get("amount"));
    const date = formData.get("date");
    const location = formData.get("location").trim();

    const today = new Date().toISOString().slice(0, 10);

    if (
        !["water", "electricity"].includes(type) ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !date ||
        date > today ||
        !location
    ) {
        alert("Please enter valid resource consumption details.");
        return;
    }

    const entry = {
        id: "RES" + Date.now(),
        type,
        amount,
        date,
        location,
        createdAt: Date.now()
    };

    sustainabilityData.resourceEntries.push(entry);

    saveSustainabilityData();

    renderResourceModule();
});
