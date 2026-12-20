import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, Mail, ArrowLeft, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function AdminLogin() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      showToast("Welcome back!");
      navigate("/admin");
    } catch (err) {
      showToast(err.response?.data?.error || "Login failed", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="cosmic-bg flex min-h-screen items-center justify-center p-4 text-slate-100">
      <div className="bento-glass w-full max-w-md rounded-2xl p-7">
        <Link to="/" className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-violet-300 hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Portfolio
        </Link>

        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-violet-700 text-white">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold">Admin Login</h1>
            <p className="text-xs text-slate-400">Sign in to manage your portfolio</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-medium text-slate-300">
            Email Address
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-violet-500/25 bg-[#090717] px-3 py-2.5">
              <Mail className="h-4 w-4 text-violet-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dineshreddy142@gmail.com"
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
          </label>

          <label className="block text-xs font-medium text-slate-300">
            Password
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-violet-500/25 bg-[#090717] px-3 py-2.5">
              <Lock className="h-4 w-4 text-violet-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-gradient-to-r from-purple-500 to-violet-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
