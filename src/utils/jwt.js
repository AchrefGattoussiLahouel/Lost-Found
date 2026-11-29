import jwt from "jsonwebtoken";
import crypto from "node:crypto";

const generateToken = (userId) => {
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: userId.toString(),
    jwtid: crypto.randomUUID(),
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
};

export default generateToken;