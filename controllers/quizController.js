const Question = require("../models/Question");
const Quiz = require("../models/Quiz");
const QuizAttempt = require("../models/QuizAttempt");
const User = require("../models/User");
const calculateScore = require("../utils/calculateScore");

// Questions
exports.getQuestions = async (req, res, next) => {
  try {
    const questions = await Question.find({ isActive: true })
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.json(questions);
  } catch (error) {
    next(error);
  }
};

exports.createQuestion = async (req, res, next) => {
  try {
    console.log("Request body:", req.body); // Debug log
    console.log("User ID:", req.user._id); // Debug log

    const { question, options, correctOption, marks } = req.body;

    // Validate correct option index
    if (correctOption >= options.length) {
      console.log("Correct option validation failed"); // Debug log
      const error = new Error("Correct option index is out of bounds");
      error.statusCode = 422;
      throw error;
    }

    // Validate that all options are provided and not empty
    const validOptions = options.filter((opt) => opt && opt.trim() !== "");
    if (validOptions.length < 2) {
      console.log("Options validation failed"); // Debug log
      const error = new Error("At least 2 non-empty options are required");
      error.statusCode = 422;
      throw error;
    }

    const newQuestion = new Question({
      question: question.trim(),
      options: validOptions,
      correctOption: parseInt(correctOption),
      marks: parseInt(marks),
      createdBy: req.user._id,
    });

    await newQuestion.save();
    await newQuestion.populate("createdBy", "name email");

    console.log("Question created successfully:", newQuestion); // Debug log
    res.status(201).json(newQuestion);
  } catch (error) {
    console.error("Error in createQuestion:", error); // Detailed error log
    next(error);
  }
};

exports.updateQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { question, options, correctOption, marks } = req.body;

    // Find question
    const existingQuestion = await Question.findById(id);
    if (!existingQuestion) {
      const error = new Error("Question not found");
      error.statusCode = 404;
      throw error;
    }

    // Check if user owns the question or is admin
    if (
      existingQuestion.createdBy.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      const error = new Error("Not authorized to update this question");
      error.statusCode = 403;
      throw error;
    }

    // Validate correct option index
    if (correctOption >= options.length) {
      const error = new Error("Correct option index is out of bounds");
      error.statusCode = 422;
      throw error;
    }

    existingQuestion.question = question;
    existingQuestion.options = options;
    existingQuestion.correctOption = correctOption;
    existingQuestion.marks = marks;

    await existingQuestion.save();
    await existingQuestion.populate("createdBy", "name email");

    res.json(existingQuestion);
  } catch (error) {
    next(error);
  }
};

exports.deleteQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Find question
    const question = await Question.findById(id);
    if (!question) {
      const error = new Error("Question not found");
      error.statusCode = 404;
      throw error;
    }

    // Check if user owns the question or is admin
    if (
      question.createdBy.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      const error = new Error("Not authorized to delete this question");
      error.statusCode = 403;
      throw error;
    }

    // Soft delete by setting isActive to false
    question.isActive = false;
    await question.save();

    res.json({ message: "Question deleted successfully" });
  } catch (error) {
    next(error);
  }
};

// Quizzes
exports.getQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({ isPublished: true })
      .populate("createdBy", "name email")
      .populate("questions")
      .sort({ createdAt: -1 });

    res.json(quizzes);
  } catch (error) {
    next(error);
  }
};

exports.createQuiz = async (req, res, next) => {
  try {
    const { title, description, questions } = req.body;

    const quiz = new Quiz({
      title,
      description,
      questions,
      createdBy: req.user._id,
    });

    await quiz.save();

    // Populate the questions and createdBy fields
    await quiz.populate("questions");
    await quiz.populate("createdBy", "name email");

    res.status(201).json(quiz);
  } catch (error) {
    next(error);
  }
};

