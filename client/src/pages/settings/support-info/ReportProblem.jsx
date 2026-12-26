/**
 * ReportProblem.jsx
 *
 * Bug Reporting Page using VITE_SERVER_URL with validation and inline feedback.
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Send, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../../context/authContext";
import AutoGrowTextarea from "../../../components/AutoGrowTextarea";

export default function ReportProblem() {
  const [issue, setIssue] = useState("");
  const [details, setDetails] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanDetails = details.trim();
    if (!issue) return setError("Please select an issue category.");
    if (cleanDetails.length < 10)
      return setError("Please provide at least 10 characters of detail.");
    if (cleanDetails.length > 2000)
      return setError("Details must be 2000 characters or fewer.");

    setLoading(true);
    try {
      const apiBase = import.meta.env.VITE_SERVER_URL;
      const response = await fetch(`${apiBase}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.uid || "",
          userEmail: user?.email || "",
          userName: profile?.name || user?.displayName || "",
          issue,
          details: cleanDetails,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Failed to submit report.");
      }
      setSubmitted(true);
    } catch (err) {
      setError(
        err.message ||
          "There was an error submitting your report. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col h-full app-bg p-6 lg:p-10 overflow-y-auto w-full">
        <div className="max-w-xl w-full mx-auto surface-card rounded-3xl p-10 text-center mt-16 animate-fade-up">
          <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 size={32} />
          </div>
          <h2 className="font-display text-2xl font-bold text-white mb-2">
            Report Submitted
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-8">
            Thank you for letting us know. Our team has logged your report and
            will look into it shortly.
          </p>
          <Link
            to="/profile/settings/support-info"
            className="btn-primary inline-flex px-6 py-3 text-sm"
          >
            Back to Support
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full app-bg p-4 md:p-6 lg:p-10 overflow-y-auto w-full">
      <div className="max-w-3xl w-full mx-auto animate-fade-up">
        <div className="flex items-center gap-4 mb-8">
          <Link
            to="/profile/settings/support-info"
            className="w-10 h-10 surface-card rounded-xl flex items-center justify-center hover:bg-white/[0.08] transition-colors"
          >
            <ArrowLeft className="text-slate-300" size={18} />
          </Link>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              Report a Problem
            </h1>
            <p className="text-slate-400 text-sm">
              Tell us what went wrong so we can fix it quickly.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="surface-card rounded-2xl p-6 sm:p-8 space-y-6"
        >
          {error && (
            <div
              role="alert"
              className="bg-rose-500/10 border border-rose-500/25 text-rose-300 rounded-xl px-4 py-3 text-sm"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 ml-1">
              Issue Category
            </label>
            <select
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
              className="field-input appearance-none"
            >
              <option value="" disabled>
                Select an issue category
              </option>
              <option value="bug">Bug or Glitch</option>
              <option value="content">Inaccurate AI Information</option>
              <option value="account">Account or Login Issue</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between ml-1">
              <label className="text-xs font-medium text-slate-300">
                Details
              </label>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {details.length}/2000
              </span>
            </div>
            <AutoGrowTextarea
              rows={5}
              minHeight={128}
              maxHeight={260}
              maxLength={2000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe what you expected to happen and what happened instead..."
              className="field-input"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2 px-8 py-3.5 text-sm"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-slate-900/30 border-t-slate-950 rounded-full animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Send size={16} />
                Submit Report
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
