/**
 * Profile.jsx
 *
 * User Profile View with elevated hero card, tabular stat tiles,
 * and refined medical summary cards.
 */

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { db } from "../lib/firebaseConfig";
import { doc, onSnapshot } from "firebase/firestore";
import {
  Settings,
  Edit3,
  LogOut,
  ChevronRight,
  Activity,
  Droplet,
  Calendar,
  User,
} from "lucide-react";

const calculateAge = (dob) => {
  if (!dob) return "N/A";
  const dobDate = new Date(dob);
  if (Number.isNaN(dobDate.getTime())) return "N/A";
  const today = new Date();
  if (dobDate > today) return "N/A";
  let age = today.getFullYear() - dobDate.getFullYear();
  const m = today.getMonth() - dobDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dobDate.getDate())) {
    age--;
  }
  return age;
};

export default function Profile() {
  const { user, logout } = useAuth();
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(doc(db, "users", user.uid), (snap) => {
      setUserData(snap.data() || null);
    });
    return unsubscribe;
  }, [user]);

  const stats = [
    { label: "Age", value: calculateAge(userData?.dob), icon: Calendar },
    {
      label: "Gender",
      value: userData?.gender
        ? userData.gender.charAt(0).toUpperCase() + userData.gender.slice(1)
        : "N/A",
      icon: User,
    },
    {
      label: "Weight",
      value: userData?.weight ? `${userData.weight} kg` : "N/A",
    },
    {
      label: "Height",
      value: userData?.height ? `${userData.height} cm` : "N/A",
    },
  ];

  return (
    <div className="flex flex-col h-full app-bg p-4 md:p-6 lg:p-10 overflow-y-auto w-full">
      <div className="max-w-3xl w-full mx-auto animate-fade-up">
        <div className="mb-8">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-white">
            Profile
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Manage your health snapshot, personal details, and preferences.
          </p>
        </div>

        {/* Hero User Card */}
        <div className="surface-card rounded-3xl p-6 sm:p-7 mb-6 relative overflow-hidden">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-teal-500/10 blur-2xl pointer-events-none" />
          <div className="relative z-10 flex items-start sm:items-center gap-5 flex-col sm:flex-row">
            <img
              src={
                userData?.profileImage ||
                user?.photoURL ||
                "/images/defaultProfile.jpg"
              }
              alt="Profile"
              className="w-20 h-20 rounded-2xl border-2 border-teal-400/30 object-cover shrink-0 shadow-lg"
            />
            <div className="flex-1 min-w-0 w-full">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                {userData?.name ||
                  userData?.fullName ||
                  user?.displayName ||
                  "User"}
              </h2>
              <p className="text-slate-400 text-sm truncate mb-4">
                {user?.email}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {stats.map(({ label, value }) => (
                  <div
                    key={label}
                    className="bg-white/[0.04] border border-white/[0.06] rounded-xl px-3.5 py-2.5"
                  >
                    <span className="text-[11px] text-slate-500 uppercase tracking-wider font-medium block">
                      {label}
                    </span>
                    <p className="text-sm text-white font-semibold mt-0.5 tabular-nums">
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Medical Info */}
        <div className="surface-card rounded-2xl p-6 mb-6">
          <h3 className="font-display text-base font-semibold text-white mb-5 flex items-center gap-2">
            <Activity size={18} className="text-teal-400" />
            Medical Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <span className="text-xs text-slate-400 block mb-2">
                Blood Group
              </span>
              <div className="inline-flex items-center gap-2 bg-teal-500/10 border border-teal-400/20 rounded-xl px-3.5 py-1.5 text-teal-300 font-semibold text-sm">
                <Droplet size={15} />
                {userData?.bloodGroup || "Not specified"}
              </div>
            </div>

            <div>
              <span className="text-xs text-slate-400 block mb-2">
                Chronic Conditions
              </span>
              <div className="flex flex-wrap gap-2">
                {userData?.chronic?.length > 0 ? (
                  userData.chronic.map((condition, idx) => (
                    <span
                      key={idx}
                      className="bg-white/[0.05] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-slate-200"
                    >
                      {condition}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-500 text-xs italic">
                    None specified
                  </span>
                )}
              </div>
            </div>

            <div>
              <span className="text-xs text-slate-400 block mb-2">
                Allergies
              </span>
              <div className="flex flex-wrap gap-2">
                {userData?.allergies?.length > 0 ? (
                  userData.allergies.map((allergy, idx) => (
                    <span
                      key={idx}
                      className="bg-rose-500/10 border border-rose-500/25 text-rose-300 rounded-lg px-2.5 py-1 text-xs"
                    >
                      {allergy}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-500 text-xs italic">
                    None specified
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="surface-card rounded-2xl divide-y divide-white/[0.06] overflow-hidden">
          <Link
            to="/profile/edit"
            className="flex items-center justify-between p-4 sm:p-5 hover:bg-white/[0.04] transition-colors group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 bg-teal-500/10 border border-teal-400/20 rounded-xl flex items-center justify-center">
                <Edit3 className="text-teal-400" size={18} />
              </div>
              <div>
                <p className="font-medium text-sm text-white">Edit Profile</p>
                <p className="text-xs text-slate-500">
                  Update photo, metrics, and medical details
                </p>
              </div>
            </div>
            <ChevronRight
              className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all"
              size={18}
            />
          </Link>

          <Link
            to="/profile/settings"
            className="flex items-center justify-between p-4 sm:p-5 hover:bg-white/[0.04] transition-colors group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 bg-sky-500/10 border border-sky-400/20 rounded-xl flex items-center justify-center">
                <Settings className="text-sky-400" size={18} />
              </div>
              <div>
                <p className="font-medium text-sm text-white">Settings</p>
                <p className="text-xs text-slate-500">
                  AI behavior, data control, and support
                </p>
              </div>
            </div>
            <ChevronRight
              className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all"
              size={18}
            />
          </Link>

          <button
            onClick={logout}
            className="w-full flex items-center gap-3.5 p-4 sm:p-5 hover:bg-rose-500/10 transition-colors text-left"
          >
            <div className="w-10 h-10 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center justify-center">
              <LogOut className="text-rose-400" size={18} />
            </div>
            <span className="font-medium text-sm text-rose-400">Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
}
