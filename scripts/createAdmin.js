// scripts/createAdmin.js
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("../models/User");
require("dotenv").config();

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const hashedPassword = await bcrypt.hash("admin123", 10); // Change password!

    const admin = await User.create({
      fullName: "Admin User",
      email: "admin@wekolab.com", // Change email!
      password: hashedPassword,
      role: "admin",
      isActive: true
    });

    console.log("✅ Admin created:", admin.email);
    console.log("Password: admin123 (Please change after first login)");
    
    process.exit(0);
  } catch (err) {
    console.error("Error creating admin:", err);
    process.exit(1);
  }
}

createAdmin();