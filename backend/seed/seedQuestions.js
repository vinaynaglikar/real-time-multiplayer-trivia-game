// Run with: npm run seed
// Populates categories, migrates the original in-memory questions.json into
// MongoDB, and creates a default admin account so the admin dashboard has
// somewhere to log in immediately after setup.
require("dotenv").config();
const path = require("path");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Category = require("../models/Category");
const Question = require("../models/Question");
const User = require("../models/User");
const legacyQuestions = require("./legacyQuestions.json");

const CATEGORY_NAMES = [
  "Java",
  "Python",
  "JavaScript",
  "C Programming",
  "HTML & CSS",
  "Sports",
  "Movies",
  "Science",
  "History",
  "General Knowledge",
];

// Maps the old flat category strings from questions.json onto the new,
// richer category list so none of the original questions are lost.
const LEGACY_CATEGORY_MAP = {
  General: "General Knowledge",
  Technology: "JavaScript",
  Science: "Science",
  History: "History",
};

const slugify = (name) =>
  name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const seed = async () => {
  await connectDB();

  console.log("Seeding categories...");
  const categoryDocs = {};
  for (const name of CATEGORY_NAMES) {
    const slug = slugify(name);
    const category = await Category.findOneAndUpdate(
      { slug },
      { name, slug },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    categoryDocs[name] = category;
  }

  console.log("Creating default admin account (if missing)...");
  const adminEmail = "admin@trivia.local";
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      username: "admin",
      email: adminEmail,
      password: "Admin@123", // change this immediately after first login
      role: "admin",
    });
    console.log(`Admin created -> email: ${adminEmail} / password: Admin@123 (CHANGE THIS)`);
  } else {
    console.log("Admin account already exists, skipping.");
  }

  console.log("Migrating legacy questions.json...");
  let migrated = 0;
  for (const q of legacyQuestions) {
    const mappedCategoryName = LEGACY_CATEGORY_MAP[q.category] || "General Knowledge";
    const category = categoryDocs[mappedCategoryName];
    const difficulty = (q.difficulty || "medium").toLowerCase();

    const exists = await Question.findOne({ text: q.question, category: category._id });
    if (exists) continue;

    await Question.create({
      category: category._id,
      text: q.question,
      options: q.options,
      correctAnswerIndex: q.correctAnswer,
      difficulty: ["easy", "medium", "hard"].includes(difficulty) ? difficulty : "medium",
    });
    migrated++;
  }
  console.log(`Migrated ${migrated} legacy questions.`);

  console.log("Seeding complete.");
  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
