import {
  Atom,
  Code2,
  Coffee,
  Cpu,
  Database,
  GitBranch,
  Globe,
  HardDrive,
  Layers,
  Palette,
  Server,
  Terminal,
  Wind,
} from "lucide-react";

const ICON_MAP = {
  Atom,
  Code2,
  Coffee,
  Cpu,
  Database,
  GitBranch,
  Globe,
  HardDrive,
  Layers,
  Palette,
  Server,
  Terminal,
  Wind,
};

export default function SkillIcon({ name, className = "h-5 w-5 text-violet-400" }) {
  const IconComponent = ICON_MAP[name] || Code2;
  return <IconComponent className={className} />;
}
