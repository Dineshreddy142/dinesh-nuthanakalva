CREATE DATABASE IF NOT EXISTS dinesh_portfolio CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dinesh_portfolio;

-- 1. Admin Users
CREATE TABLE IF NOT EXISTS admin_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'editor') NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Profile (single-row portfolio profile)
CREATE TABLE IF NOT EXISTS profile (
  id INT AUTO_INCREMENT PRIMARY KEY,
  greeting VARCHAR(100) NOT NULL DEFAULT 'Hello, I''m',
  full_name VARCHAR(150) NOT NULL,
  highlight_name VARCHAR(80) NOT NULL DEFAULT 'Reddy',
  headline VARCHAR(220) NOT NULL,
  intro TEXT NOT NULL,
  about_text TEXT NOT NULL,
  career_interests TEXT,
  technical_interests TEXT,
  education_summary VARCHAR(180),
  location VARCHAR(120),
  email VARCHAR(190),
  availability_status VARCHAR(120) DEFAULT 'Open to Opportunities',
  cgpa VARCHAR(40) DEFAULT '7-8',
  internship_count INT DEFAULT 1,
  avatar_url VARCHAR(500),
  resume_url VARCHAR(500),
  resume_filename VARCHAR(255),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 3. Projects
CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  slug VARCHAR(200) NOT NULL UNIQUE,
  short_description TEXT NOT NULL,
  full_description TEXT,
  tech_stack JSON NOT NULL,
  thumbnail_url VARCHAR(500),
  github_url VARCHAR(500),
  live_url VARCHAR(500),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_projects_published_order (is_published, display_order),
  INDEX idx_projects_featured (is_featured)
);

-- 4. Project Images (multiple screenshots per project)
CREATE TABLE IF NOT EXISTS project_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  caption VARCHAR(255),
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_project_images_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_project_images_project (project_id, display_order)
);

-- 5. Skills
CREATE TABLE IF NOT EXISTS skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'General',
  icon VARCHAR(120) DEFAULT 'Code2',
  proficiency INT NOT NULL DEFAULT 85,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_skills_category_order (category, display_order)
);

-- 6. Experiences
CREATE TABLE IF NOT EXISTS experiences (
  id INT AUTO_INCREMENT PRIMARY KEY,
  position VARCHAR(160) NOT NULL,
  organization VARCHAR(180) NOT NULL,
  start_date VARCHAR(60) NOT NULL,
  end_date VARCHAR(60) DEFAULT 'Present',
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL,
  technologies JSON,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_experiences_order (display_order)
);

-- 7. Education
CREATE TABLE IF NOT EXISTS education (
  id INT AUTO_INCREMENT PRIMARY KEY,
  degree VARCHAR(180) NOT NULL,
  institution VARCHAR(200) NOT NULL,
  field_of_study VARCHAR(150),
  start_year VARCHAR(20) NOT NULL,
  end_year VARCHAR(20) NOT NULL,
  grade VARCHAR(50),
  description TEXT,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 8. Certifications
CREATE TABLE IF NOT EXISTS certifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  organization VARCHAR(180) NOT NULL,
  issue_date VARCHAR(60) NOT NULL,
  credential_id VARCHAR(120),
  credential_url VARCHAR(500),
  file_url VARCHAR(500),
  file_type ENUM('image', 'pdf') DEFAULT 'image',
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 9. Contact Messages
CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  email VARCHAR(190) NOT NULL,
  subject VARCHAR(220) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_messages_read_created (is_read, created_at)
);

-- 10. Website Settings
CREATE TABLE IF NOT EXISTS website_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  site_title VARCHAR(180) NOT NULL DEFAULT 'Dinesh — Developer Portfolio',
  site_description TEXT,
  brand_name VARCHAR(80) NOT NULL DEFAULT 'Dinesh',
  contact_email VARCHAR(190),
  contact_location VARCHAR(140),
  github_url VARCHAR(500),
  linkedin_url VARCHAR(500),
  youtube_url VARCHAR(500),
  x_url VARCHAR(500),
  instagram_url VARCHAR(500),
  default_theme ENUM('dark', 'light') NOT NULL DEFAULT 'dark',
  accent_color VARCHAR(30) DEFAULT '#8b5cf6',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
