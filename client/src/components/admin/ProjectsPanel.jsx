import { useEffect, useState } from "react";
import { Eye, EyeOff, Pencil, Plus, Star, Trash2, Upload } from "lucide-react";
import api, { resolveAssetUrl } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import ConfirmDialog from "../ConfirmDialog";

const EMPTY_FORM = {
  title: "",
  short_description: "",
  full_description: "",
  tech_stack: "",
  thumbnail_url: "",
  github_url: "",
  live_url: "",
  is_featured: false,
  is_published: true,
  display_order: 0,
};

export default function ProjectsPanel({ onChanged }) {
  const { showToast } = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [thumbFile, setThumbFile] = useState(null);
  const [screenshotFiles, setScreenshotFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  async function loadProjects() {
    setLoading(true);
    try {
      const res = await api.get("/projects?all=1");
      setProjects(res.data);
    } catch {
      showToast("Failed to load projects", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  function startEdit(p) {
    setEditingId(p.id);
    setForm({
      title: p.title || "",
      short_description: p.short_description || "",
      full_description: p.full_description || "",
      tech_stack: (p.tech_stack || []).join(", "),
      thumbnail_url: p.thumbnail_url || "",
      github_url: p.github_url || "",
      live_url: p.live_url || "",
      is_featured: Boolean(p.is_featured),
      is_published: Boolean(p.is_published),
      display_order: p.display_order ?? 0,
    });
    setThumbFile(null);
    setScreenshotFiles([]);
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setThumbFile(null);
    setScreenshotFiles([]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (thumbFile) fd.append("thumbnail", thumbFile);
      for (const file of screenshotFiles) fd.append("screenshots", file);

      if (editingId) {
        await api.put(`/projects/${editingId}`, fd);
        showToast("Project updated!");
      } else {
        await api.post("/projects", fd);
        showToast("Project created!");
      }
      resetForm();
      await loadProjects();
      onChanged?.();
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to save project", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleFlag(project, field) {
    try {
      await api.put(`/projects/${project.id}`, { [field]: !project[field] });
      await loadProjects();
      onChanged?.();
    } catch {
      showToast("Failed to update project", "error");
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    try {
      await api.delete(`/projects/${confirmDelete.id}`);
      showToast("Project deleted");
      setConfirmDelete(null);
      await loadProjects();
      onChanged?.();
    } catch {
      showToast("Failed to delete project", "error");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Form */}
      <form onSubmit={handleSubmit} className="bento-glass space-y-3.5 rounded-2xl p-5 xl:col-span-5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">{editingId ? "Edit Project" : "Add New Project"}</h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-violet-300 hover:underline">
              Cancel Edit
            </button>
          )}
        </div>

        <input
          required
          placeholder="Project Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="w-full rounded-xl border border-violet-500/25 bg-[#090717] px-3.5 py-2 text-sm outline-none focus:border-purple-400"
        />

        <textarea
          required
          rows={2}
          placeholder="Short Description"
          value={form.short_description}
          onChange={(e) => setForm({ ...form, short_description: e.target.value })}
          className="w-full rounded-xl border border-violet-500/25 bg-[#090717] px-3.5 py-2 text-sm outline-none focus:border-purple-400"
        />

        <textarea
          rows={3}
          placeholder="Full Description"
          value={form.full_description}
          onChange={(e) => setForm({ ...form, full_description: e.target.value })}
          className="w-full rounded-xl border border-violet-500/25 bg-[#090717] px-3.5 py-2 text-sm outline-none focus:border-purple-400"
        />

        <input
          placeholder="Tech Stack (comma-separated, e.g. React, Node.js, MySQL)"
          value={form.tech_stack}
          onChange={(e) => setForm({ ...form, tech_stack: e.target.value })}
          className="w-full rounded-xl border border-violet-500/25 bg-[#090717] px-3.5 py-2 text-sm outline-none focus:border-purple-400"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            placeholder="GitHub Repo URL"
            value={form.github_url}
            onChange={(e) => setForm({ ...form, github_url: e.target.value })}
            className="w-full rounded-xl border border-violet-500/25 bg-[#090717] px-3.5 py-2 text-sm outline-none focus:border-purple-400"
          />
          <input
            placeholder="Live Demo URL"
            value={form.live_url}
            onChange={(e) => setForm({ ...form, live_url: e.target.value })}
            className="w-full rounded-xl border border-violet-500/25 bg-[#090717] px-3.5 py-2 text-sm outline-none focus:border-purple-400"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-violet-500/35 p-2.5 text-slate-300 hover:bg-violet-500/10">
            <Upload className="h-4 w-4 text-violet-400" />
            <span className="truncate">{thumbFile ? thumbFile.name : "Upload Thumbnail"}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setThumbFile(e.target.files?.[0] || null)} />
          </label>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-violet-500/35 p-2.5 text-slate-300 hover:bg-violet-500/10">
            <Upload className="h-4 w-4 text-violet-400" />
            <span className="truncate">
              {screenshotFiles.length ? `${screenshotFiles.length} screenshots` : "Upload Screenshots"}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => setScreenshotFiles(Array.from(e.target.files || []))}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
            />
            Featured
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
            />
            Published
          </label>
          <label className="flex items-center gap-2">
            Order:
            <input
              type="number"
              value={form.display_order}
              onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })}
              className="w-16 rounded-lg border border-violet-500/25 bg-[#090717] px-2 py-1 text-xs"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-violet-600 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Plus className="h-4 w-4" /> {saving ? "Saving..." : editingId ? "Update Project" : "Create Project"}
        </button>
      </form>

      {/* List */}
      <div className="space-y-3 xl:col-span-7">
        {loading ? (
          <p className="text-sm text-slate-400">Loading projects...</p>
        ) : projects.length === 0 ? (
          <p className="text-sm text-slate-400">No projects yet.</p>
        ) : (
          projects.map((p) => (
            <div key={p.id} className="bento-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
              <div className="flex items-center gap-3">
                {p.thumbnail_url ? (
                  <img src={resolveAssetUrl(p.thumbnail_url)} alt={p.title} className="h-14 w-20 rounded-lg object-cover" />
                ) : (
                  <div className="grid h-14 w-20 place-items-center rounded-lg bg-violet-950/60 text-xs text-violet-300">
                    No Image
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="text-sm">{p.title}</strong>
                    <span className="text-[11px] text-slate-400">#{p.display_order}</span>
                  </div>
                  <p className="line-clamp-1 text-xs text-slate-400">{p.short_description}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {(p.tech_stack || []).map((t) => (
                      <span key={t} className="rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] text-violet-200">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => toggleFlag(p, "is_featured")}
                  title="Toggle Featured"
                  className={`rounded-lg p-2 ${p.is_featured ? "bg-amber-500/20 text-amber-300" : "bg-white/5 text-slate-400"}`}
                >
                  <Star className="h-4 w-4" />
                </button>
                <button
                  onClick={() => toggleFlag(p, "is_published")}
                  title="Toggle Publish"
                  className={`rounded-lg p-2 ${p.is_published ? "bg-emerald-500/20 text-emerald-300" : "bg-white/5 text-slate-400"}`}
                >
                  {p.is_published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <button onClick={() => startEdit(p)} className="rounded-lg bg-white/5 p-2 text-violet-300 hover:bg-violet-500/20">
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setConfirmDelete(p)}
                  className="rounded-lg bg-red-500/15 p-2 text-red-300 hover:bg-red-500/25"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Project"
        message={`Delete "${confirmDelete?.title}" permanently?`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
