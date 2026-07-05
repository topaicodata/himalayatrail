// Network Request to the server
const params = new URLSearchParams(window.location.search);
const id = params.get("id");
console.log(id);

// Live Clock
function startClock() {
  const timeBadge = document.querySelector(".timeBadge");
  const dateTimeEl = document.getElementById("dateTime");
  if (!timeBadge && !dateTimeEl) return;

  function tick() {
    const now = new Date();
    const time = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: "Asia/Kathmandu",
    });
    const full = now.toLocaleString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Kathmandu",
    });
    if (timeBadge) timeBadge.textContent = time;
    if (dateTimeEl) dateTimeEl.textContent = full;
  }
  tick(); // Initial call to display the time immediately
  setInterval(tick, 1000); // Update every second
}

// Theme toogle
function setupThemeToggle() {
  const toogle = document.getElementById("toogleTheme");
  if (!toogle) return;

  toogle.addEventListener("click", () => {
    document.body.classList.toggle("dark-theme");
  });
}

// Story Card Builder
// wraps each card in a link to trek.html?id=<id> so clicking it opens
function buildStoryCards(tasks) {
  const a = document.createElement("a");
  a.href = `langtangTrek.html?id=${tasks.id}`;
  a.classList = "storyCardLink";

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
  a.classList = "itineraryCardLink";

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
function setupDialog() {
  const dialog = document.getElementById("newDestination");
  const button = document.getElementById("button");
  if (!dialog || !button) return;

  const ul = document.getElementById("ul");

  button.addEventListener("click", () => {
    ul.innerHTML = ""; // Clear previous list items
    tasks.forEach((task) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.textContent = task.title;
      a.href = `langtangTrek.html?id=${task.id}`;
      li.appendChild(a);
      ul.appendChild(li);
    });
    dialog.showModal();
  });

  // Close when clocking the backdrop outside the dialog content box
  dialog.addEventListener("click", (e) => {
    const rect = dialog.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left &&
      e.clientX >= rect.right &&
      e.clientY >= rect.top &&
      e.clientY >= rect.bottom;
    if (!inside) dialog.closest();
  });
}

// Trek detail page
async function renderTrekDetail() {
  const infoEl = document.getElementById("info");
  if (!infoEl) return;

  const param = new URLSearchParams(window.location.search);
  const id = params.get("id");

  if (!id) {
    infoEl.innerHTML = "<h1>No trek selected</h1><p>Go back and choose a trek.</p>";
    return;
  }

  try {
    const response = await fetch(`/api/data/${id}`);
    if (!response.ok) {
      infoEl.innerHTML = "<h1>Trek not found</h1><p>That trek route does not exist.</p>";
      return;
    }
    const trek = await response.json();

    infoEl.innerHTML = `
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
    infoEl.innerHTML = "<h1>Something went wrong</h1><p>Could not load this trek.</p>";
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
    const archiveStoryGrid = document.querySelector(".AllTravelStories .storyGrid");
    renderStoryGrid(archiveStoryGrid, data.destination)
  } catch (err) {
    console.error("Failed to load data", err);
  }
}

startClock();
setupThemeToggle();
renderTrekDetail();
getData();

// document.addEventListener("DOMContentLoaded", () => {
  // API endpoint from backend
  // fetch("/api/data")
  //   .then((res) => res.json())
  //   .then((data) => {
  //     console.log("Data from API", data);

      // const head = document.getElementById("header");
      // if (head) {
      //   head.innerHTML = data.name;
      // }

      // const slogan = document.createElement("div");
      // if (slogan) {
      //   slogan.id = "ourSlogan";
      //   slogan.textContent = data.slogan;
      //   head.appendChild(slogan);
      // }

      // const date = document.getElementById("dateTime");
      // date.textContent = `Nepal Time: ${data.datetime}`;

      // const dialog = document.getElementById("newDestination");
      // const button = document.getElementById("button");

      // button.addEventListener("click", () => {
      //   dialog.showModal();

      //   const ul = document.getElementById("ul");

      //   data.destination.forEach((task) => {
      //     const li = document.createElement("li");
      //     const a = document.createElement("a");

      //     a.textContent = task.title;
      //     a.href = `langtangTrek.html?id=${task.id}`;

      //     li.appendChild(a);
      //     ul.appendChild(li);
      //   });

      //   function closeAddDestination() {
      //     dialog.close();
      //   }
      //   dialog.addEventListener("click", function (event) {
      //     if (event.target === this) {
      //       closeAddDestination();
      //     }
      //   });

      //   data.destination.find((task) => {
      //     task.id == id;
      //   });
      //   console.log(id);

      // });
    // });
// });

// langtang trek

// import { tasks } from "../../app/myModule.js";
// console.log(tasks);




// async function getData() {
//   try {
//     const response = await fetch("api/data");
//     const data = await response.json();

//     console.log("Data from API", data);

//     // Click event "Plan a trip"
//     const dialog = document.getElementById("newDestination");
//     const button = document.getElementById("button");

//     if (button) {
//       button.addEventListener("click", () => {
//         dialog.showModal();
//         const ul = document.getElementById("ul");
//         data.destination.forEach((task) => {
//           const li = document.createElement("li");
//           const a = document.createElement("a");
//           a.textContent = task.title;
//           a.href = `langtangTrek.html?id=${task.id}`;
//           li.appendChild(a);
//           ul.appendChild(li);
//         });
//         });
//     }
    
//   } catch (err) {
//     console.error("Failed to load data", err);
//   }
// }
// getData();