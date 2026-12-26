/**
 * Settings.jsx
 *
 * Settings Menu Router with polished slate theme, distinct icons,
 * fixed dark dividers, and inline error feedback in Delete Account modal.
 */

import { useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Shield,
  Cpu,
  HelpCircle,
  HardDrive,
  Search,
  Info,
  AlertTriangle,
  FileText,
  MessageSquare,
  Activity,
  FileBarChart2,
  BookOpen,
  Scale,
  Trash2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";

export default function Settings() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!user || !passwordConfirm) return;
    setDeleteError("");
    setIsDeleting(true);

    try {
      const credential = EmailAuthProvider.credential(
        user.email,
        passwordConfirm,
      );
      await reauthenticateWithCredential(user, credential);

      const response = await fetch(
        `${import.meta.env.VITE_SERVER_URL}/auth/delete-account`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: user.email }),
        },
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete account on server.");
      }

      await logout();
      navigate("/login");
    } catch (error) {
      const msg = error?.message || "";
      setDeleteError(
        msg.includes("auth/invalid-credential") ||
          msg.includes("auth/wrong-password")
          ? "Incorrect password. Please try again."
          : msg || "An error occurred while deleting your account.",
      );
    } finally {
      setIsDeleting(false);
      setPasswordConfirm("");
    }
  };

  const sections = [
    {
      title: "General",
      items: [
        {
          label: "About Us",
          desc: "Learn about CuraAi's mission",
          icon: Info,
          color: "text-teal-400",
          bg: "bg-teal-500/10 border-teal-400/20",
          path: "/profile/settings/about-us",
        },
        {
          label: "Support Info",
          desc: "FAQs, bug reports, policies, and disclaimer",
          icon: HelpCircle,
          color: "text-sky-400",
          bg: "bg-sky-500/10 border-sky-400/20",
          path: "/profile/settings/support-info",
        },
        {
          label: "FAQs",
          icon: BookOpen,
          color: "text-sky-400",
          bg: "bg-sky-500/10 border-sky-400/20",
          path: "/profile/settings/support-info/faqs",
          isInner: true,
        },
        {
          label: "Report a Problem",
          icon: AlertTriangle,
          color: "text-amber-400",
          bg: "bg-amber-500/10 border-amber-400/20",
          path: "/profile/settings/support-info/report-a-problem",
          isInner: true,
        },
        {
          label: "AI Disclaimer",
          icon: FileText,
          color: "text-sky-400",
          bg: "bg-sky-500/10 border-sky-400/20",
          path: "/profile/settings/support-info/ai-disclaimer",
          isInner: true,
        },
        {
          label: "Terms & Policies",
          icon: Scale,
          color: "text-sky-400",
          bg: "bg-sky-500/10 border-sky-400/20",
          path: "/profile/settings/support-info/terms-policies",
          isInner: true,
        },
      ],
    },
    {
      title: "Preferences & Privacy",
      items: [
        {
          label: "AI Behavior",
          desc: "Response style, strictness, and language",
          icon: Cpu,
          color: "text-emerald-400",
          bg: "bg-emerald-500/10 border-emerald-400/20",
          path: "/profile/settings/ai-behavior",
        },
        {
          label: "Data Control",
          desc: "Manage chats, diseases, and summaries",
          icon: HardDrive,
          color: "text-amber-400",
          bg: "bg-amber-500/10 border-amber-400/20",
          path: "/profile/settings/data-control",
        },
        {
          label: "Manage Conversations",
          icon: MessageSquare,
          color: "text-amber-400",
          bg: "bg-amber-500/10 border-amber-400/20",
          path: "/profile/settings/data-control/conversations",
          isInner: true,
        },
        {
          label: "Manage Diseases",
          icon: Activity,
          color: "text-amber-400",
          bg: "bg-amber-500/10 border-amber-400/20",
          path: "/profile/settings/data-control/diseases",
          isInner: true,
        },
        {
          label: "Manage Summary",
          icon: FileBarChart2,
          color: "text-amber-400",
          bg: "bg-amber-500/10 border-amber-400/20",
          path: "/profile/settings/data-control/summary",
          isInner: true,
        },
        {
          label: "Permissions",
          desc: "Location and notification preferences",
          icon: Shield,
          color: "text-violet-400",
          bg: "bg-violet-500/10 border-violet-400/20",
          path: "/profile/settings/permissions",
        },
      ],
    },
  ];

  const filteredSections = sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        const matchesSearch = item.label
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
        return searchQuery.trim() === "" ? !item.isInner : matchesSearch;
      }),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <div className="flex flex-col h-full app-bg p-4 md:p-6 lg:p-10 overflow-y-auto">
      <div className="max-w-3xl w-full mx-auto animate-fade-up">
        <div className="flex items-center gap-3.5 mb-8">
          <Link
            to="/profile"
            className="w-10 h-10 surface-card rounded-xl flex items-center justify-center hover:bg-white/[0.08] transition-colors shrink-0"
          >
            <ArrowLeft className="text-slate-300" size={18} />
          </Link>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              Settings
            </h1>
            <p className="text-xs text-slate-400">
              Customize AI tone, privacy, and support options.
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-8 relative">
          <Search
            className="absolute left-4 top-3.5 text-slate-500"
            size={17}
          />
          <input
            type="text"
            placeholder="Search settings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="field-input pl-11"
          />
        </div>

        <div className="space-y-7">
          {filteredSections.length > 0 ? (
            filteredSections.map((section) => (
              <div key={section.title}>
                <h2 className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.14em] mb-3 ml-1">
                  {section.title}
                </h2>
                <div className="surface-card rounded-2xl overflow-hidden divide-y divide-white/[0.06]">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.path}
                        onClick={() => navigate(item.path)}
                        className="w-full flex items-center justify-between p-4 hover:bg-white/[0.04] transition-colors group text-left"
                      >
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-10 h-10 border rounded-xl flex items-center justify-center shrink-0 ${item.bg}`}
                          >
                            <Icon className={item.color} size={18} />
                          </div>
                          <div>
                            <p className="font-medium text-sm text-white">
                              {item.label}
                            </p>
                            {item.desc && (
                              <p className="text-xs text-slate-500 mt-0.5">
                                {item.desc}
                              </p>
                            )}
                          </div>
                        </div>
                        <ChevronRight
                          className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all"
                          size={18}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="surface-card rounded-2xl text-center text-slate-400 text-sm py-10">
              No settings found matching &ldquo;{searchQuery}&rdquo;
            </div>
          )}

          {/* Danger Zone */}
          <div className="pt-2">
            <h2 className="text-[11px] font-semibold text-rose-400/80 uppercase tracking-[0.14em] mb-3 ml-1">
              Danger Zone
            </h2>
            <button
              onClick={() => {
                setDeleteError("");
                setPasswordConfirm("");
                setIsDeleteModalOpen(true);
              }}
              className="w-full flex items-center justify-between p-4 bg-rose-500/[0.07] hover:bg-rose-500/[0.13] border border-rose-500/20 rounded-2xl transition-colors text-left"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 bg-rose-500/15 border border-rose-500/25 rounded-xl flex items-center justify-center">
                  <Trash2 className="text-rose-400" size={18} />
                </div>
                <div>
                  <span className="font-medium text-sm text-rose-300 block">
                    Delete Account
                  </span>
                  <span className="text-xs text-rose-300/70">
                    Permanently remove your profile and all saved health data
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => !isDeleting && setIsDeleteModalOpen(false)}
          />
          <form
            onSubmit={handleDeleteAccount}
            className="relative surface-card bg-[#111827]/95 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-up"
          >
            <h3 className="font-display text-xl font-bold text-white mb-2">
              Delete Account
            </h3>
            <p className="text-slate-400 text-sm mb-5 leading-relaxed">
              This action cannot be undone. Enter your password to confirm
              permanent deletion of your account and data.
            </p>

            {deleteError && (
              <div
                role="alert"
                className="bg-rose-500/10 border border-rose-500/25 text-rose-300 rounded-xl px-4 py-2.5 mb-4 text-xs"
              >
                {deleteError}
              </div>
            )}

            <input
              type="password"
              placeholder="Enter your password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              className="field-input mb-5"
              required
            />

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 font-medium py-2.5 rounded-xl text-sm transition-colors"
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!passwordConfirm || isDeleting}
                className="flex-1 flex justify-center items-center bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
              >
                {isDeleting ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  "Delete Account"
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
