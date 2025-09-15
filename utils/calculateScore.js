const calculateScore = (questions, answers) => {
  let score = 0;
  let correctAnswers = 0;
  let wrongAnswers = 0;
  let unanswered = 0;

  const detailedAnswers = questions.map((question, index) => {
    const userAnswer = answers[index];

    if (userAnswer === undefined || userAnswer === null) {
      unanswered++;
      return {
        question: question._id,
        selectedOption: null,
        isCorrect: false,
        marksObtained: 0,
      };
    }

    if (userAnswer === question.correctOption) {
      // Correct answer: +1 point
      score += 1;
      correctAnswers++;
      return {
        question: question._id,
        selectedOption: userAnswer,
        isCorrect: true,
        marksObtained: 1,
      };
    } else {
      // Wrong answer: 0 points + additional -0.25 negative marking
      score -= 0.25;
      wrongAnswers++;
      return {
        question: question._id,
        selectedOption: userAnswer,
        isCorrect: false,
        marksObtained: -0.25,
      };
    }
  });

  // Remove the Math.max(0, score) to allow negative scores
  return {
    score,
    correctAnswers,
    wrongAnswers,
    unanswered,
    detailedAnswers,
  };
};

module.exports = calculateScore;
