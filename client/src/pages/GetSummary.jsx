/**
 * GetSummary.jsx
 * 
 * Health Summary Generation Page.
 * - Renders an AI-generated health overview based on user clinical data logs.
 * - Supports three time ranges: 7 Days, 30 Days, and Overall.
 * - Caches generated markdown summaries in Firestore; refreshes if the record is > 2 days old.
 * - Provides immediate fallback loops polling Firestore while the backend handles asynchronous AI workloads.
 */

import { useState, useEffect } from "react";
import { auth, db } from "../lib/firebaseConfig";
import { doc, getDoc } from "firebase/firestore";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { RefreshCw, FileText } from "lucide-react";
import { normalizeMarkdown } from "../utils/normalizeMarkdown";

const TABS = [
  { label: "7 Days", value: "7d" },
  { label: "30 Days", value: "30d" },
  { label: "Overall", value: "overall" },
];

export default function GetSummary() {
  const [activeTab, setActiveTab] = useState("7d");
  const [loading, setLoading] = useState(false);
  const [markdown, setMarkdown] = useState("");
  const [isRotating, setIsRotating] = useState(false);

  const checkFirebaseAndFetch = async (range, regenerate = false) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

    setLoading(true);
    setMarkdown("");

    try {
      const summaryRef = doc(db, "users", uid, "summaries", range);

      if (!regenerate) {
        const snap = await getDoc(summaryRef);

        if (snap.exists()) {
          const data = snap.data();
          const generatedAt = data.generatedAt?.toDate?.();
          const now = Date.now();

          if (generatedAt) {
            const age = now - generatedAt.getTime();
            // Fresh summary (< 2 days old)
            if (age < TWO_DAYS_MS) {
              setMarkdown(data.markdown);
              setLoading(false);
              return;
            }
          }
        }
      }

      // No summary or forced regeneration → trigger backend
      const ipAddress = import.meta.env.VITE_SERVER_URL;
      await fetch(`${ipAddress}/get-summary`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: uid, param: range }),
      });

      // Poll Firebase Document
      let attempts = 0;
      while (attempts < 5) {
        await new Promise((res) => setTimeout(res, 1500));
        const retrySnap = await getDoc(summaryRef);

        if (retrySnap.exists()) {
          setMarkdown(retrySnap.data().markdown);
          setLoading(false);
          return;
        }
        attempts++;
      }

      setMarkdown(
        "⏳ **Summary is being generated. Please check again shortly.**",
      );
    } catch (error) {
      setMarkdown("❌ **Failed to load summary**");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkFirebaseAndFetch(activeTab, false);
  }, [activeTab]);

  const handleRefresh = () => {
    setIsRotating(true);
    checkFirebaseAndFetch(activeTab, true);
    setTimeout(() => setIsRotating(false), 1000);
  };

  return (
    <div className="flex flex-col h-full app-bg p-4 md:p-6 lg:p-10">
      {/* Header */}
      <div className="max-w-5xl w-full mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 bg-teal-500/10 border border-teal-400/20 rounded-xl flex items-center justify-center">
              <FileText className="text-teal-400" size={20} />
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-white">
              Health Summary
            </h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            AI-generated overview of your recent reports and tracked conditions.
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 surface-card p-1.5 rounded-full">
          <div className="flex gap-1">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  className={`md:px-5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                    isActive
                      ? "bg-teal-500 text-slate-950 shadow-sm"
                      : "text-slate-400 hover:text-white hover:bg-white/[0.06]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button
            onClick={handleRefresh}
            className="p-2 hover:bg-white/[0.08] rounded-full text-slate-300 hover:text-teal-400 transition-colors"
            title="Regenerate Summary"
          >
            <RefreshCw
              size={17}
              className={isRotating ? "animate-spin text-teal-400" : ""}
            />
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 max-w-5xl w-full mx-auto surface-card rounded-2xl p-6 sm:p-8 overflow-y-auto">
        {loading && !markdown ? (
          <div className="flex flex-col items-center justify-center h-full py-20">
            <div className="w-10 h-10 border-2 border-teal-500/20 border-t-teal-400 rounded-full animate-spin mb-4" />
            <p className="text-slate-400 text-sm animate-pulse">
              Analyzing your health history...
            </p>
          </div>
        ) : (
          <div className="prose-clinical">
            <Markdown remarkPlugins={[remarkGfm]}>
              {markdown
                ? normalizeMarkdown(markdown)
                : "No summary available for this time period."}
            </Markdown>
          </div>
        )}
      </div>
    </div>
  );
}
