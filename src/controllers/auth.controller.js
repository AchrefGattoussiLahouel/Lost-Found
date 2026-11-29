import userService from "../services/user.service.js";

const register = async (req, res) => {
  const result = await userService.register(req.validated.body);

  return res.status(201).json({
    message: "Account created successfully.",
    data: result,
  });
};

const login = async (req, res) => {
  const result = await userService.login(req.validated.body);

  return res.status(200).json({
    message: "Login successful.",
    data: result,
  });
};

const getMe = async (req, res) => {
  return res.status(200).json({
    data: {
      user: req.user,
    },
  });
};
const forgotPassword = async (req, res) => {
  const result = await userService.forgotPassword(req.validated.body.email);
  return res.status(200).json(result);
};

const resetPassword = async (req, res) => {
  const { token, newPassword } = req.validated.body;
  const result = await userService.resetPassword(token, newPassword);
  return res.status(200).json(result);
};
const logout = async (req, res) => {
  const result = await userService.logout(req.auth);
  return res.status(200).json(result);
};

const verifyEmail = async (req, res) => {
  const result = await userService.verifyEmail(req.validated.body.token);
  return res.status(200).json(result);
};
const resendVerification = async (req, res) => {
  const result = await userService.resendVerification(req.validated.body.email);
  return res.status(200).json(result);
};
export default {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  logout,
  verifyEmail,
  resendVerification,
};
