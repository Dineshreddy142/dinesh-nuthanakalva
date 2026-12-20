import express from "express";
import pool from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { uploadAsset } from "../middleware/upload.js";
import { uploadFile } from "../config/storage.js";

const router = express.Router();

function parseArr(val) {
  if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return val.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

/* ==================== SKILLS ==================== */
router.get("/skills", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM skills ORDER BY display_order ASC, id ASC");
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post("/skills", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    const { name, category, icon, proficiency, display_order } = req.body;
    if (!name) return res.status(400).json({ error: "Skill name is required" });
    const [result] = await pool.query(
      "INSERT INTO skills (name, category, icon, proficiency, display_order) VALUES (?, ?, ?, ?, ?)",
      [name.trim(), category || "General", icon || "Code2", Number(proficiency || 85), Number(display_order || 0)]
    );
    const [[row]] = await pool.query("SELECT * FROM skills WHERE id = ?", [result.insertId]);
    res.status(201).json(row);
  } catch (err) {
    next(err);
  }
});

router.put("/skills/:id", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    const { name, category, icon, proficiency, display_order } = req.body;
    if (!name) return res.status(400).json({ error: "Skill name is required" });
    await pool.query(
      "UPDATE skills SET name = ?, category = ?, icon = ?, proficiency = ?, display_order = ? WHERE id = ?",
      [name.trim(), category || "General", icon || "Code2", Number(proficiency || 85), Number(display_order || 0), req.params.id]
    );
    const [[row]] = await pool.query("SELECT * FROM skills WHERE id = ?", [req.params.id]);
    res.json(row);
  } catch (err) {
    next(err);
  }
});

router.delete("/skills/:id", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    await pool.query("DELETE FROM skills WHERE id = ?", [req.params.id]);
    res.json({ message: "Skill deleted" });
  } catch (err) {
    next(err);
  }
});

/* ==================== EXPERIENCES ==================== */
router.get("/experiences", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM experiences ORDER BY is_current DESC, display_order ASC, id DESC");
    res.json(rows.map((r) => ({ ...r, technologies: parseArr(r.technologies) })));
  } catch (err) {
    next(err);
  }
});

router.post("/experiences", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    const { position, organization, start_date, end_date, is_current, description, technologies, display_order } = req.body;
    if (!position || !organization || !start_date) {
      return res.status(400).json({ error: "Position, organization, and start date are required" });
    }
    const tech = parseArr(technologies);
    const [result] = await pool.query(
      `INSERT INTO experiences (position, organization, start_date, end_date, is_current, description, technologies, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        position.trim(),
        organization.trim(),
        start_date.trim(),
        is_current ? "Present" : end_date || "Present",
        is_current ? 1 : 0,
        description || "",
        JSON.stringify(tech),
        Number(display_order || 0),
      ]
    );
    const [[row]] = await pool.query("SELECT * FROM experiences WHERE id = ?", [result.insertId]);
    res.status(201).json({ ...row, technologies: tech });
  } catch (err) {
    next(err);
  }
});

router.put("/experiences/:id", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    const { position, organization, start_date, end_date, is_current, description, technologies, display_order } = req.body;
    if (!position || !organization || !start_date) {
      return res.status(400).json({ error: "Position, organization, and start date are required" });
    }
    const tech = parseArr(technologies);
    await pool.query(
      `UPDATE experiences SET position = ?, organization = ?, start_date = ?, end_date = ?, is_current = ?, description = ?, technologies = ?, display_order = ? WHERE id = ?`,
      [
        position.trim(),
        organization.trim(),
        start_date.trim(),
        is_current ? "Present" : end_date || "Present",
        is_current ? 1 : 0,
        description || "",
        JSON.stringify(tech),
        Number(display_order || 0),
        req.params.id,
      ]
    );
    const [[row]] = await pool.query("SELECT * FROM experiences WHERE id = ?", [req.params.id]);
    res.json({ ...row, technologies: tech });
  } catch (err) {
    next(err);
  }
});

router.delete("/experiences/:id", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    await pool.query("DELETE FROM experiences WHERE id = ?", [req.params.id]);
    res.json({ message: "Experience deleted" });
  } catch (err) {
    next(err);
  }
});

/* ==================== EDUCATION ==================== */
router.get("/education", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM education ORDER BY display_order ASC, id DESC");
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post("/education", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    const { degree, institution, field_of_study, start_year, end_year, grade, description, display_order } = req.body;
    if (!degree || !institution || !start_year || !end_year) {
      return res.status(400).json({ error: "Degree, institution, start year, and end year are required" });
    }
    const [result] = await pool.query(
      `INSERT INTO education (degree, institution, field_of_study, start_year, end_year, grade, description, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [degree.trim(), institution.trim(), field_of_study || "", start_year, end_year, grade || "", description || "", Number(display_order || 0)]
    );
    const [[row]] = await pool.query("SELECT * FROM education WHERE id = ?", [result.insertId]);
    res.status(201).json(row);
  } catch (err) {
    next(err);
  }
});

