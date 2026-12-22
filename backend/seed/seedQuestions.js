// Run with: npm run seed
// Also imported by config/db.js when booting the development in-memory fallback.
const mongoose = require("mongoose");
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

const LEGACY_CATEGORY_MAP = {
  General: "General Knowledge",
  Technology: "JavaScript",
  Science: "Science",
  History: "History",
};

const slugify = (name) =>
  name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

async function seedData() {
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

  const adminEmail = "admin@trivia.local";
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      username: "admin",
      email: adminEmail,
      password: "Admin@123",
      role: "admin",
    });
    console.log(`Admin created -> email: ${adminEmail} / password: Admin@123`);
  }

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
  console.log(`Seed complete: ${CATEGORY_NAMES.length} topics, ${migrated} questions added.`);
}

if (require.main === module) {
  require("dotenv").config();
  const connectDB = require("../config/db");
  connectDB()
    .then(() => seedData())
    .then(async () => {
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}

module.exports = { seedData };
