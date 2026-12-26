/**
 * Diseases.jsx
 *
 * Conditions dashboard with proper Auth subscription, dark-mode risk badges,
 * severity progress bars, strict validation, and res.ok error handling.
 */

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { db } from "../lib/firebaseConfig";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { Plus, ChevronRight, Activity, X } from "lucide-react";
import ConfirmModal from "../components/ConfirmModal";
import AutoGrowTextarea from "../components/AutoGrowTextarea";

export default function Diseases() {
  const { user } = useAuth();
  const [diseases, setDiseases] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalVisible, setModalVisible] = useState(false);
  const [diseaseName, setDiseaseName] = useState("");
  const [diseaseDetails, setDiseaseDetails] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [modalState, setModalState] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "danger",
    isAlert: true,
  });

  const closeModal = () =>
    setModalState((prev) => ({ ...prev, isOpen: false }));

  useEffect(() => {
    if (!user) return;
    setLoading(true);

    const q = query(
      collection(db, "users", user.uid, "diseases"),
      orderBy("createdAt", "desc"),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setDiseases(
          snapshot.docs.map((d) => ({
            id: d.id,
            diseaseName: d.data().diseaseName,
            details: d.data().details,
            createdAt: d.data().createdAt,
            history: d.data().history || [],
          })),
        );
        setLoading(false);
      },
      () => {
        setModalState({
          isOpen: true,
          title: "Error",
          message: "Failed to load conditions.",
          type: "danger",
          isAlert: true,
        });
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [user]);

  const sanitizeText = (text) =>
    text
      .replace(/[“”]/g, '"')
      .replace(/[’]/g, "'")
      .replace(/\s+/g, " ")
      .trim();

  const handleAddDisease = async (e) => {
    if (e) e.preventDefault();
    setFormError("");

    const cleanName = sanitizeText(diseaseName);
    const cleanDetails = sanitizeText(diseaseDetails);

    if (cleanName.length < 2)
      return setFormError("Condition name must be at least 2 characters.");
    if (cleanName.length > 80)
      return setFormError("Condition name must be 80 characters or fewer.");
    if (/^\d+$/.test(cleanName))
      return setFormError("Condition name cannot contain only numbers.");
    if (cleanDetails.length < 5)
      return setFormError("Please enter at least 5 characters of details.");
    if (cleanDetails.length > 1000)
      return setFormError("Details must be 1000 characters or fewer.");

    try {
      setSubmitting(true);
      const apiBase = import.meta.env.VITE_SERVER_URL;
      const res = await fetch(`${apiBase}/add-disease`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.uid,
          diseaseName: cleanName,
          details: cleanDetails,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || "Failed to add condition.");
      }

      setModalState({
        isOpen: true,
        title: "Condition Added",
        message: data.message || "Condition added successfully.",
        type: "success",
        isAlert: true,
      });
      setModalVisible(false);
      setDiseaseName("");
      setDiseaseDetails("");
    } catch (err) {
      setFormError(err.message || "Failed to add condition.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-full app-bg p-4 md:p-6 lg:p-10">
      <div className="max-w-5xl w-full mx-auto animate-fade-up">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-white">
              Tracked Conditions
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Monitor severity trends, recommendations, and condition-specific guidance.
            </p>
          </div>
          <button
            onClick={() => {
              setFormError("");
              setModalVisible(true);
            }}
            className="btn-primary px-4 py-2.5 text-sm flex items-center gap-2 shrink-0"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Add Condition</span>
          </button>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-24">
            <div className="w-8 h-8 border-2 border-teal-500/20 border-t-teal-400 rounded-full animate-spin" />
          </div>
        )}

        {!loading && diseases.length === 0 && (
          <div className="surface-card rounded-3xl p-12 text-center max-w-md mx-auto mt-10">
            <div className="w-16 h-16 bg-teal-500/10 border border-teal-400/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <Activity size={28} className="text-teal-400" />
            </div>
            <h3 className="font-display text-lg font-semibold text-white mb-2">
              No conditions tracked yet
            </h3>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">
              Add a condition to get personalized recommendations and track updates over time.
            </p>
            <button
              onClick={() => {
                setFormError("");
                setModalVisible(true);
              }}
              className="btn-primary px-6 py-2.5 text-sm"
            >
              Add your first condition
            </button>
          </div>
        )}

        {!loading && diseases.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {diseases.map((item) => {
              const threat =
                item.history.length > 0
                  ? Math.max(
                      0,
                      Math.min(
                        100,
                        Number(
                          item.history[item.history.length - 1].threatPercentage,
                        ) || 0,
                      ),
                    )
                  : 0;
              const isHigh = threat > 60;
              const isWarn = threat > 30 && threat <= 60;

              const badgeClass = isHigh
                ? "bg-rose-500/10 text-rose-300 border-rose-500/25"
                : isWarn
                  ? "bg-amber-500/10 text-amber-300 border-amber-500/25"
                  : "bg-emerald-500/10 text-emerald-300 border-emerald-500/25";

              const barClass = isHigh
                ? "bg-rose-400"
                : isWarn
                  ? "bg-amber-400"
                  : "bg-emerald-400";

              return (
                <Link
                  key={item.id}
                  to={`/diseases/${item.id}`}
                  className="surface-card rounded-2xl p-5 hover:border-teal-400/35 hover:-translate-y-0.5 transition-all group flex flex-col"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h3 className="font-display font-semibold text-lg text-white group-hover:text-teal-300 transition-colors line-clamp-1">
                      {item.diseaseName}
                    </h3>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 tabular-nums ${badgeClass}`}
                    >
                      {threat}% Threat
                    </span>
                  </div>

                  {item.details && (
                    <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
                      {item.details}
                    </p>
                  )}

                  <div className="mt-auto space-y-3">
                    <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                        style={{ width: `${threat}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-400 group-hover:text-slate-200 transition-colors">
                      <span>View details &amp; chart</span>
                      <ChevronRight
                        size={15}
                        className="group-hover:translate-x-0.5 transition-transform"
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Condition Modal */}
      {modalVisible && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => !submitting && setModalVisible(false)}
        >
          <form
            onSubmit={handleAddDisease}
            noValidate
            className="surface-card bg-[#111827]/95 w-full max-w-md rounded-2xl p-6 shadow-2xl relative animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-xl font-bold text-white">
                Add Condition
              </h2>
              <button
                type="button"
                onClick={() => setModalVisible(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/[0.06]"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="bg-rose-500/10 border border-rose-500/25 text-rose-300 rounded-xl px-4 py-2.5 mb-4 text-xs"
              >
                {formError}
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300 ml-1">
                  Condition Name
                </label>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="e.g. Type 2 Diabetes"
                  value={diseaseName}
                  onChange={(e) => setDiseaseName(e.target.value)}
                  className="field-input"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between ml-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Details &amp; Notes
                  </label>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {diseaseDetails.length}/1000
                  </span>
                </div>
                <AutoGrowTextarea
                  placeholder="When diagnosed, current symptoms, medications..."
                  value={diseaseDetails}
                  onChange={(e) => setDiseaseDetails(e.target.value)}
                  minHeight={108}
                  maxHeight={220}
                  maxLength={1000}
                  rows={4}
                  className="field-input"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => setModalVisible(false)}
                disabled={submitting}
                className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 text-sm font-medium border border-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary px-5 py-2.5 text-sm"
              >
                {submitting ? "Adding..." : "Add Condition"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={modalState.isOpen}
        onClose={closeModal}
        title={modalState.title}
        message={modalState.message}
        type={modalState.type}
        isAlert={modalState.isAlert}
        confirmText="OK"
      />
    </div>
  );
}
