import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// ---------- DB CONNECT ----------
await mongoose.connect(process.env.MONGO_URI);
console.log("✅ MongoDB connected");

// ---------- SCHEMAS ----------
const UserSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    name: String,
    username: { type: String, unique: true, index: true },
    passwordHash: String,
    role: { type: String, default: "member" },
    module: { type: String, default: "General" }
  },
  { timestamps: true }
);

const TaskSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    title: String,
    priority: String,
    module: String,
    assigneeId: String,
    status: String,
    creatorId: String,
    createdAt: String
  },
  { timestamps: true }
);

const FeedSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    userId: String,
    userName: String,
    module: String,
    content: String,
    progress: Number,
    blockers: String,
    creatorId: String,
    timestamp: String
  },
  { timestamps: true }
);

const MilestoneSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    title: String,
    date: String,
    progress: Number,
    description: String,
    creatorId: String
  },
  { timestamps: true }
);

const DocSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    title: String,
    url: String,
    creatorId: String
  },
  { timestamps: true }
);

const MeetingSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, index: true },
    title: String,
    date: String,
    notes: String,
    creatorId: String
  },
  { timestamps: true }
);

const User = mongoose.model("User", UserSchema);
const Task = mongoose.model("Task", TaskSchema);
const Feed = mongoose.model("Feed", FeedSchema);
const Milestone = mongoose.model("Milestone", MilestoneSchema);
const Doc = mongoose.model("Doc", DocSchema);
const Meeting = mongoose.model("Meeting", MeetingSchema);

// ---------- SEED DEFAULT LEAD ----------
async function seedAdmin() {
  const exists = await User.findOne({ username: "manikandan" });
  if (exists) return;

  const passwordHash = await bcrypt.hash("admin123", 10);
  await User.create({
    id: "admin-001",
    name: "Manikandan",
    username: "manikandan",
    passwordHash,
    role: "lead",
    module: "Management"
  });
  console.log("✅ Seeded default lead: manikandan / admin123");
}
await seedAdmin();

// ---------- AUTH (simple, no JWT yet) ----------
app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ error: "Missing fields" });

    const user = await User.findOne({ username });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    // return user data (no passwordHash)
    return res.json({
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
      module: user.module
    });
  } catch (e) {
    return res.status(500).json({ error: "Server error" });
  }
});

// ---------- GET ALL (for initial load) ----------
app.get("/api/db", async (req, res) => {
  const [users, tasks, feed, milestones, docs, meetings] = await Promise.all([
    User.find({}, { _id: 0, passwordHash: 0 }).lean(),
    Task.find({}, { _id: 0 }).lean(),
    Feed.find({}, { _id: 0 }).lean(),
    Milestone.find({}, { _id: 0 }).lean(),
    Doc.find({}, { _id: 0 }).lean(),
    Meeting.find({}, { _id: 0 }).lean()
  ]);

  res.json({ users, tasks, feed, milestones, docs, meetings });
});

// ---------- USERS ----------
app.post("/api/users", async (req, res) => {
  const { name, username, password, role, module } = req.body || {};
  if (!name || !username || !password) return res.status(400).json({ error: "Missing fields" });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    id: "U-" + nanoid(5).toUpperCase(),
    name,
    username,
    passwordHash,
    role: role || "member",
    module: module || "General"
  });

  res.json({ id: user.id, name: user.name, username: user.username, role: user.role, module: user.module });
});

app.delete("/api/users/:id", async (req, res) => {
  await User.deleteOne({ id: req.params.id });
  res.json({ ok: true });
});

// ---------- TASKS ----------
app.post("/api/tasks", async (req, res) => {
  const t = req.body || {};
  const task = await Task.create({
    id: "T-" + nanoid(5).toUpperCase(),
    title: t.title,
    priority: t.priority,
    module: t.module,
    assigneeId: t.assigneeId,
    status: t.status || "todo",
    creatorId: t.creatorId,
    createdAt: new Date().toISOString()
  });
  res.json(task);
});

app.patch("/api/tasks/:id", async (req, res) => {
  const updated = await Task.findOneAndUpdate({ id: req.params.id }, { $set: req.body }, { new: true });
  res.json(updated);
});

app.delete("/api/tasks/:id", async (req, res) => {
  await Task.deleteOne({ id: req.params.id });
  res.json({ ok: true });
});

// ---------- FEED ----------
app.post("/api/feed", async (req, res) => {
  const f = req.body || {};
  const item = await Feed.create({
    id: "F-" + Date.now(),
    userId: f.userId,
    userName: f.userName,
    module: f.module,
    content: f.content,
    progress: Number(f.progress || 0),
    blockers: f.blockers || "",
    creatorId: f.creatorId,
    timestamp: new Date().toISOString()
  });
  res.json(item);
});

app.delete("/api/feed/:id", async (req, res) => {
  await Feed.deleteOne({ id: req.params.id });
  res.json({ ok: true });
});

// ---------- MILESTONES ----------
app.post("/api/milestones", async (req, res) => {
  const m = req.body || {};
  const item = await Milestone.create({
    id: "M-" + Date.now(),
    title: m.title,
    date: m.date,
    progress: Number(m.progress || 0),
    description: m.description,
    creatorId: m.creatorId
  });
  res.json(item);
});

app.patch("/api/milestones/:id", async (req, res) => {
  const updated = await Milestone.findOneAndUpdate({ id: req.params.id }, { $set: req.body }, { new: true });
  res.json(updated);
});

app.delete("/api/milestones/:id", async (req, res) => {
  await Milestone.deleteOne({ id: req.params.id });
  res.json({ ok: true });
});

// ---------- DOCS ----------
app.post("/api/docs", async (req, res) => {
  const d = req.body || {};
  const item = await Doc.create({
    id: "D-" + Date.now(),
    title: d.title,
    url: d.url,
    creatorId: d.creatorId
  });
  res.json(item);
});

app.delete("/api/docs/:id", async (req, res) => {
  await Doc.deleteOne({ id: req.params.id });
  res.json({ ok: true });
});

// ---------- MEETINGS ----------
app.post("/api/meetings", async (req, res) => {
  const m = req.body || {};
  const item = await Meeting.create({
    id: "MT-" + Date.now(),
    title: m.title,
    date: m.date,
    notes: m.notes,
    creatorId: m.creatorId
  });
  res.json(item);
});

app.delete("/api/meetings/:id", async (req, res) => {
  await Meeting.deleteOne({ id: req.params.id });
  res.json({ ok: true });
});

// ---------- SERVE FRONTEND ----------
app.use(express.static("../public"));

app.listen(process.env.PORT || 5050, () => {
  console.log(`🚀 Server running on http://localhost:${process.env.PORT || 5050}`);
});