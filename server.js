import express from "express";
import session from "express-session";
import bcrypt from "bcrypt";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const app = express();

// __dirname setup (ES module ke liye)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

app.use(
  session({
    secret: "mysecret",
    resave: false,
    saveUninitialized: false,
  })
);

// Users file
const dataFile = path.join(__dirname, "users.json");

// ================= HOME =================
app.get("/", (req, res) => {
  res.redirect("/login");
});

// ================= SIGNUP PAGE =================
app.get("/signup", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "signup.html"));
});

// ================= SIGNUP LOGIC =================
app.post("/signup", async (req, res) => {
  const username = req.body.username;
  const password = req.body.password;

  let users = [];

  // Agar file exist karti hai to read karo
  if (fs.existsSync(dataFile)) {
    users = JSON.parse(fs.readFileSync(dataFile));
  }

  // Check user already hai ya nahi
  const userExists = users.find((u) => u.username === username);
  if (userExists) {
    return res.send("User already exists");
  }

  // Password hash karo
  const hashedPassword = await bcrypt.hash(password, 10);

  // Save new user
  users.push({ username, password: hashedPassword });

  fs.writeFileSync(dataFile, JSON.stringify(users, null, 2));

  res.redirect("/login");
});

// ================= LOGIN PAGE =================
app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "login.html"));
});

// ================= LOGIN LOGIC =================
app.post("/login", async (req, res) => {
  const username = req.body.username;
  const password = req.body.password;

  if (!fs.existsSync(dataFile)) {
    return res.send("No users found");
  }

  const users = JSON.parse(fs.readFileSync(dataFile));

  const user = users.find((u) => u.username === username);

  if (!user) {
    return res.send("User not found");
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    return res.send("Wrong password");
  }

  // Session save
  req.session.user = username;

  res.redirect("/dashboard");
});

// ================= DASHBOARD =================
app.get("/dashboard", (req, res) => {
  if (!req.session.user) {
    return res.redirect("/login");
  }

  res.sendFile(path.join(__dirname, "views", "dashboard.html"));
});

// ================= LOGOUT =================
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login");
});

app.listen(3000)