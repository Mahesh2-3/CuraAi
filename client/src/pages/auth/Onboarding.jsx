/**
 * Onboarding.jsx
 *
 * Health profile onboarding wizard with strict input validation and AuthShell layout.
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/authContext";
import { db } from "../../lib/firebaseConfig";
import { doc, setDoc } from "firebase/firestore";
import { Activity, Droplet, AlertCircle, ArrowRight } from "lucide-react";
import AuthShell from "../../components/AuthShell";

const isOnlyNumbers = (str) => {
  const processed = str.replace(/,/g, "").trim();
  return processed.length > 0 && /^\d+$/.test(processed);
};

export default function Onboarding() {
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    height: "",
    weight: "",
    bloodGroup: "",
    chronic: "",
    allergies: "",
  });

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const validate = () => {
    if (formData.height !== "") {
      const h = Number(formData.height);
      if (Number.isNaN(h) || h < 30 || h > 300) {
        return setError("Height must be between 30 and 300 cm."), false;
      }
    }
    if (formData.weight !== "") {
      const w = Number(formData.weight);
      if (Number.isNaN(w) || w < 1 || w > 500) {
        return setError("Weight must be between 1 and 500 kg."), false;
      }
    }
    if (formData.chronic && isOnlyNumbers(formData.chronic)) {
      return setError("Chronic conditions cannot contain only numbers."), false;
    }
    if (formData.allergies && isOnlyNumbers(formData.allergies)) {
      return setError("Allergies cannot contain only numbers."), false;
    }
    return true;
  };

  const handleComplete = async (e) => {
    e.preventDefault();
    if (!user) return navigate("/");
    setError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const ref = doc(db, "users", user.uid);
      const toList = (val) =>
        val
          ? val
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [];

      await setDoc(
        ref,
        {
          height: formData.height,
          weight: formData.weight,
          bloodGroup: formData.bloodGroup,
          chronic: toList(formData.chronic),
          allergies: toList(formData.allergies),
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );

      await refreshProfile();
      navigate("/");
    } catch (err) {
      setError(err.message || "Failed to save your health profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Complete your health profile"
      subtitle="Optional details that help CuraAi give safer, more relevant answers."
    >
      {error && (
        <div
          role="alert"
          className="bg-rose-500/10 border border-rose-500/25 text-rose-300 rounded-xl px-4 py-3 mb-5 text-sm"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleComplete} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 ml-1">
              Height (cm)
            </label>
            <div className="relative">
              <Activity
                className="absolute left-3.5 top-3.5 text-slate-500"
                size={17}
              />
              <input
                type="number"
                name="height"
                min={30}
                max={300}
                step="any"
                placeholder="e.g. 175"
                value={formData.height}
                onChange={handleChange}
                className="field-input pl-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 ml-1">
              Weight (kg)
            </label>
            <div className="relative">
              <Activity
                className="absolute left-3.5 top-3.5 text-slate-500"
                size={17}
              />
              <input
                type="number"
                name="weight"
                min={1}
                max={500}
                step="any"
                placeholder="e.g. 70"
                value={formData.weight}
                onChange={handleChange}
                className="field-input pl-10"
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300 ml-1">
            Blood Group
          </label>
          <div className="relative">
            <Droplet
              className="absolute left-3.5 top-3.5 text-slate-500"
              size={17}
            />
            <select
              name="bloodGroup"
              value={formData.bloodGroup}
              onChange={handleChange}
              className="field-input pl-10 appearance-none"
            >
              <option value="">Select Blood Group</option>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300 ml-1">
            Chronic Conditions (comma separated)
          </label>
          <div className="relative">
            <AlertCircle
              className="absolute left-3.5 top-3.5 text-slate-500"
              size={17}
            />
            <input
              type="text"
              name="chronic"
              maxLength={300}
              placeholder="e.g. Asthma, Diabetes"
              value={formData.chronic}
              onChange={handleChange}
              className="field-input pl-10"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300 ml-1">
            Allergies (comma separated)
          </label>
          <div className="relative">
            <AlertCircle
              className="absolute left-3.5 top-3.5 text-slate-500"
              size={17}
            />
            <input
              type="text"
              name="allergies"
              maxLength={300}
              placeholder="e.g. Peanuts, Penicillin"
              value={formData.allergies}
              onChange={handleChange}
              className="field-input pl-10"
            />
          </div>
        </div>

        <div className="pt-2 space-y-2.5">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-3.5 text-sm flex items-center justify-center gap-2"
          >
            {loading ? "Saving..." : "Complete Setup"}
            {!loading && <ArrowRight size={16} />}
          </button>

          <button
            type="button"
            onClick={() => navigate("/")}
            disabled={loading}
            className="w-full py-3 rounded-xl text-sm font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] transition-colors"
          >
            Skip for now
          </button>
        </div>
      </form>
    </AuthShell>
  );
}
