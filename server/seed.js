import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function seed() {
  const useSsl = process.env.DB_SSL === "true";
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD ?? "",
    ...(useSsl ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: false } } : {}),
    multipleStatements: true,
  });

  try {
    const schemaSql = await fs.readFile(path.join(__dirname, "schema.sql"), "utf8");
    await connection.query(schemaSql);
    await connection.query(`USE \`${process.env.DB_NAME || "dinesh_portfolio"}\``);

    // 1. Seed Admin User
    const adminEmail = (process.env.ADMIN_EMAIL || "dineshreddy142@gmail.com").toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || "Admin@12345";
    const adminName = process.env.ADMIN_NAME || "Dinesh Reddy";
    const [existingAdmins] = await connection.query("SELECT id FROM admin_users WHERE email = ?", [adminEmail]);
    if (existingAdmins.length === 0) {
      const hash = await bcrypt.hash(adminPassword, 12);
      await connection.query(
        "INSERT INTO admin_users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
        [adminName, adminEmail, hash]
      );
      console.log(`Seeded admin user: ${adminEmail}`);
    }

    // 2. Seed Profile
    const [existingProfile] = await connection.query("SELECT id FROM profile LIMIT 1");
    if (existingProfile.length === 0) {
      await connection.query(
        `INSERT INTO profile
         (greeting, full_name, highlight_name, headline, intro, about_text, career_interests, technical_interests, education_summary, location, email, availability_status, cgpa, internship_count, avatar_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          "Hello, I'm",
          "Nuthanakalva Dinesh Reddy",
          "Reddy",
          "B.Tech CSE Student | Developer | Problem Solver",
          "Passionate about building innovative web applications, intelligent automation workflows, and turning ideas into reality.",
          "I'm Dinesh, a B.Tech Computer Science student with a strong interest in software development, Agentic AI workflows, backend systems, and modern web technologies. I enjoy working on real-world projects, exploring new tools, and continuously improving my engineering skills.",
          "Agentic AI Engineering, Scalable Backend Architecture, Full-Stack Product Development",
          "Java, Spring Boot, Python, React, Node.js, Google Gemini, n8n, MySQL",
          "B.Tech CSE (Final Year)",
          "Hyderabad / Chennai, India",
          "ndineshreddy1428@gmail.com",
          "Open to Opportunities",
          "7-8",
          1,
          "/dinesh.png",
        ]
      );
    }

    // 3. Seed Projects
    const [existingProjects] = await connection.query("SELECT id FROM projects LIMIT 1");
    if (existingProjects.length === 0) {
      const initialProjects = [
        {
          title: "SmartCampus360",
          slug: "smartcampus360",
          short_description: "A next-gen university ERP system with AI assistant, face auth, and role-based dashboards.",
          full_description:
            "SmartCampus360 is a comprehensive university ERP platform featuring an AI assistant, face authentication, automated attendance, and real-time analytics for students and faculty.",
          tech_stack: JSON.stringify(["React", "Node.js", "MySQL"]),
          github_url: "https://github.com/Dineshreddy142",
          live_url: "https://github.com/Dineshreddy142",
          is_featured: 1,
          is_published: 1,
          display_order: 1,
        },
        {
          title: "AI Study Buddy",
          slug: "ai-study-buddy",
          short_description: "An AI-powered learning assistant for students using Gemini AI for smart summaries & quizzes.",
          full_description:
            "AI Study Buddy helps students summarize notes, generate practice quizzes, and get instant explanations using Google Gemini API and a modern React interface.",
          tech_stack: JSON.stringify(["React", "Gemini AI", "Python"]),
          github_url: "https://github.com/Dineshreddy142",
          live_url: "https://github.com/Dineshreddy142",
          is_featured: 1,
          is_published: 1,
          display_order: 2,
        },
        {
          title: "TaskFlow",
          slug: "taskflow",
          short_description: "A simple and modern task manager web app with priority filters and clean productivity UX.",
          full_description:
            "TaskFlow is a fast, modern task management web app with smart filtering, workflow stages, and responsive dark/light design.",
          tech_stack: JSON.stringify(["React", "LocalStorage", "Tailwind"]),
          github_url: "https://github.com/Dineshreddy142",
          live_url: "https://github.com/Dineshreddy142",
          is_featured: 1,
          is_published: 1,
          display_order: 3,
        },
      ];
      for (const p of initialProjects) {
        await connection.query(
          `INSERT INTO projects (title, slug, short_description, full_description, tech_stack, github_url, live_url, is_featured, is_published, display_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [p.title, p.slug, p.short_description, p.full_description, p.tech_stack, p.github_url, p.live_url, p.is_featured, p.is_published, p.display_order]
        );
      }
    }

    // 4. Seed Skills (10 initial skills)
    const [existingSkills] = await connection.query("SELECT id FROM skills LIMIT 1");
    if (existingSkills.length === 0) {
      const initialSkills = [
        ["Java", "Backend", "Coffee", 90, 1],
        ["Python", "AI & Backend", "Terminal", 88, 2],
        ["SQL", "Database", "Database", 86, 3],
        ["React", "Frontend", "Atom", 88, 4],
        ["Node.js", "Backend", "Server", 85, 5],
        ["MySQL", "Database", "HardDrive", 86, 6],
        ["Git", "Tools", "GitBranch", 90, 7],
        ["HTML", "Frontend", "Code2", 95, 8],
        ["CSS", "Frontend", "Palette", 92, 9],
        ["Tailwind CSS", "Frontend", "Wind", 90, 10],
      ];
      for (const s of initialSkills) {
        await connection.query(
          "INSERT INTO skills (name, category, icon, proficiency, display_order) VALUES (?, ?, ?, ?, ?)",
          s
        );
      }
    }

    // 5. Seed Experiences
    const [existingExp] = await connection.query("SELECT id FROM experiences LIMIT 1");
    if (existingExp.length === 0) {
      await connection.query(
        `INSERT INTO experiences (position, organization, start_date, end_date, is_current, description, technologies, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          "Agentic AI Developer Intern",
          "Seventh Horse Agri-Tech Limited (MATIC)",
          "Jun 2025",
          "Aug 2025",
          0,
          "Built AI-powered workflow automation systems integrating Google Gemini API, n8n, Telegram Bot NLP extraction, and automated reporting.",
          JSON.stringify(["Agentic AI", "n8n", "Google Gemini", "Telegram Bot"]),
          1,
        ]
      );
      await connection.query(
        `INSERT INTO experiences (position, organization, start_date, end_date, is_current, description, technologies, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          "Project Manager (College)",
          "SmartCampus360 Development",
          "2026",
          "Present",
          1,
          "Led SmartCampus360 architecture, database design, and full-stack feature delivery.",
          JSON.stringify(["React", "Node.js", "MySQL"]),
          2,
        ]
      );
    }

    // 6. Seed Education
    const [existingEdu] = await connection.query("SELECT id FROM education LIMIT 1");
    if (existingEdu.length === 0) {
      await connection.query(
        `INSERT INTO education (degree, institution, field_of_study, start_year, end_year, grade, description, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          "B.Tech in Computer Science & Engineering",
          "University / Engineering College",
          "Computer Science & Engineering",
          "2023",
          "2027",
          "7-8 CGPA",
          "Focused on Data Structures, Backend Engineering, Databases, and Agentic AI.",
          1,
        ]
      );
    }

    // 7. Seed Certifications
    const [existingCerts] = await connection.query("SELECT id FROM certifications LIMIT 1");
    if (existingCerts.length === 0) {
      await connection.query(
        `INSERT INTO certifications (name, organization, issue_date, credential_id, credential_url, display_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
        ["In-Plant Training Completion Certificate", "Seventh Horse Agri-Tech Limited (MATIC)", "Aug 2025", "MATIC-IPT-2025", "#", 1]
      );
      await connection.query(
        `INSERT INTO certifications (name, organization, issue_date, credential_id, credential_url, display_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
        ["Summer Internship Record Note Book", "VTU & IIITDM Kancheepuram", "2025-2026", "VTU-IIITDM-2025", "#", 2]
      );
    }

    // 8. Seed Website Settings
    const [existingSettings] = await connection.query("SELECT id FROM website_settings LIMIT 1");
    if (existingSettings.length === 0) {
      await connection.query(
        `INSERT INTO website_settings (site_title, site_description, brand_name, contact_email, contact_location, github_url, linkedin_url, youtube_url, x_url, instagram_url, default_theme, accent_color)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          "Dinesh — Developer Portfolio",
          "Personal developer portfolio of Nuthanakalva Dinesh Reddy — B.Tech CSE Student, Agentic AI & Full-Stack Developer.",
          "Dinesh",
          "ndineshreddy1428@gmail.com",
          "Hyderabad / Chennai, India",
          "https://github.com/Dineshreddy142",
          "https://www.linkedin.com/in/nuthanakalva-dinesh-reddy-a0b4",
          "https://youtube.com/",
          "https://x.com/",
          "https://instagram.com/",
          "dark",
          "#8b5cf6",
        ]
      );
    }

    console.log("Database schema and initial seed completed!");
  } finally {
    await connection.end();
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