exports.submitQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { answers } = req.body;

    // Find quiz
    const quiz = await Quiz.findById(id).populate("questions");
    if (!quiz) {
      const error = new Error("Quiz not found");
      error.statusCode = 404;
      throw error;
    }

    // Check if user has already attempted this quiz
    const existingAttempt = await QuizAttempt.findOne({
      user: req.user._id,
      quiz: id,
    });

    if (existingAttempt) {
      const error = new Error("You have already attempted this quiz");
      error.statusCode = 409;
      throw error;
    }

    // Calculate score and prepare detailed answers
    const result = calculateScore(quiz.questions, answers);

    // Prepare detailed answers with question data
    const detailedAnswers = quiz.questions.map((question, index) => {
      const userAnswer = answers[index];
      const isCorrect = userAnswer === question.correctOption;

      return {
        question: question._id,
        selectedOption: userAnswer,
        correctOption: question.correctOption,
        options: question.options,
        questionText: question.question,
        isCorrect: isCorrect,
        marksObtained: isCorrect ? 1 : -1.25,
      };
    });

    // Create quiz attempt
    const quizAttempt = new QuizAttempt({
      user: req.user._id,
      quiz: id,
      answers: detailedAnswers,
      score: result.score,
      correctAnswers: result.correctAnswers,
      wrongAnswers: result.wrongAnswers,
      unanswered: result.unanswered,
    });

    await quizAttempt.save();

    // Update user's total score
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { totalScore: result.score },
      $push: {
        quizzesAttempted: {
          quiz: id,
          score: result.score,
          attemptId: quizAttempt._id,
        },
      },
    });

    res.json({
      score: result.score,
      correctAnswers: result.correctAnswers,
      wrongAnswers: result.wrongAnswers,
      unanswered: result.unanswered,
      attemptId: quizAttempt._id,
    });
  } catch (error) {
    next(error);
  }
};

exports.getAdminQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({ createdBy: req.user._id })
      .populate("questions")
      .sort({ createdAt: -1 });

    res.json(quizzes);
  } catch (error) {
    next(error);
  }
};

exports.publishQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Find quiz
    const quiz = await Quiz.findById(id);
    if (!quiz) {
      const error = new Error("Quiz not found");
      error.statusCode = 404;
      throw error;
    }

    // Check if user owns the quiz
    if (quiz.createdBy.toString() !== req.user._id.toString()) {
      const error = new Error("Not authorized to publish this quiz");
      error.statusCode = 403;
      throw error;
    }

    // Check if quiz has questions
    if (quiz.questions.length === 0) {
      const error = new Error("Cannot publish a quiz without questions");
      error.statusCode = 422;
      throw error;
    }

    quiz.isPublished = true;
    await quiz.save();
    await quiz.populate("questions");

    res.json({ message: "Quiz published successfully", quiz });
  } catch (error) {
    next(error);
  }
};

exports.unpublishQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Find quiz
    const quiz = await Quiz.findById(id);
    if (!quiz) {
      const error = new Error("Quiz not found");
      error.statusCode = 404;
      throw error;
    }

    // Check if user owns the quiz
    if (quiz.createdBy.toString() !== req.user._id.toString()) {
      const error = new Error("Not authorized to unpublish this quiz");
      error.statusCode = 403;
      throw error;
    }

    quiz.isPublished = false;
    await quiz.save();

    res.json({ message: "Quiz unpublished successfully", quiz });
  } catch (error) {
    next(error);
  }
};

exports.deleteQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Find quiz
    const quiz = await Quiz.findById(id);
    if (!quiz) {
      const error = new Error("Quiz not found");
      error.statusCode = 404;
      throw error;
    }

    // Check if user owns the quiz
    if (quiz.createdBy.toString() !== req.user._id.toString()) {
      const error = new Error("Not authorized to delete this quiz");
      error.statusCode = 403;
      throw error;
    }

    await Quiz.findByIdAndDelete(id);

    res.json({ message: "Quiz deleted successfully" });
  } catch (error) {
    next(error);
  }
};

exports.getAdminQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({ createdBy: req.user._id })
      .populate("questions")
      .sort({ createdAt: -1 });

    res.json(quizzes);
  } catch (error) {
    next(error);
  }
};

exports.getQuizAttempts = async (req, res, next) => {
  try {
    const attempts = await QuizAttempt.find()
      .populate("user", "name email")
      .populate("quiz", "title")
      .populate("answers.question")
      .sort({ completedAt: -1 });

    res.json(attempts);
  } catch (error) {
    next(error);
  }
};

// Get user's quiz attempts
exports.getUserQuizAttempts = async (req, res, next) => {
  try {
    const attempts = await QuizAttempt.find({ user: req.user._id })
      .populate("quiz", "title description")
      .populate("answers.question")
      .sort({ completedAt: -1 });

    res.json(attempts);
  } catch (error) {
    next(error);
  }
};

// Get detailed results for a specific quiz attempt
exports.getQuizAttemptDetails = async (req, res, next) => {
  try {
    const { attemptId } = req.params;

    const attempt = await QuizAttempt.findById(attemptId)
      .populate("user", "name email")
      .populate("quiz", "title description")
      .populate("answers.question");

    if (!attempt) {
      const error = new Error("Quiz attempt not found");
      error.statusCode = 404;
      throw error;
    }

    // Check if user owns the attempt or is admin
    if (
      attempt.user._id.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      const error = new Error("Not authorized to view this attempt");
      error.statusCode = 403;
      throw error;
    }

    res.json(attempt);
  } catch (error) {
    next(error);
  }
};
