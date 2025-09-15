const mongoose = require("mongoose");

const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    questions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Question",
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    totalMarks: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Calculate total marks before saving
quizSchema.pre("save", async function (next) {
  if (this.questions.length > 0) {
    const Question = mongoose.model("Question");
    const questions = await Question.find({ _id: { $in: this.questions } });
    this.totalMarks = questions.reduce(
      (total, question) => total + question.marks,
      0
    );
  }
  next();
});

module.exports = mongoose.model("Quiz", quizSchema);
