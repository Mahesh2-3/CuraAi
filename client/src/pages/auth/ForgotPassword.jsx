/**
 * ForgotPassword.jsx
 *
 * Password Recovery Page using email OTP verification.
 */

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import AuthShell from "../../components/AuthShell";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_RE = /^\d{6}$/;

const ForgotPassword = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isPasswordShown, setIsPasswordShown] = useState(false);
  const [isConfirmPasswordShown, setIsConfirmPasswordShown] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
      return setError("Please enter a valid email address.");
    }

    setLoading(true);
    try {
      const ipAddress = import.meta.env.VITE_SERVER_URL;
      const response = await fetch(`${ipAddress}/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Failed to send OTP");

      setStep(2);
      setSuccessMsg("Verification code sent. Please check your inbox.");
    } catch (err) {
      setError(err.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const cleanOtp = otp.trim();
    if (!OTP_RE.test(cleanOtp)) return setError("Enter a valid 6-digit OTP.");
    if (newPassword.length < 6)
      return setError("Password must be at least 6 characters.");
    if (newPassword !== confirmPassword)
      return setError("Passwords do not match.");

    setLoading(true);
    try {
      const ipAddress = import.meta.env.VITE_SERVER_URL;
      const response = await fetch(`${ipAddress}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: cleanOtp,
          newPassword,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(data.error || "Failed to reset password");

      setSuccessMsg("Password reset successfully! Redirecting to login...");
      setTimeout(() => navigate("/login"), 1600);
    } catch (err) {
      setError(err.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset password"
      subtitle={
        step === 1
          ? "Enter your account email to receive a 6-digit verification code."
          : "Enter the code and choose a new password."
      }
      step={step}
      totalSteps={2}
      footer={
        <>
          Remembered your password?{" "}
          <Link
            to="/login"
            className="text-teal-400 hover:text-teal-300 font-medium transition-colors"
          >
            Back to Sign In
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

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 rounded-xl px-4 py-3 mb-5 text-sm">
          {successMsg}
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={handleSendOtp} noValidate className="space-y-4">
          <div className="relative">
            <Mail
              className="absolute left-3.5 top-3.5 text-slate-500"
              size={17}
            />
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field-input pl-10"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-3.5 text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-slate-900/30 border-t-slate-950 rounded-full animate-spin" />
                Sending code...
              </>
            ) : (
              <>
                Send Verification Code
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} noValidate className="space-y-4">
          <input
            type="text"
            inputMode="numeric"
            placeholder="000000"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            maxLength={6}
            className="field-input py-3.5 text-center text-2xl tracking-[0.45em] font-mono tabular-nums"
            required
          />

          <div className="relative">
            <Lock
              className="absolute left-3.5 top-3.5 text-slate-500"
              size={17}
            />
            <input
              type={isPasswordShown ? "text" : "password"}
              placeholder="New Password (6+ chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="field-input pl-10 pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setIsPasswordShown((p) => !p)}
              aria-label="Toggle password visibility"
              className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-200 transition-colors"
            >
              {isPasswordShown ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          <div className="relative">
            <Lock
              className="absolute left-3.5 top-3.5 text-slate-500"
              size={17}
            />
            <input
              type={isConfirmPasswordShown ? "text" : "password"}
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="field-input pl-10 pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setIsConfirmPasswordShown((p) => !p)}
              aria-label="Toggle confirm password visibility"
              className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-200 transition-colors"
            >
              {isConfirmPasswordShown ? (
                <EyeOff size={17} />
              ) : (
                <Eye size={17} />
              )}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || otp.length < 6}
            className="btn-primary w-full py-3.5 text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-slate-900/30 border-t-slate-950 rounded-full animate-spin" />
                Resetting...
              </>
            ) : (
              "Reset Password"
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep(1);
              setOtp("");
              setNewPassword("");
              setConfirmPassword("");
              setError("");
              setSuccessMsg("");
            }}
            disabled={loading}
            className="w-full py-3 rounded-xl text-sm font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] transition-colors"
          >
            Back
          </button>
        </form>
      )}
    </AuthShell>
  );
};

export default ForgotPassword;
