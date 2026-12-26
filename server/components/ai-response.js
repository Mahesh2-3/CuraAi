/**
 * ai-response.js
 *
 * AI Chat Query Dispatcher.
 * - Handles posting chat prompts to the Python server engine.
 * - Receives responses and records conversational updates back to user databases.
 * - Logs clear diagnostics instead of swallowing errors silently.
 */

const express = require("express");
const router = express.Router();
const axios = require("axios");

const { admin, db } = require("../firebase.js");
const { getDefaultData } = require("./getdeaultData");
const { ProcessAnalysis } = require("./analysis");

async function processAiResponse(userId, conversationId) {
  const pythonUrl = (process.env.PYTHON_URL || "").trim().replace(/\/+$/, "");
  if (!pythonUrl) {
    throw new Error("PYTHON_URL environment variable is missing");
  }

  const res = await getDefaultData(userId);
  if (!res?.success) {
    throw new Error(`getDefaultData failed: ${res?.message || "unknown error"}`);
  }

  const basicInfo = res.data?.basicInfo;
  const settings = res.data?.settings || {};

  const messagesRef = db
    .collection("users")
    .doc(userId)
    .collection("conversations")
    .doc(conversationId)
    .collection("messages");

  const [snapshot, loadingSnap] = await Promise.all([
    messagesRef.orderBy("createdAt", "asc").get(),
    messagesRef
      .where("role", "==", "assistant")
      .where("status", "==", "loading")
      .orderBy("createdAt", "desc")
      .limit(1)
      .get(),
  ]);

  if (loadingSnap.empty) {
    console.warn(
      `[ai-response] No loading assistant message found for userId=${userId} conversationId=${conversationId} (total messages=${snapshot.size})`,
    );
    return { skipped: true, reason: "No loading assistant message found" };
  }

  const conversationText = snapshot.docs
    .filter((doc) => doc.data().status !== "loading")
    .map((doc) => {
      const { role, content } = doc.data();
      return `${role}: ${content}`;
    })
    .join("\n");

  const loadingDocRef = loadingSnap.docs[0].ref;

  console.log(
    `[ai-response] Calling ${pythonUrl}/chat for userId=${userId} conversationId=${conversationId} (chars=${conversationText.length})`,
  );

  const aiResponse = await axios.post(
    `${pythonUrl}/chat`,
    {
      basicInfo,
      aiBehavior: settings.aiBehavior || {},
      message: conversationText,
    },
    { timeout: 120000 },
  );

  const aiReply = aiResponse.data?.reply;
  if (!aiReply) {
    throw new Error("Python server returned an empty reply");
  }

  await loadingDocRef.update({
    content: aiReply,
    status: "done",
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // Trigger analysis after updating reply; don't fail chat response if analysis fails
  try {
    await ProcessAnalysis(userId, conversationId);
  } catch (analysisErr) {
    console.error("[ai-response] ProcessAnalysis error:", analysisErr.message);
  }

  return { skipped: false };
}

router.post("/", async (req, res) => {
  try {
    const { userId, conversationId } = req.body || {};

    if (!userId || !conversationId) {
      return res.status(400).json({ error: "Missing data" });
    }

    const result = await processAiResponse(userId, conversationId);

    return res.json({
      success: true,
      message: result?.skipped
        ? result.reason
        : "AI response processed successfully",
    });
  } catch (error) {
    console.error(
      "[ai-response] Failed:",
      error.code || "",
      error.response?.status || "",
      error.message,
    );
    return res.status(500).json({
      success: false,
      error: "AI processing failed",
      details: error.message,
    });
  }
});

module.exports = router;
