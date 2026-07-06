// ===============================
// src/app.js
// ===============================

const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const reportRoutes = require("./routes/reportRoutes");
const commentRoutes = require("./routes/commentRoutes");
const categoryRoutes = require("./routes/categoryRoutes");

const app = express();

// ======================
// MIDDLEWARE
// ======================
app.use(cors());
app.use(express.json());

// ======================
// STATIC FOLDER
// ======================
app.use("/uploads", express.static("uploads"));

// ======================
// ROUTES
// ======================
app.use("/api/auth", authRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/categories", categoryRoutes);

// ======================
// TEST API
// ======================
app.get("/", (req, res) => {
  res.send("API Jalan 🚀");
});

// ======================
// ERROR HANDLER
// ======================
app.use((err, req, res, next) => {
  console.log(err.stack);

  res.status(500).json({
    message: "Terjadi kesalahan di server",
  });
});

module.exports = app;