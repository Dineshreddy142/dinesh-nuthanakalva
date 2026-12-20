import express from "express";
import pool from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { uploadAsset, uploadImage } from "../middleware/upload.js";
import { uploadFile } from "../config/storage.js";

const router = express.Router();

router.get("/", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM profile ORDER BY id ASC LIMIT 1");
    res.json(rows[0] || null);
  } catch (err) {
    next(err);
  }
});

router.put("/", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const {
      greeting,
      full_name,
      highlight_name,
      headline,
      intro,
      about_text,
      career_interests,
      technical_interests,
      education_summary,
      location,
      email,
      availability_status,
      cgpa,
      internship_count,
    } = req.body;

    if (!full_name || !headline) {
      return res.status(400).json({ error: "Full name and headline are required" });
    }

    const [existing] = await pool.query("SELECT id FROM profile ORDER BY id ASC LIMIT 1");
    if (existing.length === 0) {
      const [result] = await pool.query(
        `INSERT INTO profile
         (greeting, full_name, highlight_name, headline, intro, about_text, career_interests, technical_interests, education_summary, location, email, availability_status, cgpa, internship_count)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          greeting || "Hello, I'm",
          full_name,
          highlight_name || "",
          headline,
          intro || "",
          about_text || "",
          career_interests || "",
          technical_interests || "",
          education_summary || "",
          location || "",
          email || "",
          availability_status || "Open to Opportunities",
          cgpa || "",
          Number(internship_count || 0),
        ]
      );
      const [rows] = await pool.query("SELECT * FROM profile WHERE id = ?", [result.insertId]);
      return res.json(rows[0]);
    }

    await pool.query(
      `UPDATE profile SET
        greeting = ?, full_name = ?, highlight_name = ?, headline = ?, intro = ?,
        about_text = ?, career_interests = ?, technical_interests = ?, education_summary = ?,
        location = ?, email = ?, availability_status = ?, cgpa = ?, internship_count = ?
       WHERE id = ?`,
      [
        greeting || "Hello, I'm",
        full_name,
        highlight_name || "",
        headline,
        intro || "",
        about_text || "",
        career_interests || "",
        technical_interests || "",
        education_summary || "",
        location || "",
        email || "",
        availability_status || "Open to Opportunities",
        cgpa || "",
        Number(internship_count || 0),
        existing[0].id,
      ]
    );

    const [rows] = await pool.query("SELECT * FROM profile WHERE id = ?", [existing[0].id]);
    return res.json(rows[0]);
  } catch (err) {
    return next(err);
  }
});

router.post("/avatar", requireAuth, requireRole("admin"), uploadImage.single("avatar"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Avatar image is required" });
    const uploaded = await uploadFile(req.file, "avatars");
    const [existing] = await pool.query("SELECT id FROM profile ORDER BY id ASC LIMIT 1");
    if (existing[0]) {
      await pool.query("UPDATE profile SET avatar_url = ? WHERE id = ?", [uploaded.url, existing[0].id]);
    }
    return res.json({ avatar_url: uploaded.url });
  } catch (err) {
    return next(err);
  }
});

router.post("/resume", requireAuth, requireRole("admin"), uploadAsset.single("resume"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Resume PDF is required" });
    const uploaded = await uploadFile(req.file, "resumes");
    const [existing] = await pool.query("SELECT id FROM profile ORDER BY id ASC LIMIT 1");
    if (existing[0]) {
      await pool.query("UPDATE profile SET resume_url = ?, resume_filename = ? WHERE id = ?", [
        uploaded.url,
        uploaded.originalName,
        existing[0].id,
      ]);
    }
    return res.json({ resume_url: uploaded.url, resume_filename: uploaded.originalName });
  } catch (err) {
    return next(err);
  }
});

export default router;
