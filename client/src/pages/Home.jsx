/**
 * Home.jsx
 *
 * Primary AI consultation workspace with real-time Firestore messaging,
 * starter prompts, normalized Markdown output, and auto-growing input.
 */

import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/authContext";
import { useConversation } from "../context/conversationContext";
import { db } from "../lib/firebaseConfig";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  addDoc,
} from "firebase/firestore";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Send, Sparkles, ShieldCheck } from "lucide-react";
import ChatAttachment from "../components/ChatAttachment";
import AutoGrowTextarea from "../components/AutoGrowTextarea";
import { normalizeMarkdown } from "../utils/normalizeMarkdown";

const MAX_MESSAGE_LENGTH = 2000;

const STARTER_PROMPTS = [
  "What are safe home remedies for a winter cold?",
  "I have a mild headache since morning — what should I check?",
  "How can I improve my sleep routine naturally?",
  "Which foods help recover faster from seasonal fever?",
];

export default function Home() {
  const { activeConversationId, setActiveConversationId } = useConversation();
  const { user, profile } = useAuth();

  const [userMsg, setUserMsg] = useState("");
  const [messages, setMessages] = useState([]);
  const [inputError, setInputError] = useState("");

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!user || !activeConversationId) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(
        db,
        "users",
        user.uid,
        "conversations",
        activeConversationId,
        "messages",
      ),
      orderBy("createdAt", "asc"),
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map((d) => ({
        id: d.id,
        role: d.data().role,
        message: d.data().content,
        attachment: d.data().attachment,
        status: d.data().status,
      }));
      setMessages(msgs);
      setTimeout(scrollToBottom, 100);
    });

    return unsubscribe;
  }, [activeConversationId, user]);

  async function sendMessageText(rawText) {
    if (!user) return;
    const content = rawText.trim();
    if (!content) return;
    if (content.length > MAX_MESSAGE_LENGTH) {
      setInputError(`Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);
      return;
    }

    setInputError("");
    setUserMsg("");

    const tempId = `temp-${Math.random().toString(36).substring(2, 11)}`;
    setMessages((prev) => [
      ...prev,
      { id: tempId, role: "user", message: content, attachment: null },
      {
        id: `loading-${tempId}`,
        role: "assistant",
        message: "Ai is typing...",
        attachment: null,
        status: "loading",
      },
    ]);

    let conversationId = activeConversationId;

    if (!conversationId) {
      const convoRef = doc(collection(db, "users", user.uid, "conversations"));
      await setDoc(convoRef, {
        title: content.slice(0, 48),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      conversationId = convoRef.id;
      setActiveConversationId(conversationId);
    }

    const convoRef = doc(
      db,
      "users",
      user.uid,
      "conversations",
      conversationId,
    );
    const convoSnap = await getDoc(convoRef);
    if (convoSnap.exists() && convoSnap.data().title === "New Chat") {
      await setDoc(
        convoRef,
        { title: content.slice(0, 48), updatedAt: serverTimestamp() },
        { merge: true },
      );
    }

    const msgsCol = collection(
      db,
      "users",
      user.uid,
      "conversations",
      conversationId,
      "messages",
    );

    await Promise.all([
      addDoc(msgsCol, {
        role: "user",
        content,
        attachment: null,
        createdAt: serverTimestamp(),
      }),
      addDoc(msgsCol, {
        role: "assistant",
        content: "Ai is typing...",
        status: "loading",
        createdAt: serverTimestamp(),
      }),
      setDoc(convoRef, { updatedAt: serverTimestamp() }, { merge: true }),
    ]);

    const ipAddress = import.meta.env.VITE_SERVER_URL;
    try {
      const response = await fetch(`${ipAddress}/ai-response`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid, conversationId }),
      });
      if (!response.ok) {
        console.error("AI service responded with error status:", response.status);
      }
    } catch (error) {
      console.error("Network error triggering AI response:", error);
    }
  }

  const handleSend = (e) => {
    if (e) e.preventDefault();
    sendMessageText(userMsg);
  };

  const firstName = (profile?.name || user?.displayName || "").split(" ")[0];

  return (
    <div className="flex flex-col h-full absolute inset-0 app-bg">
      {/* Empty Welcome View */}
      {!activeConversationId && messages.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 overflow-y-auto">
          <div className="max-w-2xl w-full text-center animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/10 border border-teal-400/20 text-teal-300 text-xs font-medium mb-6">
              <Sparkles size={13} />
              <span>Personalized AI Health Assistant</span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight mb-3">
              {firstName
                ? `How are you feeling, ${firstName}?`
                : "How are you feeling today?"}
            </h2>
            <p className="text-slate-400 text-sm sm:text-base max-w-lg mx-auto mb-9 leading-relaxed">
              Describe your symptoms, ask wellness questions, or review next
              steps tailored to your profile and preferences.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessageText(prompt)}
                  className="surface-card rounded-2xl p-4 text-sm text-slate-200 hover:border-teal-400/35 hover:bg-teal-500/[0.06] transition-all text-left group"
                >
                  <span className="group-hover:text-white transition-colors">
                    {prompt}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Messages List */
        <div className="flex-1 max-w-4xl w-full mx-auto overflow-y-auto px-4 sm:px-6 py-6 space-y-6">
          {messages.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col w-full animate-fade-up ${
                item.role === "user" ? "items-end" : "items-start"
              }`}
            >
              {item.attachment && <ChatAttachment attachment={item.attachment} />}

              <div
                className={`px-5 py-3.5 mt-1 text-[15px] leading-relaxed ${
                  item.role === "user"
                    ? "bg-gradient-to-br from-teal-600 to-cyan-600 text-white rounded-2xl rounded-tr-sm max-w-[85%] md:max-w-[75%] shadow-[0_8px_24px_-10px_rgba(20,184,166,0.5)]"
                    : "surface-card text-slate-100 rounded-2xl rounded-tl-sm max-w-[95%] md:max-w-[85%]"
                }`}
              >
                {item.role === "user" ? (
                  <p className="whitespace-pre-wrap">{item.message}</p>
                ) : item.status !== "loading" &&
                  item.message !== "Ai is typing..." ? (
                  <div className="prose-clinical">
                    <Markdown remarkPlugins={[remarkGfm]}>
                      {normalizeMarkdown(item.message)}
                    </Markdown>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 py-1">
                    <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                    <span className="w-2 h-2 rounded-full bg-teal-400/70 animate-pulse [animation-delay:150ms]" />
                    <span className="w-2 h-2 rounded-full bg-teal-400/40 animate-pulse [animation-delay:300ms]" />
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Composer Dock */}
      <div className="px-4 pb-4 pt-2 shrink-0">
        <div className="max-w-4xl mx-auto">
          {inputError && (
            <p className="text-xs text-rose-400 mb-2 ml-2">{inputError}</p>
          )}
          <form
            onSubmit={handleSend}
            className="flex items-end gap-2 surface-card rounded-2xl p-2 focus-within:border-teal-400/50 focus-within:ring-2 focus-within:ring-teal-500/15 transition-all"
          >
            <AutoGrowTextarea
              value={userMsg}
              onChange={(e) => {
                setUserMsg(e.target.value);
                if (inputError) setInputError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              minHeight={44}
              maxHeight={160}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Describe your symptoms or ask a health question..."
              className="w-full bg-transparent text-slate-100 px-3 py-2.5 text-sm focus:outline-none placeholder:text-slate-500 block"
              rows={1}
            />
            <button
              type="submit"
              disabled={!userMsg.trim()}
              aria-label="Send message"
              className="btn-primary flex-shrink-0 p-3 rounded-xl"
            >
              <Send size={18} />
            </button>
          </form>
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 mt-2.5">
            <ShieldCheck size={12} className="text-teal-500/70" />
            CuraAi provides informational guidance — verify medical advice with
            a qualified professional.
          </p>
        </div>
      </div>
    </div>
  );
}
