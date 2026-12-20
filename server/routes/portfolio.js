import express from "express";
import pool from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();

function parseJsonArray(val) {
  if (Array.isArray(val)) return val;
  if (!val) return [];
  try {
    return JSON.parse(val);
  } catch {
    return [];
  }
}

router.get("/portfolio", async (_req, res, next) => {
  try {
    const [[profileRows], [projectRows], [imageRows], [skillRows], [expRows], [eduRows], [certRows], [settingsRows]] =
      await Promise.all([
        pool.query("SELECT * FROM profile ORDER BY id ASC LIMIT 1"),
        pool.query(
          "SELECT * FROM projects WHERE is_published = 1 ORDER BY is_featured DESC, display_order ASC, id DESC"
        ),
        pool.query("SELECT * FROM project_images ORDER BY display_order ASC, id ASC"),
        pool.query("SELECT * FROM skills ORDER BY display_order ASC, id ASC"),
        pool.query("SELECT * FROM experiences ORDER BY is_current DESC, display_order ASC, id DESC"),
        pool.query("SELECT * FROM education ORDER BY display_order ASC, id DESC"),
        pool.query("SELECT * FROM certifications ORDER BY display_order ASC, id DESC"),
        pool.query("SELECT * FROM website_settings ORDER BY id ASC LIMIT 1"),
      ]);

    const imagesByProject = new Map();
    for (const img of imageRows) {
      if (!imagesByProject.has(img.project_id)) imagesByProject.set(img.project_id, []);
      imagesByProject.get(img.project_id).push(img);
    }

    const projects = projectRows.map((p) => ({
      ...p,
      tech_stack: parseJsonArray(p.tech_stack),
      screenshots: imagesByProject.get(p.id) || [],
    }));

    const experiences = expRows.map((e) => ({
      ...e,
      technologies: parseJsonArray(e.technologies),
    }));

    return res.json({
      profile: profileRows[0] || null,
      projects,
      skills: skillRows,
      experiences,
      education: eduRows,
      certifications: certRows,
      settings: settingsRows[0] || null,
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/admin/overview", requireAuth, requireRole("admin", "editor"), async (_req, res, next) => {
  try {
    const [[projCount], [skillCount], [expCount], [certCount], [msgCount], [unreadCount]] = await Promise.all([
      pool.query("SELECT COUNT(*) AS count FROM projects"),
      pool.query("SELECT COUNT(*) AS count FROM skills"),
      pool.query("SELECT COUNT(*) AS count FROM experiences"),
      pool.query("SELECT COUNT(*) AS count FROM certifications"),
      pool.query("SELECT COUNT(*) AS count FROM contact_messages"),
      pool.query("SELECT COUNT(*) AS count FROM contact_messages WHERE is_read = 0"),
    ]);

    return res.json({
      totalProjects: projCount[0].count,
      totalSkills: skillCount[0].count,
      totalExperiences: expCount[0].count,
      totalCertificates: certCount[0].count,
      totalMessages: msgCount[0].count,
      unreadMessages: unreadCount[0].count,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
