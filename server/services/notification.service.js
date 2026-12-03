import Notification from "../models/Notification.js";
import User from "../models/User.js";

// Notifications are a side-effect: a failure here must never break the main request.
export const notifyMany = async (userIds, payload) => {
  try {
    if (!userIds.length) return;
    await Notification.insertMany(userIds.map((user) => ({ user, ...payload })));
  } catch (err) {
    console.error("Notification error:", err.message);
  }
};

export const notifyUser = (userId, payload) => notifyMany([userId], payload);

export const notifyRole = async (role, payload) => {
  const users = await User.find({ role, isActive: true }).select("_id");
  return notifyMany(users.map((u) => u._id), payload);
};
