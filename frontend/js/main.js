// Network Request to the server
const params = new URLSearchParams(window.location.search);
const id = params.get("id");
console.log(id);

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

async function getData() {
  try {
    const response = await fetch("api/data");
    const data = await response.json();

    console.log("Data from API", data);

    // Click event "Plan a trip"
    const dialog = document.getElementById("newDestination");
    const button = document.getElementById("button");

    if (button) {
      button.addEventListener("click", () => {
        dialog.showModal();
        const ul = document.getElementById("ul");
        data.destination.forEach((task) => {
          const li = document.createElement("li");
          const a = document.createElement("a");
          a.textContent = task.title;
          a.href = `langtangTrek.html?id=${task.id}`;
          li.appendChild(a);
          ul.appendChild(li);
        });
        });
    }
    
  } catch (err) {
    console.error("Failed to load data", err);
  }
}
getData();