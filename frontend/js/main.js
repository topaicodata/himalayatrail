// Network Request to the server
const params = new URLSearchParams(window.location.search);
const id = params.get("id");
console.log(id);

async function BrandName() {
  const brand = document.querySelector(".brand");
  const tagline = document.querySelector(".tagline");
  if (!brand) return;
  try {
    const response = await fetch("/api/data");
    const data = await response.json();
    const appName = data.name;
    const slogan = data.tagline;
    brand.innerHTML = appName.replace(/Trail/i, "<span>Trail</span>");
    tagline.textContent = slogan;
    // brand.innerHTML = appName + "<br>" + slogan;
  } catch (err) {
    console.error("Failed to load brand name", err);
  }
}
BrandName();

// Live Clock
function startClock() {
  const timeBadge = document.querySelector(".timeBadge");
  if (!timeBadge) return;

  function tick() {
    const now = new Date();
    const time = now.toLocaleTimeString("en-US", {
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      // second: "2-digit",
      timeZone: "Asia/Kathmandu",
    });

    if (timeBadge) timeBadge.textContent = time;
  }
  tick(); // Initial call to display the time immediately
  setInterval(tick, 60000); // Update every minuite
}

// Theme toggle
function setupThemeToggle() {
  const toggle = document.getElementById("toggleTheme");
  if (!toggle) return;

  toggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-theme");
  });
}

// Story Card Builder
// wraps each card in a link to trek.html?id=<id> so clicking it opens
function buildStoryCards(tasks) {
  const a = document.createElement("a");
  a.href = `langtangTrek.html?id=${tasks.id}`;
  a.className = "storyCardLink";

  a.innerHTML = `
    <article class="storyCard">
      <div class="wrapperImg">
        <img src="${tasks.image}" width="100%"alt="${tasks.title}">
      </div>
      <div class="cardContent">
        <span class="category">${tasks.level} Trek</span>
        <h2>${tasks.title}</h2>
      </div>
    </article>
  `;
  return a;
}

function renderStoryGrid(container, tasks, limit) {
  if (!container) return;
  container.innerHTML = "";
  const list = limit ? tasks.slice(0, limit) : tasks;
  list.forEach((task) => container.appendChild(buildStoryCards(task)));
}

// Itinerary Builder
function buildItinerary(tasks, index) {
  const a = document.createElement("a");
  a.href = `langtangTrek.html?id=${tasks.id}`;
  a.className = "itineraryCardLink";

  a.innerHTML = `
    <div class="itineraryItem">
      <div class="itineraryNum">${String(index + 1).padStart(2, "0")}</div>
      <div class="itineraryDetails">
        <h3>${tasks.title}</h3>
        <span class="date">${tasks.duration} &middot; ${tasks.level}</span>
        <p class="description">${tasks.route}</p>
      </div>
      <div class="itineraryImg">
        <img src="${tasks.image}" alt="${tasks.title}">
      </div>
    </div>
    `;
  return a;
}

function renderItinerary(container, tasks, limit) {
  if (!container) return;
  container.innerHTML = "";
  const list = limit ? tasks.slice(0, limit) : tasks;
  list.forEach((task, i) => container.appendChild(buildItinerary(task, i)));
}

