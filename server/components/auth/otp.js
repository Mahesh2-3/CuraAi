/**
 * otp.js
 *
 * Nodemailer OTP Service.
 * - Generates cryptographically strong 6-digit verification codes.
 * - Uses pooled SMTP connections and non-blocking dispatch for low latency.
 * - Validates emails, OTP format, and password length strictly.
 */

const crypto = require("crypto");
const express = require("express");
const router = express.Router();
const nodemailer = require("nodemailer");
const { admin, db } = require("../../firebase.js");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_RE = /^\d{6}$/;

// Pooled Nodemailer configuration with timeouts to avoid slow handshakes
const transporter = nodemailer.createTransport({
  service: "gmail",
  pool: true,
  maxConnections: 5,
  maxMessages: 100,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

router.post("/send-otp", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "A valid email is required" });
    }

    // Cryptographically strong 6-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString();

    // Store in Firestore with a 10 minute expiration
    try {
      await db
        .collection("otps")
        .doc(email)
        .set({
          otp,
          expiresAt: admin.firestore.Timestamp.fromDate(
            new Date(Date.now() + 10 * 60 * 1000),
          ),
        });
    } catch (firestoreError) {
      console.error("Firestore OTP Store Error:", firestoreError.message);
      return res.status(500).json({
        error: "Failed to store OTP",
      });
    }

    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Your CuraAi Verification Code",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f9f9f9; padding: 20px; border-radius: 10px;">
            <h2 style="color: #0d9488; text-align: center;">CuraAi Verification</h2>
            <p style="font-size: 16px; color: #333;">Hello,</p>
            <p style="font-size: 16px; color: #333;">Your verification code is:</p>
            <div style="background-color: #ffffff; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0; border: 1px solid #e0e0e0;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #0f172a;">${otp}</span>
            </div>
            <p style="font-size: 14px; color: #666;">This code is valid for 10 minutes.</p>
            <p style="font-size: 14px; color: #666; margin-top: 30px;">If you didn't request this, you can safely ignore this email.</p>
            <hr style="border: none; border-top: 1px solid #ddd; margin-top: 20px;" />
            <p style="font-size: 12px; color: #999; text-align: center;">CuraAi Healthcare Assistant</p>
          </div>
        `,
      };

      // Dispatch email asynchronously so SMTP latency does not block the response
      transporter.sendMail(mailOptions).catch((mailError) => {
        console.error("Failed to send OTP email:", mailError.message);
      });
    } else {
      return res
        .status(500)
        .json({ error: "Email service is not configured on the server" });
    }

    return res
      .status(200)
      .json({ success: true, message: "OTP sent successfully" });
  } catch (error) {
    console.error("Send OTP Error:", error.message);
    return res
      .status(500)
      .json({ error: "Failed to send OTP", details: error.message });
  }
});

router.post("/verify-otp", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";

    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "A valid email is required" });
    }
    if (!OTP_RE.test(otp)) {
      return res.status(400).json({ error: "OTP must be a 6-digit number" });
    }

    const docRef = db.collection("otps").doc(email);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return res
        .status(400)
        .json({ error: "No OTP request found for this email" });
    }

    const data = docSnap.data();

    if (data.expiresAt.toDate() < new Date()) {
      docRef.delete().catch(() => {});
      return res
        .status(400)
        .json({ error: "OTP has expired. Please request a new one." });
    }

    if (data.otp !== otp) {
      return res.status(400).json({ error: "Invalid OTP" });
    }

    docRef.delete().catch(() => {});

    return res
      .status(200)
      .json({ success: true, message: "OTP verified successfully" });
  } catch (error) {
    console.error("Verify OTP Error:", error.message);
    return res.status(500).json({ error: "Failed to verify OTP" });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";
    const newPassword =
      typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "A valid email is required" });
    }
    if (!OTP_RE.test(otp)) {
      return res.status(400).json({ error: "OTP must be a 6-digit number" });
    }
    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters" });
    }

    const docRef = db.collection("otps").doc(email);

    // Fetch OTP doc and Firebase Auth user in parallel to cut round-trip latency
    const [docSnap, userRecord] = await Promise.all([
      docRef.get(),
      admin.auth().getUserByEmail(email),
    ]);

    if (!docSnap.exists) {
      return res
        .status(400)
        .json({ error: "No OTP request found for this email" });
    }

    const data = docSnap.data();

    if (data.expiresAt.toDate() < new Date()) {
      docRef.delete().catch(() => {});
      return res
        .status(400)
        .json({ error: "OTP has expired. Please request a new one." });
    }

    if (data.otp !== otp) {
      return res.status(400).json({ error: "Invalid OTP" });
    }

    // Update password and delete OTP doc in parallel
    await Promise.all([
      admin.auth().updateUser(userRecord.uid, { password: newPassword }),
      docRef.delete(),
    ]);

    return res
      .status(200)
      .json({ success: true, message: "Password updated successfully" });
  } catch (error) {
    console.error("Reset Password Error:", error.message);
    if (error.code === "auth/user-not-found") {
      return res.status(404).json({ error: "No account found with this email" });
    }
    return res
      .status(500)
      .json({ error: "Failed to reset password", details: error.message });
  }
});

router.post("/delete-account", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);

    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "A valid email is required" });
    }

    const userRecord = await admin.auth().getUserByEmail(email);
    const uid = userRecord.uid;

    await Promise.all([
      db.collection("users").doc(uid).delete(),
      admin.auth().deleteUser(uid),
    ]);

    return res
      .status(200)
      .json({ success: true, message: "Account deleted successfully" });
  } catch (error) {
    console.error("Delete Account Error:", error.message);
    return res
      .status(500)
      .json({ error: "Failed to delete account", details: error.message });
  }
});

module.exports = router;
