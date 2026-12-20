import { useEffect, useState } from "react";
import { Check, FileText, Mail, MailOpen, Pencil, Plus, Trash2, Upload } from "lucide-react";
import api, { resolveAssetUrl } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import ConfirmDialog from "../ConfirmDialog";

const inputCls =
  "w-full rounded-xl border border-violet-500/25 bg-[#090717] px-3.5 py-2 text-sm outline-none focus:border-purple-400";

/* ==================== 1. PROFILE & RESUME PANEL ==================== */
export function ProfilePanel({ onChanged }) {
  const { showToast } = useToast();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/profile").then((res) => setForm(res.data || {}));
  }, []);

  if (!form) return <p className="text-sm text-slate-400">Loading profile...</p>;

  async function saveProfile(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put("/profile", form);
      setForm(res.data);
      showToast("Profile updated!");
      onChanged?.();
    } catch (err) {
      showToast(err.response?.data?.error || "Update failed", "error");
    } finally {
      setSaving(false);
    }
  }

  async function uploadAvatar(file) {
    if (!file) return;
    const fd = new FormData();
    fd.append("avatar", file);
    try {
      const res = await api.post("/profile/avatar", fd);
      setForm((f) => ({ ...f, avatar_url: res.data.avatar_url }));
      showToast("Profile photo updated!");
    } catch (err) {
      showToast(err.response?.data?.error || "Photo upload failed", "error");
    }
  }

  async function uploadResume(file) {
    if (!file) return;
    const fd = new FormData();
    fd.append("resume", file);
    try {
      const res = await api.post("/profile/resume", fd);
      setForm((f) => ({ ...f, resume_url: res.data.resume_url, resume_filename: res.data.resume_filename }));
      showToast("Resume PDF updated!");
    } catch (err) {
      showToast(err.response?.data?.error || "Resume upload failed", "error");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form onSubmit={saveProfile} className="bento-glass space-y-3 rounded-2xl p-5 lg:col-span-8">
        <h3 className="text-base font-bold">Profile Details</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input className={inputCls} placeholder="Greeting" value={form.greeting || ""} onChange={(e) => setForm({ ...form, greeting: e.target.value })} />
          <input className={inputCls} required placeholder="Full Name" value={form.full_name || ""} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <input className={inputCls} placeholder="Highlight Word (e.g. Reddy)" value={form.highlight_name || ""} onChange={(e) => setForm({ ...form, highlight_name: e.target.value })} />
        </div>
        <input className={inputCls} required placeholder="Headline" value={form.headline || ""} onChange={(e) => setForm({ ...form, headline: e.target.value })} />
        <textarea className={inputCls} rows={2} placeholder="Hero Intro" value={form.intro || ""} onChange={(e) => setForm({ ...form, intro: e.target.value })} />
        <textarea className={inputCls} rows={3} placeholder="About Me" value={form.about_text || ""} onChange={(e) => setForm({ ...form, about_text: e.target.value })} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input className={inputCls} placeholder="Career Interests" value={form.career_interests || ""} onChange={(e) => setForm({ ...form, career_interests: e.target.value })} />
          <input className={inputCls} placeholder="Technical Interests" value={form.technical_interests || ""} onChange={(e) => setForm({ ...form, technical_interests: e.target.value })} />
          <input className={inputCls} placeholder="Education Summary" value={form.education_summary || ""} onChange={(e) => setForm({ ...form, education_summary: e.target.value })} />
          <input className={inputCls} placeholder="Location" value={form.location || ""} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          <input className={inputCls} placeholder="Email" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className={inputCls} placeholder="Availability Status" value={form.availability_status || ""} onChange={(e) => setForm({ ...form, availability_status: e.target.value })} />
          <input className={inputCls} placeholder="CGPA (e.g. 7-8)" value={form.cgpa || ""} onChange={(e) => setForm({ ...form, cgpa: e.target.value })} />
          <input className={inputCls} type="number" placeholder="Internships" value={form.internship_count ?? 1} onChange={(e) => setForm({ ...form, internship_count: Number(e.target.value) })} />
        </div>
        <button type="submit" disabled={saving} className="rounded-full bg-gradient-to-r from-purple-500 to-violet-600 px-6 py-2 text-sm font-semibold text-white">
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>

      <div className="space-y-5 lg:col-span-4">
        <div className="bento-glass rounded-2xl p-5">
          <h3 className="mb-3 text-base font-bold">Profile Photograph</h3>
          <img src={resolveAssetUrl(form.avatar_url) || "/dinesh.png"} alt="Avatar" className="mb-3 h-48 w-full rounded-xl object-cover object-top" />
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full border border-violet-500/35 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/15">
            <Upload className="h-4 w-4" /> Upload New Photo
            <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadAvatar(e.target.files?.[0])} />
          </label>
        </div>

        <div className="bento-glass rounded-2xl p-5">
          <h3 className="mb-2 text-base font-bold">Resume PDF</h3>
          <p className="mb-3 text-xs text-slate-400">
            Current: <span className="text-violet-300">{form.resume_filename || "None uploaded"}</span>
          </p>
          <div className="flex flex-col gap-2">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full bg-violet-600 py-2 text-xs font-semibold text-white hover:bg-violet-500">
              <Upload className="h-4 w-4" /> Upload / Replace Resume PDF
              <input type="file" accept="application/pdf" className="hidden" onChange={(e) => uploadResume(e.target.files?.[0])} />
            </label>
            {form.resume_url && (
              <a
                href={resolveAssetUrl(form.resume_url)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-full border border-violet-500/35 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/15"
              >
                <FileText className="h-4 w-4" /> Preview / Download Resume
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. SKILLS PANEL ==================== */
export function SkillsPanel({ onChanged }) {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", category: "Frontend", icon: "Code2", proficiency: 85, display_order: 0 });
  const [delTarget, setDelTarget] = useState(null);

  const load = () => api.get("/skills").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/skills/${editing}`, form);
        showToast("Skill updated");
      } else {
        await api.post("/skills", form);
        showToast("Skill added");
      }
      setEditing(null);
      setForm({ name: "", category: "Frontend", icon: "Code2", proficiency: 85, display_order: 0 });
      await load();
      onChanged?.();
    } catch (err) {
      showToast(err.response?.data?.error || "Failed", "error");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form onSubmit={submit} className="bento-glass space-y-3 rounded-2xl p-5 lg:col-span-4">
        <h3 className="text-base font-bold">{editing ? "Edit Skill" : "Add Skill"}</h3>
        <input className={inputCls} required placeholder="Skill Name (e.g. React)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className={inputCls} placeholder="Category (Frontend, Backend, AI)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        <select className={inputCls} value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
          {["Code2", "Coffee", "Terminal", "Database", "Atom", "Server", "HardDrive", "GitBranch", "Palette", "Wind", "Cpu", "Globe", "Layers"].map((ic) => (
            <option key={ic} value={ic}>{ic}</option>
          ))}
        </select>
        <input className={inputCls} type="number" min="1" max="100" placeholder="Proficiency %" value={form.proficiency} onChange={(e) => setForm({ ...form, proficiency: Number(e.target.value) })} />
        <button type="submit" className="w-full rounded-full bg-gradient-to-r from-purple-500 to-violet-600 py-2 text-sm font-semibold text-white">
          <Plus className="mr-1 inline h-4 w-4" /> {editing ? "Update Skill" : "Add Skill"}
        </button>
      </form>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8">
        {items.map((s) => (
          <div key={s.id} className="bento-glass flex items-center justify-between rounded-xl p-3.5">
            <div>
              <strong className="text-sm">{s.name}</strong>
              <p className="text-xs text-slate-400">{s.category} · {s.proficiency}%</p>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => { setEditing(s.id); setForm(s); }} className="rounded-lg bg-white/5 p-2 text-violet-300"><Pencil className="h-3.5 w-3.5" /></button>
              <button onClick={() => setDelTarget(s)} className="rounded-lg bg-red-500/15 p-2 text-red-300"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(delTarget)}
        title="Delete Skill"
        message={`Delete "${delTarget?.name}"?`}
        onConfirm={async () => {
          await api.delete(`/skills/${delTarget.id}`);
          setDelTarget(null);
          await load();
          onChanged?.();
          showToast("Skill deleted");
        }}
        onCancel={() => setDelTarget(null)}
      />
    </div>
  );
}

/* ==================== 3. EXPERIENCE PANEL ==================== */
export function ExperiencePanel({ onChanged }) {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ position: "", organization: "", start_date: "", end_date: "", is_current: false, description: "", technologies: "" });
  const [delTarget, setDelTarget] = useState(null);

  const load = () => api.get("/experiences").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/experiences/${editing}`, form);
        showToast("Experience updated");
      } else {
        await api.post("/experiences", form);
        showToast("Experience added");
      }
      setEditing(null);
      setForm({ position: "", organization: "", start_date: "", end_date: "", is_current: false, description: "", technologies: "" });
      await load();
      onChanged?.();
    } catch (err) {
      showToast(err.response?.data?.error || "Failed", "error");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form onSubmit={submit} className="bento-glass space-y-3 rounded-2xl p-5 lg:col-span-5">
        <h3 className="text-base font-bold">{editing ? "Edit Experience" : "Add Experience"}</h3>
        <input className={inputCls} required placeholder="Position" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
        <input className={inputCls} required placeholder="Organization" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <input className={inputCls} required placeholder="Start (e.g. Jun 2025)" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          <input className={inputCls} placeholder="End (e.g. Aug 2025)" disabled={form.is_current} value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={form.is_current} onChange={(e) => setForm({ ...form, is_current: e.target.checked })} />
          Currently working here
        </label>
        <textarea className={inputCls} rows={3} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <input className={inputCls} placeholder="Technologies (comma-separated)" value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} />
        <button type="submit" className="w-full rounded-full bg-gradient-to-r from-purple-500 to-violet-600 py-2 text-sm font-semibold text-white">
          {editing ? "Update Experience" : "Add Experience"}
        </button>
      </form>

      <div className="space-y-3 lg:col-span-7">
        {items.map((exp) => (
          <div key={exp.id} className="bento-glass flex items-start justify-between gap-3 rounded-xl p-4">
            <div>
              <strong className="text-sm">{exp.position}</strong>
              <p className="text-xs text-violet-300">{exp.organization} · {exp.start_date} – {exp.is_current ? "Present" : exp.end_date}</p>
              <p className="mt-1 text-xs text-slate-400">{exp.description}</p>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => { setEditing(exp.id); setForm({ ...exp, technologies: (exp.technologies || []).join(", "), is_current: Boolean(exp.is_current) }); }} className="rounded-lg bg-white/5 p-2 text-violet-300"><Pencil className="h-3.5 w-3.5" /></button>
              <button onClick={() => setDelTarget(exp)} className="rounded-lg bg-red-500/15 p-2 text-red-300"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(delTarget)}
        title="Delete Experience"
        message={`Delete "${delTarget?.position}"?`}
        onConfirm={async () => {
          await api.delete(`/experiences/${delTarget.id}`);
          setDelTarget(null);
          await load();
          onChanged?.();
          showToast("Experience deleted");
        }}
        onCancel={() => setDelTarget(null)}
      />
    </div>
  );
}

/* ==================== 4. EDUCATION PANEL ==================== */
export function EducationPanel({ onChanged }) {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ degree: "", institution: "", field_of_study: "", start_year: "", end_year: "", grade: "" });
  const [delTarget, setDelTarget] = useState(null);

  const load = () => api.get("/education").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault();
    try {
      if (editing) await api.put(`/education/${editing}`, form);
      else await api.post("/education", form);
      showToast(editing ? "Education updated" : "Education added");
      setEditing(null);
      setForm({ degree: "", institution: "", field_of_study: "", start_year: "", end_year: "", grade: "" });
      await load();
      onChanged?.();
    } catch (err) {
      showToast(err.response?.data?.error || "Failed", "error");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form onSubmit={submit} className="bento-glass space-y-3 rounded-2xl p-5 lg:col-span-5">
        <h3 className="text-base font-bold">{editing ? "Edit Education" : "Add Education"}</h3>
        <input className={inputCls} required placeholder="Degree / Qualification" value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} />
        <input className={inputCls} required placeholder="Institution" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
        <input className={inputCls} placeholder="Field of Study" value={form.field_of_study} onChange={(e) => setForm({ ...form, field_of_study: e.target.value })} />
        <div className="grid grid-cols-3 gap-2">
          <input className={inputCls} required placeholder="Start Year" value={form.start_year} onChange={(e) => setForm({ ...form, start_year: e.target.value })} />
          <input className={inputCls} required placeholder="End Year" value={form.end_year} onChange={(e) => setForm({ ...form, end_year: e.target.value })} />
          <input className={inputCls} placeholder="Grade / CGPA" value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} />
        </div>
        <button type="submit" className="w-full rounded-full bg-gradient-to-r from-purple-500 to-violet-600 py-2 text-sm font-semibold text-white">
          {editing ? "Update Education" : "Add Education"}
        </button>
      </form>

      <div className="space-y-3 lg:col-span-7">
        {items.map((edu) => (
          <div key={edu.id} className="bento-glass flex items-center justify-between rounded-xl p-4">
            <div>
              <strong className="text-sm">{edu.degree}</strong>
              <p className="text-xs text-slate-400">{edu.institution} · {edu.start_year}–{edu.end_year} {edu.grade ? `· ${edu.grade}` : ""}</p>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => { setEditing(edu.id); setForm(edu); }} className="rounded-lg bg-white/5 p-2 text-violet-300"><Pencil className="h-3.5 w-3.5" /></button>
              <button onClick={() => setDelTarget(edu)} className="rounded-lg bg-red-500/15 p-2 text-red-300"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(delTarget)}
        title="Delete Education"
        message={`Delete "${delTarget?.degree}"?`}
        onConfirm={async () => {
          await api.delete(`/education/${delTarget.id}`);
          setDelTarget(null);
          await load();
          onChanged?.();
          showToast("Education deleted");
        }}
        onCancel={() => setDelTarget(null)}
      />
    </div>
  );
}

