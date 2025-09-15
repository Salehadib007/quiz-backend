const express = require("express");
const {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  getQuizzes,
  createQuiz,
  submitQuiz,
  getAdminQuizzes,
  publishQuiz,
  unpublishQuiz,
  deleteQuiz,
  getQuizAttempts,
  getUserQuizAttempts,
  getQuizAttemptDetails,
} = require("../controllers/quizController");
const { auth, requireRole } = require("../middleware/auth");
const {
  questionValidation,
  handleValidationErrors,
} = require("../middleware/validation");

const router = express.Router();

// Questions routes
router.get("/questions", auth, getQuestions);
router.post(
  "/questions",
  auth,
  requireRole("admin"),
  questionValidation,
  handleValidationErrors,
  createQuestion
);
router.put(
  "/questions/:id",
  auth,
  requireRole("admin"),
  questionValidation,
  handleValidationErrors,
  updateQuestion
);
router.delete("/questions/:id", auth, requireRole("admin"), deleteQuestion);

// Quiz routes
router.get("/quizzes", auth, getQuizzes);
router.post("/quizzes", auth, requireRole("admin"), createQuiz);
router.post("/quizzes/:id/submit", auth, submitQuiz);

router.get("/admin/quizzes", auth, requireRole("admin"), getAdminQuizzes);
router.put("/quizzes/:id/publish", auth, requireRole("admin"), publishQuiz);
router.put("/quizzes/:id/unpublish", auth, requireRole("admin"), unpublishQuiz);
router.delete("/quizzes/:id", auth, requireRole("admin"), deleteQuiz);

router.get("/quiz-attempts", auth, requireRole("admin"), getQuizAttempts);
router.get("/user/quiz-attempts", auth, getUserQuizAttempts);
router.get("/quiz-attempts/:attemptId", auth, getQuizAttemptDetails);

module.exports = router;
