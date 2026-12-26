/**
 * report.js
 *
 * System Feedback / Bug Reports controller.
 * - Validates and escapes report payloads.
 * - Saves reports to Firestore and dispatches confirmation emails asynchronously.
 */

const express = require("express");
const router = express.Router();
const nodemailer = require("nodemailer");
const { db } = require("../firebase.js");

const ALLOWED_ISSUES = new Set(["bug", "content", "account", "other"]);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || process.env.EMAIL_USER;

const transporter = nodemailer.createTransport({
  service: "gmail",
  pool: true,
  maxConnections: 3,
  connectionTimeout: 10000,
  socketTimeout: 15000,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

router.post("/", async (req, res) => {
  try {
    const userId = typeof req.body?.userId === "string" ? req.body.userId.trim() : "";
    const userEmail = typeof req.body?.userEmail === "string" ? req.body.userEmail.trim() : "";
    const userName = typeof req.body?.userName === "string" ? req.body.userName.trim() : "";
    const issue = typeof req.body?.issue === "string" ? req.body.issue.trim() : "";
    const details = typeof req.body?.details === "string" ? req.body.details.trim() : "";

    if (!issue || !ALLOWED_ISSUES.has(issue)) {
      return res.status(400).json({ error: "Please select a valid issue category" });
    }
    if (details.length < 10) {
      return res
        .status(400)
        .json({ error: "Please provide at least 10 characters of detail" });
    }
    if (details.length > 2000) {
      return res
        .status(400)
        .json({ error: "Details must be 2000 characters or fewer" });
    }

    const reportRef = db.collection("reports").doc();
    await reportRef.set({
      userId: userId || "anonymous",
      userEmail: userEmail || "anonymous",
      userName: userName || "anonymous",
      issue,
      details,
      createdAt: new Date().toISOString(),
      status: "open",
    });

    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      const safeIssue = escapeHtml(issue);
      const safeDetails = escapeHtml(details);
      const safeName = escapeHtml(userName || "N/A");
      const safeEmail = escapeHtml(userEmail || "N/A");
      const safeUserId = escapeHtml(userId || "N/A");

      const emailPromises = [
        transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: ADMIN_EMAIL,
          subject: `New Problem Report: ${issue}`,
          html: `
            <h2>A new problem report has been submitted</h2>
            <p><strong>User ID:</strong> ${safeUserId}</p>
            <p><strong>Name:</strong> ${safeName}</p>
            <p><strong>Email:</strong> ${safeEmail}</p>
            <p><strong>Issue Category:</strong> ${safeIssue}</p>
            <p><strong>Details:</strong></p>
            <p>${safeDetails}</p>
          `,
        }),
      ];

      if (userEmail) {
        emailPromises.push(
          transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: userEmail,
            subject: "We received your report - CuraAi",
            html: `
              <h2>Thank you for reporting this issue to us!</h2>
              <p>Hi ${safeName},</p>
              <p>We've received your report regarding <strong>${safeIssue}</strong>.</p>
              <blockquote style="border-left: 4px solid #0d9488; padding-left: 10px; color: #555;">
                ${safeDetails}
              </blockquote>
              <p>Our team will look into it and get back to you as soon as possible.</p>
              <p>Best regards,<br>The CuraAi Team</p>
            `,
          }),
        );
      }

      Promise.allSettled(emailPromises).then((results) => {
        results.forEach((r) => {
          if (r.status === "rejected") {
            console.error("Report email error:", r.reason?.message);
          }
        });
      });
    }

    return res
      .status(200)
      .json({ success: true, message: "Report submitted successfully" });
  } catch (error) {
    console.error("Report submission error:", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

module.exports = router;
