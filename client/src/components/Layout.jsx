/**
 * Layout.jsx
 *
 * Authenticated application shell with translucent slate sidebar,
 * recent conversation history, and responsive mobile header.
 */

import {
  Outlet,
  Navigate,
  useLocation,
  Link,
  useNavigate,
} from "react-router-dom";
import { useState, useEffect } from "react";
import { useAuth } from "../context/authContext";
import { useConversation } from "../context/conversationContext";
import { sidebarOptions } from "../constants/theme";
import {
  Plus,
  MessageSquare,
  Settings,
  Menu,
  X,
  Trash2,
} from "lucide-react";
import { db } from "../lib/firebaseConfig";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  deleteDoc,
} from "firebase/firestore";
import ConfirmModal from "./ConfirmModal";

export default function Layout() {
  const { user, profile, loading } = useAuth();
  const { activeConversationId, setActiveConversationId } = useConversation();
  const location = useLocation();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 768);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [chatToDelete, setChatToDelete] = useState(null);

  useEffect(() => {
    let prevWidth = window.innerWidth;
    const handleResize = () => {
      const currWidth = window.innerWidth;
      if (currWidth >= 768 && prevWidth < 768) setIsSidebarOpen(true);
      else if (currWidth < 768 && prevWidth >= 768) setIsSidebarOpen(false);
      prevWidth = currWidth;
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "users", user.uid, "conversations"),
      orderBy("updatedAt", "desc"),
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setConversations(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        setConversationsLoading(false);
      },
      () => setConversationsLoading(false),
    );
    return unsubscribe;
  }, [user]);

  const handleNewChat = () => {
    setActiveConversationId(null);
    if (location.pathname !== "/") navigate("/");
    if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  const handleSelectChat = (id) => {
    setActiveConversationId(id);
    if (location.pathname !== "/") navigate("/");
    if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  const handleDeleteChat = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    setChatToDelete(id);
    setIsConfirmModalOpen(true);
  };

  const confirmDeleteChat = async () => {
    if (!user || !chatToDelete) return;
    try {
      if (activeConversationId === chatToDelete) {
        setActiveConversationId(null);
        if (location.pathname !== "/") navigate("/");
      }
      await deleteDoc(
        doc(db, "users", user.uid, "conversations", chatToDelete),
      );
    } catch (error) {
      console.error("Failed to delete conversation:", error);
    } finally {
      setChatToDelete(null);
      setIsConfirmModalOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen app-bg text-slate-100 overflow-hidden">
        <aside className="hidden md:flex flex-col w-64 border-r border-white/[0.06] bg-[#0E1420]/90 h-full p-4">
          <div className="flex items-center gap-3 mb-7">
            <div className="w-9 h-9 rounded-xl bg-white/[0.06] animate-pulse" />
            <div className="h-5 w-24 bg-white/[0.06] rounded animate-pulse" />
          </div>
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-10 w-full bg-white/[0.04] rounded-xl animate-pulse"
              />
            ))}
          </div>
        </aside>
        <main className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-teal-500/20 border-t-teal-400 rounded-full animate-spin" />
        </main>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="flex h-screen app-bg text-slate-100 overflow-hidden relative">
      {isSidebarOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-xs z-20"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed flex flex-col w-64 border-r border-white/[0.06] bg-[#0D1320]/95 backdrop-blur-xl h-full p-4 z-30 transition-transform duration-300 ease-out ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between mb-6 px-1">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/images/logo.png"
              alt="CuraAi"
              className="w-9 h-9 rounded-xl border border-white/10 object-cover shrink-0"
            />
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold text-white leading-none">
                CuraAi
              </h1>
              <p className="text-[10px] uppercase tracking-[0.16em] text-teal-400/90 mt-1">
                Health Studio
              </p>
            </div>
          </Link>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex flex-col overflow-hidden h-full">
          <div className="space-y-1 shrink-0">
            {sidebarOptions.map((item) => {
              const isActive =
                item.link === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(item.link);
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  to={item.link}
                  onClick={() =>
                    window.innerWidth < 768 && setIsSidebarOpen(false)
                  }
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm ${
                    isActive
                      ? "bg-teal-500/12 text-teal-300 border border-teal-400/20 font-medium"
                      : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] border border-transparent"
                  }`}
                >
                  <Icon
                    size={18}
                    className={isActive ? "text-teal-400" : "text-slate-400"}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="flex flex-col mt-5 pt-4 border-t border-white/[0.06] flex-1 overflow-hidden">
            <button
              onClick={handleNewChat}
              className="btn-primary flex shrink-0 w-full items-center justify-center gap-2 px-3 py-2.5 text-sm mb-4"
            >
              <Plus size={17} />
              <span>New Consultation</span>
            </button>

            <div className="px-2 mb-2">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.14em]">
                Recent Chats
              </span>
            </div>

            <div className="space-y-1 flex-1 overflow-y-auto hide-scrollbar pb-2">
              {conversationsLoading ? (
                [1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/[0.03] animate-pulse"
                  >
                    <div className="w-3.5 h-3.5 rounded bg-white/10 shrink-0" />
                    <div className="h-3 bg-white/10 rounded w-full" />
                  </div>
                ))
              ) : conversations.length === 0 ? (
                <p className="text-xs text-slate-500 px-3 py-2">
                  No conversations yet.
                </p>
              ) : (
                conversations.map((chat) => {
                  const isActive =
                    activeConversationId === chat.id &&
                    location.pathname === "/";
                  return (
                    <button
                      key={chat.id}
                      onClick={() => handleSelectChat(chat.id)}
                      className={`group flex w-full items-center gap-2.5 px-3 py-2 rounded-lg transition-colors text-left shrink-0 ${
                        isActive
                          ? "bg-white/[0.08] text-white font-medium"
                          : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]"
                      }`}
                    >
                      <MessageSquare size={14} className="shrink-0 opacity-70" />
                      <span className="truncate text-xs flex-1">
                        {chat.title || "New Chat"}
                      </span>
                      <div
                        onClick={(e) => handleDeleteChat(e, chat.id)}
                        className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition-all p-1 rounded hover:bg-rose-500/10 shrink-0"
                        title="Delete chat"
                      >
                        <Trash2 size={13} />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </nav>

        <div className="mt-auto pt-3 border-t border-white/[0.06] shrink-0 space-y-1">
          <Link
            to="/profile/settings"
            onClick={() => window.innerWidth < 768 && setIsSidebarOpen(false)}
            className={`flex w-full items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-sm ${
              location.pathname.startsWith("/profile/settings")
                ? "bg-white/[0.08] text-white font-medium"
                : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
            }`}
          >
            <Settings size={18} />
            <span>Settings</span>
          </Link>

          <Link
            to="/profile"
            onClick={() => window.innerWidth < 768 && setIsSidebarOpen(false)}
            className="flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-white/[0.05] transition-colors w-full"
          >
            <img
              src={
                profile?.profileImage ||
                user.photoURL ||
                "/images/defaultProfile.jpg"
              }
              alt="Profile"
              className="w-9 h-9 rounded-full border border-white/15 object-cover shrink-0"
            />
            <div className="flex flex-col min-w-0 flex-1">
              <span className="font-medium text-sm text-slate-100 truncate">
                {profile?.name ||
                  profile?.fullName ||
                  user?.displayName ||
                  "User"}
              </span>
              <span className="text-[11px] text-slate-500 truncate">
                {user?.email}
              </span>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main
        className={`flex-1 relative flex flex-col h-screen overflow-hidden transition-all duration-300 ${
          isSidebarOpen ? "md:ml-64" : "ml-0"
        }`}
      >
        {!isSidebarOpen && (
          <>
            <div className="hidden md:block absolute top-4 left-4 z-20">
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="p-2.5 rounded-xl surface-card text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
                aria-label="Open sidebar"
              >
                <Menu size={20} />
              </button>
            </div>

            <div className="md:hidden flex items-center justify-between px-4 py-3 bg-[#0D1320]/90 backdrop-blur-md border-b border-white/[0.06] z-20 shrink-0">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setIsSidebarOpen(true)}
                  className="p-1.5 rounded-lg bg-white/[0.05] text-slate-300 hover:text-white border border-white/10"
                  aria-label="Open sidebar"
                >
                  <Menu size={18} />
                </button>
                <span className="font-display text-base font-bold text-white">
                  CuraAi
                </span>
              </div>
              <Link to="/profile">
                <img
                  src={
                    profile?.profileImage ||
                    user.photoURL ||
                    "/images/defaultProfile.jpg"
                  }
                  alt="Profile"
                  className="w-8 h-8 rounded-full border border-white/15 object-cover"
                />
              </Link>
            </div>
          </>
        )}

        <div className="flex-1 overflow-y-auto w-full relative z-10">
          <Outlet />
        </div>
      </main>

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        onClose={() => {
          setIsConfirmModalOpen(false);
          setChatToDelete(null);
        }}
        onConfirm={confirmDeleteChat}
        title="Delete Conversation"
        message="Are you sure you want to delete this conversation? This action cannot be undone."
      />
    </div>
  );
}
