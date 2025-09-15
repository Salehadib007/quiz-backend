const express = require("express");
const {
  register,
  login,
  verifyToken,
} = require("../controllers/authController");
const { auth } = require("../middleware/auth");
const {
  registerValidation,
  loginValidation,
  handleValidationErrors,
} = require("../middleware/validation");

const router = express.Router();

router.post("/register", registerValidation, handleValidationErrors, register);
router.post("/login", loginValidation, handleValidationErrors, login);
router.get("/verify", auth, verifyToken);

module.exports = router;
