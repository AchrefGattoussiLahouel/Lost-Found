import Joi from "joi";

const registerSchema = Joi.object({
  firstName: Joi.string().trim().min(2).max(50).required(),
  lastName: Joi.string().trim().min(2).max(50).required(),
  email: Joi.string().trim().email().lowercase().required(),
  password: Joi.string().min(8).max(128).required(),
  phone: Joi.string().trim().allow("").max(20),
}).unknown(false);

const loginSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
  password: Joi.string().required(),
}).unknown(false);
const forgotPasswordSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
}).unknown(false);

const resetPasswordSchema = Joi.object({
  token: Joi.string().hex().length(64).required(),
  newPassword: Joi.string().min(8).max(128).required(),
}).unknown(false);
const verifyEmailSchema = Joi.object({
  token: Joi.string().hex().length(64).required(),
}).unknown(false);

const resendVerificationSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
}).unknown(false);

export default {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationSchema,
};
