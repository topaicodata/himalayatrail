import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import { myDateTime, tasks, appName, slogan } from "./app/myModule.js";
import { DBconnect } from "./app/db.js";

const app = express();
const PORT = process.env.PORT || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Only connects if MONGO_URI is set — otherwise the app keeps using the
// in-memory `tasks` array from app/myModule.js.
await DBconnect();

app.use(cors());
app.use(express.json());

// Serve static files from the frontend directory
app.use(express.static(path.join(__dirname, "frontend")));

app.get("/api/data", (req, res) => {
  res.json({
    datetime: myDateTime(),
    destination: tasks,
    name: appName,
    tagline: slogan
  });
});

app.get("/api/data/:productID", (req, res) => {
  const { productID } = req.params;
  const trek = tasks.find((task) => task.id === Number(productID));
  if (!trek) return res.status(404).send("Trek route does not exist");
  res.json(trek);
});

app.use((req, res) => {
  res.status(404).send("<h1>Not found</h1>");
});


// app.get("/about", (req, res) => {
//   res.status(200).send("aboutPage");
// });


// req => middleware => res
// const { authorize } = require("./authorize.js");
// const { logger } = require("./logger.js");

// app.use([logger, authorize]);

// const fs = require("fs");
// const os = require("os");
// const path = require("path");

// const { fileURLToPath } = require("url");
// const { DBconnect } = require("./app/db.js");

// app.use(express.json());

// Setup static and middleware
// app.use(express.static("./Node.js"));
// app.use(express.urlencoded({ extended: true }));

// req => middleware => res

// DBconnect();

// app.get("/", (req, res) => {
//   res.send("Welcome to the Himalayatrail");
// });


  // const nepalTour = tasks.map((task) => {
  //   const { id, title, route } = task;
  //   return { id, title, route };
  // });
  // res.json({
  //   datetime: myDateTime(),
  //   task: tasks,
  //   nepalTour,
  // });


// app.get("/api/data/:productID/:reviewID", (req, res) => {
//   console.log(req.params);
//   res.send("HELLO WORLD");
// });

// app.get("/api/query", (req, res) => {
//   console.log(req.query);
//   const { search, limit } = req.query;
//   let listed = [...tasks];

//   if (search) {
//     listed = listed.filter((task) => {
//       return task.title.toLowerCase().startsWith(search.toLowerCase());
//     });
//   }
//   if (limit) {
//     listed = listed.slice(0, Number(limit));
//   }
//   if (listed.length < 1) {
//     return res.status(200).json({ success: true, data: ["product not found"] });
//   }
//   res.status(200).json(listed);

// });


//Create / Update files
// fs.appendFile('fileCreated.txt', 'Hello Content!', (err) => {
// if (err) throw err;
// console.log('Saved!');
// });

// //Replace file content
// fs.writeFile('fileCreated.txt', 'Hello Replaced Content!', (err) => {
//     if (err) throw err;
//     console.log('Replaced!');
// });

// //Rename file
// fs.rename('index.js', 'app.js', (err) => {
//     if (err) throw err;
//     console.log('Renamed!');
// });

// //Delete file
// fs.unlink('fileCreated.txt', (err) => {
//     if (err) throw err;
//     console.log('Deleted');
// });

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
