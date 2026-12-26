/**
 * getdeaultData.js
 * 
 * Default Config Fetcher.
 * - Queries and falls back to base profile metadata values if empty parameters are encountered.
 */

const { admin, db } = require("../firebase.js");

async function getDefaultData(userId) {
  try {
    if (!userId) {
      return {
        success: false,
        data: {},
        message: "userId not found",
      };
    }

    const userDoc = await db.collection("users").doc(userId).get();

    if (!userDoc.exists) {
      console.warn(`[getDefaultData] User document not found for userId=${userId}`);
      return {
        success: false,
        data: {},
        message: "User not found",
      };
    }

    const userData = userDoc.data();

    // ✅ Build basicInfo explicitly
    const basicInfo = {
      name: userData.name || "",
      gender: userData.gender || "",
      dob: userData.dob || "",
      bloodGroup: userData.bloodGroup || "",
      height: userData.height || "",
      weight: userData.weight || "",
      allergies: userData.allergies || [],
      phone: userData.phone || "",
      email: userData.email || "",
    };

    const settingsSnap = await db
      .collection("users")
      .doc(userId)
      .collection("settings")
      .doc("preferences")
      .get();

    const settings = settingsSnap.exists ? settingsSnap.data() : {};

    return {
      success: true,
      data: { basicInfo, settings },
      message: "fetched data sucessfully",
    };
  } catch (error) {
    console.error(`[getDefaultData] Failed for userId=${userId}:`, error.code || "", error.message);
    return {
      success: false,
      data: {},
      message: error.message || "Internal Server Error",
    };
  }
}

module.exports = { getDefaultData };