/* ==================== 5. CERTIFICATIONS PANEL ==================== */
export function CertificationsPanel({ onChanged }) {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: "", organization: "", issue_date: "", credential_url: "" });
  const [file, setFile] = useState(null);
  const [delTarget, setDelTarget] = useState(null);

  const load = () => api.get("/certifications").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append("file", file);
    try {
      await api.post("/certifications", fd);
      showToast("Certification added!");
      setForm({ name: "", organization: "", issue_date: "", credential_url: "" });
      setFile(null);
      await load();
      onChanged?.();
    } catch (err) {
      showToast(err.response?.data?.error || "Failed", "error");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form onSubmit={submit} className="bento-glass space-y-3 rounded-2xl p-5 lg:col-span-5">
        <h3 className="text-base font-bold">Add Certification</h3>
        <input className={inputCls} required placeholder="Certification Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className={inputCls} required placeholder="Issuing Organization" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
        <input className={inputCls} required placeholder="Issue Date (e.g. Aug 2025)" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} />
        <input className={inputCls} placeholder="Credential URL" value={form.credential_url} onChange={(e) => setForm({ ...form, credential_url: e.target.value })} />
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-violet-500/35 p-2.5 text-xs text-slate-300 hover:bg-violet-500/10">
          <Upload className="h-4 w-4 text-violet-400" />
          <span className="truncate">{file ? file.name : "Upload Certificate Image or PDF"}</span>
          <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
        <button type="submit" className="w-full rounded-full bg-gradient-to-r from-purple-500 to-violet-600 py-2 text-sm font-semibold text-white">
          Upload Certification
        </button>
      </form>

      <div className="space-y-3 lg:col-span-7">
        {items.map((c) => (
          <div key={c.id} className="bento-glass flex items-center justify-between rounded-xl p-4">
            <div>
              <strong className="text-sm">{c.name}</strong>
              <p className="text-xs text-slate-400">{c.organization} · {c.issue_date}</p>
              {c.file_url && (
                <a href={resolveAssetUrl(c.file_url)} target="_blank" rel="noreferrer" className="text-xs text-violet-300 hover:underline">
                  View Uploaded File ↗
                </a>
              )}
            </div>
            <button onClick={() => setDelTarget(c)} className="rounded-lg bg-red-500/15 p-2 text-red-300"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(delTarget)}
        title="Delete Certification"
        message={`Delete "${delTarget?.name}"?`}
        onConfirm={async () => {
          await api.delete(`/certifications/${delTarget.id}`);
          setDelTarget(null);
          await load();
          onChanged?.();
          showToast("Certification deleted");
        }}
        onCancel={() => setDelTarget(null)}
      />
    </div>
  );
}

