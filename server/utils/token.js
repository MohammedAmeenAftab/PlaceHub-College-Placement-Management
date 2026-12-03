import jwt from "jsonwebtoken";

const cookieOptions = () => {
  const prod = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: prod,
    // "lax" blocks cross-site requests from carrying the cookie (CSRF protection). Only use "none" if the frontend and
    // API are on different sites with no proxy in between (COOKIE_SAMESITE=none); it requires HTTPS.
    sameSite: process.env.COOKIE_SAMESITE === "none" ? "none" : "lax",
  };
};

export const setAuthCookie = (res, userId) => {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
  res.cookie("token", token, { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
};

export const clearAuthCookie = (res) => res.clearCookie("token", cookieOptions());
