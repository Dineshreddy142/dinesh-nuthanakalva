import { X, ExternalLink, Github, Star } from "lucide-react";
import { resolveAssetUrl } from "../api/client";

export default function ProjectModal({ project, onClose }) {
  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="bento-glass relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold">{project.title}</h2>
              {Boolean(project.is_featured) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/20 px-2.5 py-0.5 text-xs font-semibold text-violet-300">
                  <Star className="h-3 w-3 fill-violet-400 text-violet-400" /> Featured
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-violet-500/30 p-1.5 text-slate-300 hover:bg-violet-500/20 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {project.thumbnail_url && (
          <img
            src={resolveAssetUrl(project.thumbnail_url)}
            alt={project.title}
            className="mb-4 h-56 w-full rounded-xl object-cover border border-violet-500/20"
          />
        )}

        <p className="mb-4 whitespace-pre-line text-sm leading-relaxed text-slate-300">
          {project.full_description || project.short_description}
        </p>

        <div className="mb-5 flex flex-wrap gap-2">
          {(project.tech_stack || []).map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-violet-500/30 bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-200"
            >
              {tag}
            </span>
          ))}
        </div>

        {project.screenshots?.length > 0 && (
          <div className="mb-5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Screenshots
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {project.screenshots.map((shot) => (
                <img
                  key={shot.id}
                  src={resolveAssetUrl(shot.image_url)}
                  alt={shot.caption || project.title}
                  className="h-36 w-full rounded-xl border border-violet-500/20 object-cover"
                />
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3 border-t border-violet-500/20 pt-4">
          {project.live_url && (
            <a
              href={project.live_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 hover:opacity-95"
            >
              Live Demo <ExternalLink className="h-4 w-4" />
            </a>
          )}
          {project.github_url && (
            <a
              href={project.github_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-white/5 px-5 py-2 text-sm font-semibold text-slate-100 hover:bg-violet-500/15"
            >
              GitHub Repo <Github className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
