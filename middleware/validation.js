const { body, validationResult } = require("express-validator");

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error("Validation failed");
    error.statusCode = 422;
    error.data = errors.array();
    return next(error);
  }
  next();
};

const registerValidation = [
  body("name")
    .trim()
    .isLength({ min: 2 })
    .withMessage("Name must be at least 2 characters long"),
  body("email")
    .isEmail()
    .withMessage("Please enter a valid email")
    .normalizeEmail(),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
  body("role")
    .optional()
    .isIn(["user", "admin"])
    .withMessage("Role must be either user or admin"),
];

const loginValidation = [
  body("email")
    .isEmail()
    .withMessage("Please enter a valid email")
    .normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

const questionValidation = [
  body("question")
    .trim()
    .isLength({ min: 5 })
    .withMessage("Question must be at least 5 characters long"),
  body("options")
    .isArray({ min: 2 })
    .withMessage("At least 2 options are required"),
  body("options.*").trim().notEmpty().withMessage("Options cannot be empty"),
  body("correctOption")
    .isInt({ min: 0 })
    .withMessage("Correct option must be a valid index"),
  body("marks").isInt({ min: 1 }).withMessage("Marks must be at least 1"),
];
module.exports = {
  handleValidationErrors,
  registerValidation,
  loginValidation,
  questionValidation,
};
