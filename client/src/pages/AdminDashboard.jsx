import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Award,
  Briefcase,
  Code2,
  ExternalLink,
  GraduationCap,
  LogOut,
  Mail,
  Settings,
  User,
  Zap,
} from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import ProjectsPanel from "../components/admin/ProjectsPanel";
import {
  CertificationsPanel,
  EducationPanel,
  ExperiencePanel,
  MessagesPanel,
  ProfilePanel,
  SettingsPanel,
  SkillsPanel,
} from "../components/admin/SecondaryPanels";

const TABS = [
  { id: "projects", label: "Projects", icon: Code2 },
  { id: "profile", label: "Profile & Resume", icon: User },
  { id: "skills", label: "Skills", icon: Zap },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "certifications", label: "Certifications", icon: Award },
  { id: "messages", label: "Messages", icon: Mail },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "projects";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [overview, setOverview] = useState({
    totalProjects: 0,
    totalSkills: 0,
    totalExperiences: 0,
    totalCertificates: 0,
    totalMessages: 0,
    unreadMessages: 0,
  });

  function loadOverview() {
    api.get("/admin/overview").then((res) => setOverview(res.data)).catch(() => {});
  }

  useEffect(() => {
    loadOverview();
  }, []);

  function selectTab(id) {
    setActiveTab(id);
    setSearchParams({ tab: id });
  }

  const statCards = [
    { label: "Projects", val: overview.totalProjects },
    { label: "Skills", val: overview.totalSkills },
    { label: "Experiences", val: overview.totalExperiences },
    { label: "Certificates", val: overview.totalCertificates },
    { label: "Messages", val: `${overview.totalMessages}${overview.unreadMessages ? ` (${overview.unreadMessages} new)` : ""}` },
  ];

  return (
    <div className="cosmic-bg min-h-screen text-slate-100">
      <header className="border-b border-violet-500/20 bg-[#070612]/85 px-6 py-3.5 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-purple-500 to-violet-700 font-bold text-white">
              D
            </span>
            <div>
              <h1 className="text-base font-bold">Portfolio Admin Dashboard</h1>
              <p className="text-xs text-slate-400">Signed in as {user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/35 px-4 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/15"
            >
              View Live Site <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-4 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Overview KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {statCards.map((s) => (
            <div key={s.label} className="bento-glass rounded-2xl p-4">
              <div className="text-xs text-slate-400">{s.label}</div>
              <div className="mt-1 text-2xl font-extrabold text-white">{s.val}</div>
            </div>
          ))}
        </div>

        {/* Module Tabs */}
        <div className="flex flex-wrap gap-2">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => selectTab(id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeTab === id
                  ? "bg-gradient-to-r from-purple-500 to-violet-600 text-white shadow-md shadow-violet-600/30"
                  : "border border-violet-500/25 bg-[#120f29]/70 text-slate-300 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* Active Module */}
        <div>
          {activeTab === "projects" && <ProjectsPanel onChanged={loadOverview} />}
          {activeTab === "profile" && <ProfilePanel onChanged={loadOverview} />}
          {activeTab === "skills" && <SkillsPanel onChanged={loadOverview} />}
          {activeTab === "experience" && <ExperiencePanel onChanged={loadOverview} />}
          {activeTab === "education" && <EducationPanel onChanged={loadOverview} />}
          {activeTab === "certifications" && <CertificationsPanel onChanged={loadOverview} />}
          {activeTab === "messages" && <MessagesPanel onChanged={loadOverview} />}
          {activeTab === "settings" && <SettingsPanel />}
        </div>
      </div>
    </div>
  );
}
