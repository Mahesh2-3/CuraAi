/**
 * Login.jsx
 *
 * User Sign-in Page with strict client-side validation and AuthShell layout.
 */

import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  listenToAuthChanges,
  signInUsingEmailAndPassword,
} from "../../lib/auth";
import { Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import AuthShell from "../../components/AuthShell";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Login = () => {
  const navigate = useNavigate();

  const [isPasswordShown, setIsPasswordShown] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = listenToAuthChanges((authUser) => {
      if (authUser) navigate("/", { replace: true });
    });
    return unsubscribe;
  }, [navigate]);

  const validateForm = () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) return setError("Please enter your email address."), false;
    if (!EMAIL_RE.test(cleanEmail))
      return setError("Please enter a valid email address."), false;
    if (!password) return setError("Please enter your password."), false;
    if (password.length < 6)
      return setError("Password must be at least 6 characters."), false;
    return true;
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError("");
    if (!validateForm()) return;

    setLoading(true);
    try {
      const res = await signInUsingEmailAndPassword(email.trim(), password);
      if (!res.success) throw new Error(res.error);
      navigate("/", { replace: true });
    } catch (err) {
      const msg = err?.message || "";
      if (msg.includes("auth/user-not-found")) {
        setError("No account found with this email. Please sign up.");
      } else if (
        msg.includes("auth/wrong-password") ||
        msg.includes("auth/invalid-credential")
      ) {
        setError("Incorrect email or password. Please try again.");
      } else if (msg.includes("auth/too-many-requests")) {
        setError("Too many failed attempts. Please try again later.");
      } else {
        setError("Sign in failed. Please check your credentials.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue your personalized health workspace."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link
            to="/signup"
            className="text-teal-400 hover:text-teal-300 font-medium transition-colors"
          >
            Create one
          </Link>
        </>
      }
    >
      {error && (
        <div
          role="alert"
          className="bg-rose-500/10 border border-rose-500/25 text-rose-300 rounded-xl px-4 py-3 mb-5 text-sm"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSignIn} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300 ml-1">
            Email Address
          </label>
          <div className="relative">
            <Mail
              className="absolute left-3.5 top-3.5 text-slate-500"
              size={17}
            />
            <input
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field-input pl-10"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between ml-1">
            <label className="text-xs font-medium text-slate-300">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs text-teal-400 hover:text-teal-300 font-medium transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock
              className="absolute left-3.5 top-3.5 text-slate-500"
              size={17}
            />
            <input
              type={isPasswordShown ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field-input pl-10 pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setIsPasswordShown((prev) => !prev)}
              aria-label={isPasswordShown ? "Hide password" : "Show password"}
              className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-200 transition-colors"
            >
              {isPasswordShown ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full py-3.5 mt-2 flex items-center justify-center gap-2 text-sm"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-slate-900/30 border-t-slate-950 rounded-full animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign In
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
};

export default Login;