/* ==================== 6. MESSAGES PANEL ==================== */
export function MessagesPanel({ onChanged }) {
  const { showToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [delTarget, setDelTarget] = useState(null);

  const load = () => api.get("/messages").then((r) => setMessages(r.data));
  useEffect(() => { load(); }, []);

  async function toggleRead(msg) {
    await api.patch(`/messages/${msg.id}/read`, { is_read: !msg.is_read });
    await load();
    onChanged?.();
  }

  return (
    <div className="space-y-3">
      {messages.length === 0 ? (
        <p className="text-sm text-slate-400">No contact messages yet.</p>
      ) : (
        messages.map((m) => (
          <div key={m.id} className={`bento-glass rounded-2xl p-4 ${!m.is_read ? "border-purple-400/60" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <strong className="text-sm">{m.subject}</strong>
                  {!m.is_read && <span className="rounded-full bg-purple-500/25 px-2 py-0.5 text-[10px] font-bold text-purple-200">NEW</span>}
                </div>
                <p className="text-xs text-violet-300">{m.name} ({m.email})</p>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => toggleRead(m)} title="Mark read/unread" className="rounded-lg bg-white/5 p-2 text-violet-300">
                  {m.is_read ? <MailOpen className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
                </button>
                <button onClick={() => setDelTarget(m)} className="rounded-lg bg-red-500/15 p-2 text-red-300">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-300">{m.message}</p>
          </div>
        ))
      )}

      <ConfirmDialog
        open={Boolean(delTarget)}
        title="Delete Message"
        message={`Delete message from "${delTarget?.name}"?`}
        onConfirm={async () => {
          await api.delete(`/messages/${delTarget.id}`);
          setDelTarget(null);
          await load();
          onChanged?.();
          showToast("Message deleted");
        }}
        onCancel={() => setDelTarget(null)}
      />
    </div>
  );
}

/* ==================== 7. WEBSITE SETTINGS PANEL ==================== */
export function SettingsPanel() {
  const { showToast } = useToast();
  const [form, setForm] = useState(null);

  useEffect(() => {
    api.get("/settings").then((r) => setForm(r.data || {}));
  }, []);

  if (!form) return <p className="text-sm text-slate-400">Loading settings...</p>;

  async function save(e) {
    e.preventDefault();
    try {
      const res = await api.put("/settings", form);
      setForm(res.data);
      showToast("Website settings saved!");
    } catch (err) {
      showToast(err.response?.data?.error || "Failed", "error");
    }
  }

  return (
    <form onSubmit={save} className="bento-glass max-w-2xl space-y-3 rounded-2xl p-5">
      <h3 className="text-base font-bold">Website &amp; Social Settings</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input className={inputCls} placeholder="Brand Name" value={form.brand_name || ""} onChange={(e) => setForm({ ...form, brand_name: e.target.value })} />
        <input className={inputCls} placeholder="Website Title" value={form.site_title || ""} onChange={(e) => setForm({ ...form, site_title: e.target.value })} />
        <input className={inputCls} placeholder="Contact Email" value={form.contact_email || ""} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
        <input className={inputCls} placeholder="Contact Location" value={form.contact_location || ""} onChange={(e) => setForm({ ...form, contact_location: e.target.value })} />
        <input className={inputCls} placeholder="GitHub URL" value={form.github_url || ""} onChange={(e) => setForm({ ...form, github_url: e.target.value })} />
        <input className={inputCls} placeholder="LinkedIn URL" value={form.linkedin_url || ""} onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })} />
        <input className={inputCls} placeholder="YouTube URL" value={form.youtube_url || ""} onChange={(e) => setForm({ ...form, youtube_url: e.target.value })} />
        <input className={inputCls} placeholder="X (Twitter) URL" value={form.x_url || ""} onChange={(e) => setForm({ ...form, x_url: e.target.value })} />
        <input className={inputCls} placeholder="Instagram URL" value={form.instagram_url || ""} onChange={(e) => setForm({ ...form, instagram_url: e.target.value })} />
        <select className={inputCls} value={form.default_theme || "dark"} onChange={(e) => setForm({ ...form, default_theme: e.target.value })}>
          <option value="dark">Default Theme: Dark</option>
          <option value="light">Default Theme: Light</option>
        </select>
      </div>
      <textarea className={inputCls} rows={2} placeholder="SEO Description" value={form.site_description || ""} onChange={(e) => setForm({ ...form, site_description: e.target.value })} />
      <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-violet-600 px-6 py-2 text-sm font-semibold text-white">
        <Check className="h-4 w-4" /> Save Settings
      </button>
    </form>
  );
}
