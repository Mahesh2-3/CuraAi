/**
 * firebase.js
 *
 * Node Firebase Admin Initialization.
 * - Normalizes env credentials safely (handles accidental quotes, CRLF, and escaped newlines).
 * - Grants secure server-side Firestore & Auth access.
 */

const admin = require("firebase-admin");

function stripOuterQuotes(value) {
  if (typeof value !== "string") return "";
  let s = value.trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1);
  }
  return s.trim();
}

function normalizePrivateKey(raw) {
  return stripOuterQuotes(raw)
    .replace(/\\\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\r\n/g, "\n")
    .trim();
}

if (!admin.apps.length) {
  const projectId = stripOuterQuotes(process.env.FIREBASE_PROJECT_ID);
  const clientEmail = stripOuterQuotes(process.env.FIREBASE_CLIENT_EMAIL);
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (projectId && clientEmail && rawPrivateKey) {
    const privateKey = normalizePrivateKey(rawPrivateKey);

    if (
      !privateKey.includes("BEGIN PRIVATE KEY") ||
      !privateKey.includes("END PRIVATE KEY")
    ) {
      console.error("Invalid Firebase private key format");
      throw new Error(
        "Firebase private key format is invalid. Must contain 'BEGIN PRIVATE KEY' and 'END PRIVATE KEY'",
      );
    }

    const serviceAcc = {
      projectId,
      clientEmail,
      privateKey,
    };

    try {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAcc),
      });
      console.log(
        `Firebase Admin SDK initialized successfully (projectId=${projectId}, clientEmail=${clientEmail})`,
      );
    } catch (error) {
      console.error("Firebase initialization error:", error.message);
      console.error("Error code:", error.code);
      throw new Error(
        "Failed to initialize Firebase Admin SDK: " + error.message,
      );
    }
  } else {
    const missingVars = [];
    if (!projectId) missingVars.push("FIREBASE_PROJECT_ID");
    if (!clientEmail) missingVars.push("FIREBASE_CLIENT_EMAIL");
    if (!rawPrivateKey) missingVars.push("FIREBASE_PRIVATE_KEY");
    throw new Error(
      "Missing Firebase environment variables: " + missingVars.join(", "),
    );
  }
}

const db = admin.firestore();

module.exports = { admin, db };
