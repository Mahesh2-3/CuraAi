/**
 * Signup.jsx
 *
 * Account Registration Page with OTP verification, 18+ age check,
 * full client-side input validation, and parallel post-signup writes.
 */

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CreateDefaultSettings,
  signUpUsingEmailAndPassword,
  saveUserData,
} from "../../lib/auth";
import { User, Mail, Lock, Eye, EyeOff, Phone, ArrowRight, X } from "lucide-react";
import AuthShell from "../../components/AuthShell";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\d{10}$/;
const OTP_RE = /^\d{6}$/;

const getAgeFromDob = (dobString) => {
  const [year, month, day] = dobString.split("-").map(Number);
  if (!year || !month || !day) return -1;
  const today = new Date();
  let age = today.getFullYear() - year;
  const m = today.getMonth() + 1 - month;
  if (m < 0 || (m === 0 && today.getDate() < day)) {
    age--;
  }
  return age;
};

const getMaxAdultDob = () => {
  const today = new Date();
  const year = today.getFullYear() - 18;
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const Signup = () => {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");

  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("");

  const [isPasswordShown, setIsPasswordShown] = useState(false);
  const [isConfirmPasswordShown, setIsConfirmPasswordShown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const validateForm = () => {
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 3)
      return setError("Full name must be at least 3 characters."), false;
    if (cleanName.length > 80)
      return setError("Full name must be 80 characters or fewer."), false;
    if (/^\d+$/.test(cleanName))
      return setError("Full name cannot contain only numbers."), false;
    if (!cleanEmail || !EMAIL_RE.test(cleanEmail))
      return setError("Please enter a valid email address."), false;
    if (password.length < 6)
      return setError("Password must be at least 6 characters."), false;
    if (password !== confirmPassword)
      return setError("Passwords do not match."), false;
    if (cleanPhone && !PHONE_RE.test(cleanPhone))
      return setError("Phone number must be exactly 10 digits."), false;
    if (!dob) return setError("Please select your date of birth."), false;
    if (getAgeFromDob(dob) < 18)
      return (
        setError("You must be at least 18 years old to create an account."),
        false
      );
    if (!gender) return setError("Please select your gender."), false;
    if (!acceptedTerms)
      return setError("You must accept the Terms and Policies."), false;
    return true;
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (!validateForm()) return;

    setLoading(true);
    try {
      const ipAddress = import.meta.env.VITE_SERVER_URL;
      const response = await fetch(`${ipAddress}/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Failed to send OTP");

      setStep(2);
    } catch (err) {
      setError(err.message || "Failed to start registration");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    const cleanOtp = otp.trim();
    if (!OTP_RE.test(cleanOtp)) {
      return setError("Please enter a valid 6-digit OTP.");
    }

    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = fullName.trim();
      const ipAddress = import.meta.env.VITE_SERVER_URL;

      const response = await fetch(`${ipAddress}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, otp: cleanOtp }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Invalid OTP");

      // 1. Firebase Auth signup
      const authRes = await signUpUsingEmailAndPassword(
        cleanEmail,
        password,
        cleanName,
      );
      if (!authRes.success) throw new Error(authRes.error);

      // 2. Save profile data and create default settings in parallel
      await Promise.all([
        saveUserData(authRes.data.uid, cleanEmail, {
          name: cleanName,
          fullName: cleanName,
          phone: phone.trim(),
          dob: new Date(dob).toISOString(),
          gender,
        }),
        CreateDefaultSettings(),
      ]);

      navigate("/onboarding");
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={step === 1 ? "Create your account" : "Verify your email"}
      subtitle={
        step === 1
          ? "Set up your profile for personalized guidance (18+ only)."
          : `Enter the 6-digit code sent to ${email.trim().toLowerCase()}.`
      }
      step={step}
      totalSteps={2}
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-teal-400 hover:text-teal-300 font-medium transition-colors"
          >
            Sign In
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

      {step === 1 ? (
        <form onSubmit={handleSendOtp} noValidate className="space-y-3.5">
          <div className="relative">
            <User
              className="absolute left-3.5 top-3.5 text-slate-500"
              size={17}
            />
            <input
              type="text"
              placeholder="Full Name"
              maxLength={80}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="field-input pl-10"
            />
          </div>

          <div className="relative">
            <Mail
              className="absolute left-3.5 top-3.5 text-slate-500"
              size={17}
            />
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field-input pl-10"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="relative">
              <Lock
                className="absolute left-3.5 top-3.5 text-slate-500"
                size={17}
              />
              <input
                type={isPasswordShown ? "text" : "password"}
                placeholder="Password (6+ chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field-input pl-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setIsPasswordShown((p) => !p)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-200 transition-colors"
              >
                {isPasswordShown ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <div className="relative">
              <Lock
                className="absolute left-3.5 top-3.5 text-slate-500"
                size={17}
              />
              <input
                type={isConfirmPasswordShown ? "text" : "password"}
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="field-input pl-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setIsConfirmPasswordShown((p) => !p)}
                aria-label="Toggle confirm password visibility"
                className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-200 transition-colors"
              >
                {isConfirmPasswordShown ? (
                  <EyeOff size={16} />
                ) : (
                  <Eye size={16} />
                )}
              </button>
            </div>
          </div>

          <div className="relative">
            <Phone
              className="absolute left-3.5 top-3.5 text-slate-500"
              size={17}
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="Phone Number (Optional, 10 digits)"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              className="field-input pl-10"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1 ml-1">
                Date of Birth (18+)
              </label>
              <input
                type="date"
                value={dob}
                max={getMaxAdultDob()}
                onChange={(e) => setDob(e.target.value)}
                className="field-input [color-scheme:dark]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1 ml-1">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="field-input appearance-none"
              >
                <option value="" disabled>
                  Select Gender
                </option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <label
            htmlFor="terms"
            className="flex items-center gap-2.5 pt-2 text-xs text-slate-400 cursor-pointer select-none"
          >
            <input
              type="checkbox"
              id="terms"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="w-4 h-4 rounded border-white/20 bg-[#0D1320] accent-teal-500"
            />
            <span>
              I accept the{" "}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setShowTermsModal(true);
                }}
                className="text-teal-400 hover:text-teal-300 hover:underline font-medium"
              >
                Terms and Policies
              </button>
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-3.5 mt-2 flex items-center justify-center gap-2 text-sm"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-slate-900/30 border-t-slate-950 rounded-full animate-spin" />
                Sending code...
              </>
            ) : (
              <>
                Continue
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
          <input
            type="text"
            inputMode="numeric"
            placeholder="000000"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            maxLength={6}
            className="field-input py-4 text-center text-3xl tracking-[0.55em] font-mono tabular-nums"
          />

          <button
            type="submit"
            disabled={loading || otp.length < 6}
            className="btn-primary w-full py-3.5 text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-slate-900/30 border-t-slate-950 rounded-full animate-spin" />
                Verifying...
              </>
            ) : (
              "Verify & Create Account"
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep(1);
              setOtp("");
              setError("");
            }}
            disabled={loading}
            className="w-full py-3 rounded-xl text-sm font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] transition-colors"
          >
            Back to Details
          </button>
        </form>
      )}

      {showTermsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="surface-card w-full max-w-lg rounded-2xl p-6 shadow-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-white">
                Terms and Policies
              </h2>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="overflow-y-auto text-sm text-slate-300 space-y-4 mb-6 pr-2 leading-relaxed">
              <p>
                Welcome to CuraAi. By accessing or using our services, you agree
                to be bound by these terms.
              </p>
              <h3 className="text-base font-semibold text-white">
                1. Data Privacy
              </h3>
              <p>
                Your medical data, chat history, and profile information are
                stored securely and are not shared with third parties without
                your explicit consent.
              </p>
              <h3 className="text-base font-semibold text-white">
                2. Medical Disclaimer
              </h3>
              <p>
                Information provided by CuraAi is for informational purposes
                only and is not a substitute for professional medical advice,
                diagnosis, or treatment.
              </p>
              <h3 className="text-base font-semibold text-white">
                3. User Responsibilities
              </h3>
              <p>
                You must be at least 18 years old to create an account and are
                responsible for maintaining the confidentiality of your login
                credentials.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTermsModal(false)}
              className="btn-primary self-end px-6 py-2.5 text-sm"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </AuthShell>
  );
};

export default Signup;