// Plan a trip dialog
function setupDialog(tasks) {
  // const dialog = document.getElementById("newDestination");
  const button = document.getElementById("button");
  const Form = document.getElementById("heroForm");
  const trekDestination = document.getElementById("heroTrek");
  const submitNote = document.getElementById("heroFormNote");
  const closeBtn = document.getElementById("heroFormClose");
  const featuredArticle = document.querySelector(
    ".heroSection .featuredArticle",
  );

  if (!button || !Form) return;

  if (trekDestination) {
    trekDestination.innerHTML = "";
    tasks.forEach((task) => {
      const option = document.createElement("option");
      option.value = task.id;
      option.textContent = task.title;
      trekDestination.appendChild(option);
    });
  }

  function openForm() {
    Form.hidden = false;
    if (featuredArticle) featuredArticle.hidden = true;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function closeForm() {
    Form.hidden = true;
    if (featuredArticle) featuredArticle.hidden = false;
    if (submitNote) submitNote.textContent = "";
  }

  button.addEventListener("click", openForm);
  if (closeBtn) closeBtn.addEventListener("click", closeForm);

  Form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("heroName").value;
    const email = document.getElementById("heroEmail").value;
    const address = document.getElementById("heroAddress").value;
    const city = document.getElementById("heroCity").value;
    const country = document.getElementById("heroCountry").value;
    const contact = document.getElementById("heroContact").value;
    const travellers = document.getElementById("heroTraveller").value;
    const message = document.getElementById("heroMessage").value;
    const startDate = document.getElementById("heroTrekStart").value;
    const endDate = document.getElementById("heroTrekEnd").value;
    // const trekDestination = document.getElementById("heroTrek");
    const trekId = trekDestination?.value;
    const trekTitle =
      trekDestination?.options[trekDestination.selectedIndex].textContent;

    if (submitNote)
      submitNote.textContent = `Sending your booking request for ${trekTitle}...`;

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // "x-admin-key": "himalayaAdmin"
        },
        body: JSON.stringify({
          name,
          email,
          address,
          city,
          country,
          contact,
          travellers,
          message,
          trekId,
          startDate,
          endDate,
          source: "web",
        }),
      });
      if (!response.ok) throw new Error("Failed to submit booking");

      if (submitNote)
        submitNote.textContent = `Thank you, ${name}! Your trip to ${trekTitle} has been submitted. We'll contact you soon.`;
      Form.reset();
    } catch (err) {
      console.error("Failed to submit booking", err);
      if (submitNote)
        submitNote.textContent = "Something went wrong. Please try again.";
    }
  });

  async function populateTrekSelect() {
    const trekSelect = document.getElementById("heroTrek");
    if (!trekSelect) return;
    try {
      const response = await fetch("/api/data");
      const data = await response.json();
      trekSelect.innerHTML = "";
      data.destination.forEach((task) => {
        const option = document.createElement("option");
        option.value = task.id;
        option.textContent = task.title;
        trekSelect.appendChild(option);
      });
    } catch (err) {
      console.error("Failed to load treks for the form", err);
      trekSelect.innerHTML = "<option value=''>Failed to load treks</option>";
    }
  }
  populateTrekSelect();

  function setupTripDates() {
    const startInput = document.getElementById("heroTrekStart");
    const endInput = document.getElementById("heroTrekEnd");
    if (!startInput || !endInput) return;

    const today = new Date().toISOString().split("T")[0];
    startInput.min = today;

    startInput.addEventListener("change", () => {
      endInput.min = startInput.value;
      if (endInput.value && endInput.value < startInput.value) {
        endInput.value = startInput.value;
      }
    });
  }
  setupTripDates();

  // const ul = document.getElementById("ul");

  // button.addEventListener("click", () => {
  //   ul.innerHTML = ""; // Clear previous list items
  //   tasks.forEach((task) => {
  //     const li = document.createElement("li");
  //     const a = document.createElement("a");
  //     a.textContent = task.title;
  //     a.href = `langtangTrek.html?id=${task.id}`;
  //     li.appendChild(a);
  //     ul.appendChild(li);
  //   });
  //   dialog.showModal();
  // });

  // Close when clocking the backdrop outside the dialog content box
  // dialog.addEventListener("click", (e) => {
  //   const rect = dialog.getBoundingClientRect();
  //   const inside =
  //     e.clientX >= rect.left &&
  //     e.clientX <= rect.right &&
  //     e.clientY >= rect.top &&
  //     e.clientY <= rect.bottom;
  //   if (!inside) dialog.close();
  // });
}

// Trek detail page
async function renderTrekDetail() {
  const El = document.getElementById("info");
  if (!El) return;

  if (!id) {
    El.innerHTML =
      "<h1>No trek selected</h1><p>Go back and choose a trek.</p>";
    return;
  }

  try {
    const response = await fetch(`/api/data/${id}`);
    if (!response.ok) {
      El.innerHTML =
        "<h1>Trek not found</h1><p>That trek route does not exist.</p>";
      return;
    }
    const trek = await response.json();

    El.innerHTML = `
      <div class="trekHero">
        <img src="${trek.image}" alt="${trek.title}">
      </div>
      <h1 id="title">${trek.title}</h1>
      <span class="trekLevel">${trek.level} &middot; ${trek.duration}</span>
      <p id="route"><strong>Route:</strong> ${trek.route}</p>
      <p class="trekDescription">${trek.description}</p>
      <a class="backLink" href="archive.html">&larr; Back to all treks</a>
      `;
  } catch (err) {
    console.error("Failed to load trek", err);
    El.innerHTML =
      "<h1>Something went wrong</h1><p>Could not load this trek.</p>";
  }
}

// Main
async function getData() {
  try {
    const response = await fetch("/api/data");
    const data = await response.json();

    setupDialog(data.destination);

    // Home page: featured preview grid (first 2) + full itinerary.
    const homeStoryGrid = document.querySelector(".travelStories .storyGrid");
    renderStoryGrid(homeStoryGrid, data.destination, 2);

    const itineraryList = document.querySelector(".itineraryList");
    renderItinerary(itineraryList, data.destination, 4);

    // Archive page: full grid of every trek
    const archiveStoryGrid = document.querySelector(
      ".AllTravelStories .storyGrid",
    );
    renderStoryGrid(archiveStoryGrid, data.destination);
  } catch (err) {
    console.error("Failed to load data", err);
  }
}

startClock();
setupThemeToggle();
renderTrekDetail();
getData();