router.put("/education/:id", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    const { degree, institution, field_of_study, start_year, end_year, grade, description, display_order } = req.body;
    await pool.query(
      `UPDATE education SET degree = ?, institution = ?, field_of_study = ?, start_year = ?, end_year = ?, grade = ?, description = ?, display_order = ? WHERE id = ?`,
      [degree.trim(), institution.trim(), field_of_study || "", start_year, end_year, grade || "", description || "", Number(display_order || 0), req.params.id]
    );
    const [[row]] = await pool.query("SELECT * FROM education WHERE id = ?", [req.params.id]);
    res.json(row);
  } catch (err) {
    next(err);
  }
});

router.delete("/education/:id", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    await pool.query("DELETE FROM education WHERE id = ?", [req.params.id]);
    res.json({ message: "Education deleted" });
  } catch (err) {
    next(err);
  }
});

/* ==================== CERTIFICATIONS ==================== */
router.get("/certifications", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM certifications ORDER BY display_order ASC, id DESC");
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post("/certifications", requireAuth, requireRole("admin", "editor"), uploadAsset.single("file"), async (req, res, next) => {
  try {
    const { name, organization, issue_date, credential_id, credential_url, file_url, display_order } = req.body;
    if (!name || !organization || !issue_date) {
      return res.status(400).json({ error: "Certification name, organization, and issue date are required" });
    }
    let finalUrl = file_url || "";
    let fileType = finalUrl.toLowerCase().endsWith(".pdf") ? "pdf" : "image";
    if (req.file) {
      const uploaded = await uploadFile(req.file, "certifications");
      finalUrl = uploaded.url;
      fileType = uploaded.fileType;
    }
    const [result] = await pool.query(
      `INSERT INTO certifications (name, organization, issue_date, credential_id, credential_url, file_url, file_type, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name.trim(), organization.trim(), issue_date.trim(), credential_id || "", credential_url || "", finalUrl, fileType, Number(display_order || 0)]
    );
    const [[row]] = await pool.query("SELECT * FROM certifications WHERE id = ?", [result.insertId]);
    res.status(201).json(row);
  } catch (err) {
    next(err);
  }
});

router.put("/certifications/:id", requireAuth, requireRole("admin", "editor"), uploadAsset.single("file"), async (req, res, next) => {
  try {
    const [[existing]] = await pool.query("SELECT * FROM certifications WHERE id = ?", [req.params.id]);
    if (!existing) return res.status(404).json({ error: "Certification not found" });

    const { name, organization, issue_date, credential_id, credential_url, file_url, display_order } = req.body;
    let finalUrl = file_url !== undefined ? file_url : existing.file_url;
    let fileType = existing.file_type;
    if (req.file) {
      const uploaded = await uploadFile(req.file, "certifications");
      finalUrl = uploaded.url;
      fileType = uploaded.fileType;
    }

    await pool.query(
      `UPDATE certifications SET name = ?, organization = ?, issue_date = ?, credential_id = ?, credential_url = ?, file_url = ?, file_type = ?, display_order = ? WHERE id = ?`,
      [
        (name ?? existing.name).trim(),
        (organization ?? existing.organization).trim(),
        (issue_date ?? existing.issue_date).trim(),
        credential_id ?? existing.credential_id,
        credential_url ?? existing.credential_url,
        finalUrl,
        fileType,
        display_order !== undefined ? Number(display_order) : existing.display_order,
        req.params.id,
      ]
    );
    const [[row]] = await pool.query("SELECT * FROM certifications WHERE id = ?", [req.params.id]);
    res.json(row);
  } catch (err) {
    next(err);
  }
});

router.delete("/certifications/:id", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    await pool.query("DELETE FROM certifications WHERE id = ?", [req.params.id]);
    res.json({ message: "Certification deleted" });
  } catch (err) {
    next(err);
  }
});

/* ==================== CONTACT MESSAGES ==================== */
router.post("/contact", async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: "Name, email, subject, and message are required" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address" });
    }
    const [result] = await pool.query(
      "INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)",
      [name.trim(), email.trim(), subject.trim(), message.trim()]
    );
    res.status(201).json({ id: result.insertId, message: "Message sent successfully!" });
  } catch (err) {
    next(err);
  }
});

router.get("/messages", requireAuth, requireRole("admin", "editor"), async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM contact_messages ORDER BY is_read ASC, created_at DESC");
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.patch("/messages/:id/read", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    const isRead = req.body.is_read ? 1 : 0;
    await pool.query("UPDATE contact_messages SET is_read = ? WHERE id = ?", [isRead, req.params.id]);
    const [[row]] = await pool.query("SELECT * FROM contact_messages WHERE id = ?", [req.params.id]);
    res.json(row);
  } catch (err) {
    next(err);
  }
});

router.delete("/messages/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    await pool.query("DELETE FROM contact_messages WHERE id = ?", [req.params.id]);
    res.json({ message: "Message deleted" });
  } catch (err) {
    next(err);
  }
});

/* ==================== WEBSITE SETTINGS ==================== */
router.get("/settings", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM website_settings ORDER BY id ASC LIMIT 1");
    res.json(rows[0] || null);
  } catch (err) {
    next(err);
  }
});

router.put("/settings", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const {
      site_title,
      site_description,
      brand_name,
      contact_email,
      contact_location,
      github_url,
      linkedin_url,
      youtube_url,
      x_url,
      instagram_url,
      default_theme,
      accent_color,
    } = req.body;

    const [existing] = await pool.query("SELECT id FROM website_settings ORDER BY id ASC LIMIT 1");
    if (existing.length === 0) {
      const [result] = await pool.query(
        `INSERT INTO website_settings (site_title, site_description, brand_name, contact_email, contact_location, github_url, linkedin_url, youtube_url, x_url, instagram_url, default_theme, accent_color)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [site_title, site_description, brand_name, contact_email, contact_location, github_url, linkedin_url, youtube_url, x_url, instagram_url, default_theme || "dark", accent_color || "#8b5cf6"]
      );
      const [[row]] = await pool.query("SELECT * FROM website_settings WHERE id = ?", [result.insertId]);
      return res.json(row);
    }

    await pool.query(
      `UPDATE website_settings SET
        site_title = ?, site_description = ?, brand_name = ?, contact_email = ?, contact_location = ?,
        github_url = ?, linkedin_url = ?, youtube_url = ?, x_url = ?, instagram_url = ?, default_theme = ?, accent_color = ?
       WHERE id = ?`,
      [
        site_title,
        site_description,
        brand_name,
        contact_email,
        contact_location,
        github_url,
        linkedin_url,
        youtube_url,
        x_url,
        instagram_url,
        default_theme || "dark",
        accent_color || "#8b5cf6",
        existing[0].id,
      ]
    );
    const [[row]] = await pool.query("SELECT * FROM website_settings WHERE id = ?", [existing[0].id]);
    return res.json(row);
  } catch (err) {
    return next(err);
  }
});

export default router;
