/**
 * EditProfile.jsx
 *
 * Edit Profile Form with validated Cloudinary image upload,
 * merge-safe Firestore writes, and strict validation on every field.
 */

import { useState, useEffect } from "react";
import { useAuth } from "../context/authContext";
import { db } from "../lib/firebaseConfig";
import { doc, getDoc, setDoc } from "firebase/firestore";
import {
  ArrowLeft,
  Check,
  User,
  Phone,
  Activity,
  Droplet,
  Camera,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ConfirmModal from "../components/ConfirmModal";
import AutoGrowTextarea from "../components/AutoGrowTextarea";
import { uploadFileToCloudinary } from "../utils/uploadCloudinary";

const isOnlyNumbers = (str) => {
  const processed = str.replace(/,/g, "").trim();
  return processed.length > 0 && /^\d+$/.test(processed);
};

const getAgeFromDob = (dobString) => {
  const [year, month, day] = dobString.split("-").map(Number);
  if (!year || !month || !day) return -1;
  const today = new Date();
  let age = today.getFullYear() - year;
  const m = today.getMonth() + 1 - month;
  if (m < 0 || (m === 0 && today.getDate() < day)) age--;
  return age;
};

const getMaxAdultDob = () => {
  const today = new Date();
  const year = today.getFullYear() - 18;
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export default function EditProfile() {
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [initialData, setInitialData] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    dob: "",
    gender: "",
    weight: "",
    height: "",
    bloodGroup: "",
    chronic: "",
    allergies: "",
    profileImage: "",
  });
  const [modalState, setModalState] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "danger",
    isAlert: true,
  });

  const showAlert = (title, message, type = "danger") =>
    setModalState({ isOpen: true, title, message, type, isAlert: true });

  const closeModal = () =>
    setModalState((prev) => ({ ...prev, isOpen: false }));

  useEffect(() => {
    async function fetchUser() {
      if (!user) return;
      try {
        const ref = doc(db, "users", user.uid);
        const snap = await getDoc(ref);
        const d = snap.exists() ? snap.data() : {};
        let formattedDob = "";
        if (d.dob) {
          const dateObj = new Date(d.dob);
          if (!Number.isNaN(dateObj.getTime())) {
            formattedDob = dateObj.toISOString().split("T")[0];
          }
        }
        const initial = {
          name: d.name || d.fullName || user.displayName || "",
          phone: d.phone || "",
          dob: formattedDob,
          gender: d.gender || "",
          weight: d.weight ?? "",
          height: d.height ?? "",
          bloodGroup: d.bloodGroup || "",
          chronic: Array.isArray(d.chronic) ? d.chronic.join(", ") : "",
          allergies: Array.isArray(d.allergies) ? d.allergies.join(", ") : "",
          profileImage: d.profileImage || user.photoURL || "",
        };
        setFormData(initial);
        setInitialData(initial);
      } catch (err) {
        showAlert("Error", err.message || "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    }
    fetchUser();
  }, [user]);

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    // Reset input so re-selecting the same file triggers onChange
    e.target.value = "";
    if (!file || !user) return;

    try {
      setUploadingImage(true);
      const secureUrl = await uploadFileToCloudinary(file);
      if (secureUrl) {
        setFormData((prev) => ({ ...prev, profileImage: secureUrl }));

        const ref = doc(db, "users", user.uid);
        await setDoc(
          ref,
          {
            profileImage: secureUrl,
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
        await refreshProfile();
        setInitialData((prev) => ({ ...prev, profileImage: secureUrl }));

        showAlert(
          "Photo Updated",
          "Profile image uploaded and saved successfully.",
          "success",
        );
      }
    } catch (err) {
      showAlert(
        "Upload Failed",
        err?.message || "Failed to upload image. Please try again.",
        "danger",
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const cleanName = formData.name.trim();
    if (cleanName.length < 3) {
      return showAlert("Validation Error", "Name must be at least 3 characters long.");
    }
    if (cleanName.length > 80) {
      return showAlert("Validation Error", "Name must be 80 characters or fewer.");
    }
    if (/^\d+$/.test(cleanName)) {
      return showAlert("Validation Error", "Name cannot contain only numbers.");
    }
    if (formData.phone && !/^\d{10}$/.test(formData.phone)) {
      return showAlert("Validation Error", "Phone number must be exactly 10 digits.");
    }
    if (formData.dob) {
      if (getAgeFromDob(formData.dob) < 18) {
        return showAlert("Validation Error", "Age must be at least 18 years.");
      }
    }
    if (formData.weight !== "") {
      const w = Number(formData.weight);
      if (Number.isNaN(w) || w < 1 || w > 500) {
        return showAlert("Validation Error", "Weight must be between 1 and 500 kg.");
      }
    }
    if (formData.height !== "") {
      const h = Number(formData.height);
      if (Number.isNaN(h) || h < 30 || h > 300) {
        return showAlert("Validation Error", "Height must be between 30 and 300 cm.");
      }
    }
    if (formData.chronic && isOnlyNumbers(formData.chronic)) {
      return showAlert("Validation Error", "Chronic conditions cannot contain only numbers.");
    }
    if (formData.allergies && isOnlyNumbers(formData.allergies)) {
      return showAlert("Validation Error", "Allergies cannot contain only numbers.");
    }

    setSaving(true);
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
          name: cleanName,
          fullName: cleanName,
          phone: formData.phone.trim(),
          dob: formData.dob ? new Date(formData.dob).toISOString() : null,
          gender: formData.gender,
          weight: formData.weight,
          height: formData.height,
          bloodGroup: formData.bloodGroup,
          chronic: toList(formData.chronic),
          allergies: toList(formData.allergies),
          profileImage: formData.profileImage,
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );
      await refreshProfile();
      navigate("/profile");
    } catch (err) {
      showAlert("Error", err?.message || "Error saving profile.");
    } finally {
      setSaving(false);
    }
  };

  const isDirty =
    initialData && JSON.stringify(formData) !== JSON.stringify(initialData);

  return (
    <div className="flex flex-col h-full app-bg p-4 md:p-6 lg:p-10 overflow-y-auto w-full">
      <div className="max-w-3xl w-full mx-auto animate-fade-up">
        <div className="flex items-center justify-between mb-8 gap-4">
          <div className="flex items-center gap-3.5">
            <Link
              to="/profile"
              className="w-10 h-10 surface-card rounded-xl flex items-center justify-center hover:bg-white/[0.08] transition-colors"
            >
              <ArrowLeft className="text-slate-300" size={18} />
            </Link>
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                Edit Profile
              </h1>
              <p className="text-xs text-slate-400">
                Keep your health info accurate for better AI guidance.
              </p>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving || !isDirty}
            className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm shrink-0"
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-slate-900/30 border-t-slate-950 rounded-full animate-spin" />
            ) : (
              <Check size={16} />
            )}
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center p-16">
            <div className="w-8 h-8 border-2 border-teal-500/20 border-t-teal-400 rounded-full animate-spin" />
          </div>
        ) : (
          <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
            {/* Avatar Section */}
            <div className="surface-card rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-5">
              <div className="relative group shrink-0">
                <div className="w-24 h-24 rounded-2xl border-2 border-teal-400/30 bg-[#0D1320] overflow-hidden shadow-lg">
                  {uploadingImage ? (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="w-7 h-7 border-2 border-teal-500/20 border-t-teal-400 rounded-full animate-spin" />
                    </div>
                  ) : (
                    <img
                      src={formData.profileImage || "/images/defaultProfile.jpg"}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <label className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity backdrop-blur-xs">
                  <Camera className="text-white" size={20} />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handleImageChange}
                    disabled={uploadingImage}
                  />
                </label>
              </div>
              <div className="text-center sm:text-left">
                <p className="font-medium text-white text-sm">Profile Photo</p>
                <p className="text-xs text-slate-400 mt-1">
                  JPEG, PNG, WebP, or GIF · Max 5 MB. Uploads automatically.
                </p>
                <label className="inline-flex items-center gap-2 mt-3 px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-slate-200 cursor-pointer transition-colors">
                  <Camera size={14} />
                  {uploadingImage ? "Uploading..." : "Change Photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handleImageChange}
                    disabled={uploadingImage}
                  />
                </label>
              </div>
            </div>

            {/* Basic Info */}
            <div className="surface-card rounded-2xl p-6 space-y-5">
              <h2 className="font-display text-base font-semibold text-white">
                Basic Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300 ml-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User
                      className="absolute left-3.5 top-3.5 text-slate-500"
                      size={17}
                    />
                    <input
                      type="text"
                      maxLength={80}
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="field-input pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300 ml-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone
                      className="absolute left-3.5 top-3.5 text-slate-500"
                      size={17}
                    />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit number"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          phone: e.target.value.replace(/\D/g, ""),
                        })
                      }
                      className="field-input pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300 ml-1">
                    Date of Birth (18+)
                  </label>
                  <input
                    type="date"
                    max={getMaxAdultDob()}
                    value={formData.dob}
                    onChange={(e) =>
                      setFormData({ ...formData, dob: e.target.value })
                    }
                    className="field-input [color-scheme:dark]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300 ml-1">
                    Gender
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) =>
                      setFormData({ ...formData, gender: e.target.value })
                    }
                    className="field-input appearance-none"
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Medical Info */}
            <div className="surface-card rounded-2xl p-6 space-y-5">
              <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <Activity size={18} className="text-teal-400" />
                Health Metrics
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300 ml-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    step="any"
                    placeholder="e.g. 70"
                    value={formData.weight}
                    onChange={(e) =>
                      setFormData({ ...formData, weight: e.target.value })
                    }
                    className="field-input tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300 ml-1">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={300}
                    step="any"
                    placeholder="e.g. 175"
                    value={formData.height}
                    onChange={(e) =>
                      setFormData({ ...formData, height: e.target.value })
                    }
                    className="field-input tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300 ml-1">
                    Blood Group
                  </label>
                  <div className="relative">
                    <Droplet
                      className="absolute left-3.5 top-3.5 text-slate-500"
                      size={16}
                    />
                    <select
                      value={formData.bloodGroup}
                      onChange={(e) =>
                        setFormData({ ...formData, bloodGroup: e.target.value })
                      }
                      className="field-input pl-10 appearance-none"
                    >
                      <option value="">Select</option>
                      {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(
                        (bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300 ml-1">
                    Chronic Conditions (comma-separated)
                  </label>
                  <AutoGrowTextarea
                    rows={2}
                    minHeight={72}
                    maxHeight={180}
                    maxLength={300}
                    value={formData.chronic}
                    onChange={(e) =>
                      setFormData({ ...formData, chronic: e.target.value })
                    }
                    placeholder="Asthma, Diabetes..."
                    className="field-input"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300 ml-1">
                    Allergies (comma-separated)
                  </label>
                  <AutoGrowTextarea
                    rows={2}
                    minHeight={72}
                    maxHeight={180}
                    maxLength={300}
                    value={formData.allergies}
                    onChange={(e) =>
                      setFormData({ ...formData, allergies: e.target.value })
                    }
                    placeholder="Peanuts, Penicillin..."
                    className="field-input"
                  />
                </div>
              </div>
            </div>
          </form>
        )}
      </div>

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
