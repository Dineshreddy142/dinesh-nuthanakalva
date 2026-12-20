import express from "express";
import pool from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";
import { uploadFile } from "../config/storage.js";

const router = express.Router();

function makeSlug(title) {
  return (
    String(title || "project")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Date.now().toString(36)
  );
}

function parseTechStack(val) {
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

router.get("/", async (req, res, next) => {
  try {
    const includeAll = req.query.all === "1";
    const [projects] = await pool.query(
      includeAll
        ? "SELECT * FROM projects ORDER BY display_order ASC, id DESC"
        : "SELECT * FROM projects WHERE is_published = 1 ORDER BY is_featured DESC, display_order ASC, id DESC"
    );
    const [images] = await pool.query("SELECT * FROM project_images ORDER BY display_order ASC, id ASC");
    const byProject = new Map();
    for (const img of images) {
      if (!byProject.has(img.project_id)) byProject.set(img.project_id, []);
      byProject.get(img.project_id).push(img);
    }

    res.json(
      projects.map((p) => ({
        ...p,
        tech_stack: parseTechStack(p.tech_stack),
        screenshots: byProject.get(p.id) || [],
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  requireAuth,
  requireRole("admin", "editor"),
  uploadImage.fields([
    { name: "thumbnail", maxCount: 1 },
    { name: "screenshots", maxCount: 8 },
  ]),
  async (req, res, next) => {
    try {
      const {
        title,
        short_description,
        full_description,
        tech_stack,
        thumbnail_url,
        github_url,
        live_url,
        is_featured,
        is_published,
        display_order,
      } = req.body;

      if (!title || !short_description) {
        return res.status(400).json({ error: "Project title and short description are required" });
      }

      let finalThumb = thumbnail_url || "";
      if (req.files?.thumbnail?.[0]) {
        const uploaded = await uploadFile(req.files.thumbnail[0], "projects");
        finalThumb = uploaded.url;
      }

      const stack = parseTechStack(tech_stack);
      const [result] = await pool.query(
        `INSERT INTO projects
         (title, slug, short_description, full_description, tech_stack, thumbnail_url, github_url, live_url, is_featured, is_published, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          title.trim(),
          makeSlug(title),
          short_description.trim(),
          (full_description || short_description).trim(),
          JSON.stringify(stack),
          finalThumb,
          github_url || "",
          live_url || "",
          is_featured === true || is_featured === "true" || is_featured === "1" ? 1 : 0,
          is_published === false || is_published === "false" || is_published === "0" ? 0 : 1,
          Number(display_order || 0),
        ]
      );

      const projectId = result.insertId;
      if (req.files?.screenshots?.length) {
        for (let i = 0; i < req.files.screenshots.length; i++) {
          const shot = await uploadFile(req.files.screenshots[i], "projects/screenshots");
          await pool.query(
            "INSERT INTO project_images (project_id, image_url, display_order) VALUES (?, ?, ?)",
            [projectId, shot.url, i]
          );
        }
      }

      const [[created]] = await pool.query("SELECT * FROM projects WHERE id = ?", [projectId]);
      const [screenshots] = await pool.query("SELECT * FROM project_images WHERE project_id = ?", [projectId]);
      return res.status(201).json({ ...created, tech_stack: stack, screenshots });
    } catch (err) {
      return next(err);
    }
  }
);

router.put(
  "/:id",
  requireAuth,
  requireRole("admin", "editor"),
  uploadImage.fields([
    { name: "thumbnail", maxCount: 1 },
    { name: "screenshots", maxCount: 8 },
  ]),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const [[existing]] = await pool.query("SELECT * FROM projects WHERE id = ?", [id]);
      if (!existing) return res.status(404).json({ error: "Project not found" });

      const {
        title,
        short_description,
        full_description,
        tech_stack,
        thumbnail_url,
        github_url,
        live_url,
        is_featured,
        is_published,
        display_order,
      } = req.body;

      let finalThumb = thumbnail_url !== undefined ? thumbnail_url : existing.thumbnail_url;
      if (req.files?.thumbnail?.[0]) {
        const uploaded = await uploadFile(req.files.thumbnail[0], "projects");
        finalThumb = uploaded.url;
      }

      const stack = tech_stack !== undefined ? parseTechStack(tech_stack) : parseTechStack(existing.tech_stack);

      await pool.query(
        `UPDATE projects SET
          title = ?, short_description = ?, full_description = ?, tech_stack = ?,
          thumbnail_url = ?, github_url = ?, live_url = ?, is_featured = ?, is_published = ?, display_order = ?
         WHERE id = ?`,
        [
          (title ?? existing.title).trim(),
          (short_description ?? existing.short_description).trim(),
          (full_description ?? existing.full_description ?? "").trim(),
          JSON.stringify(stack),
          finalThumb,
          github_url !== undefined ? github_url : existing.github_url,
          live_url !== undefined ? live_url : existing.live_url,
          is_featured !== undefined
            ? is_featured === true || is_featured === "true" || is_featured === "1"
              ? 1
              : 0
            : existing.is_featured,
          is_published !== undefined
            ? is_published === true || is_published === "true" || is_published === "1"
              ? 1
              : 0
            : existing.is_published,
          display_order !== undefined ? Number(display_order) : existing.display_order,
          id,
        ]
      );

      if (req.files?.screenshots?.length) {
        for (let i = 0; i < req.files.screenshots.length; i++) {
          const shot = await uploadFile(req.files.screenshots[i], "projects/screenshots");
          await pool.query(
            "INSERT INTO project_images (project_id, image_url, display_order) VALUES (?, ?, ?)",
            [id, shot.url, i]
          );
        }
      }

      const [[updated]] = await pool.query("SELECT * FROM projects WHERE id = ?", [id]);
      const [screenshots] = await pool.query(
        "SELECT * FROM project_images WHERE project_id = ? ORDER BY display_order ASC, id ASC",
        [id]
      );
      return res.json({ ...updated, tech_stack: stack, screenshots });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete("/:id/screenshots/:imageId", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    await pool.query("DELETE FROM project_images WHERE id = ? AND project_id = ?", [
      req.params.imageId,
      req.params.id,
    ]);
    res.json({ message: "Screenshot removed" });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", requireAuth, requireRole("admin", "editor"), async (req, res, next) => {
  try {
    await pool.query("DELETE FROM projects WHERE id = ?", [req.params.id]);
    res.json({ message: "Project deleted" });
  } catch (err) {
    next(err);
  }
});

export default router;
