import { grade, snapshotFor } from "../Quizzes/grading";
import Quizzes from "../Quizzes/model";
import { questionList } from "../Quizzes/validation";
import Attempts from "../QuizAttempts/model";
import Courses from "../Courses/model";
import Enrollments from "../Enrollments/model";
import Users from "../Users/model";
import { hashPassword } from "../Users/password";

export const localDemoPassword = "Kambaz-demo-26!";
const people = [
  { _id: "demo-faculty", username: "demo.faculty", firstName: "Robin", lastName: "Rivera", role: "FACULTY" },
  { _id: "demo-other-faculty", username: "demo.otherfaculty", firstName: "Morgan", lastName: "Reed", role: "FACULTY" },
  { _id: "demo-student-a", username: "demo.studenta", firstName: "Casey", lastName: "Parker", role: "STUDENT" },
  { _id: "demo-student-b", username: "demo.studentb", firstName: "Taylor", lastName: "Lane", role: "STUDENT" },
];

const courses = [
  { _id: "demo-web-course", name: "Web Foundations Demo", ownerId: "demo-faculty", number: "DEMO-101", description: "Quiz authoring and student attempts" },
  { _id: "demo-empty-course", name: "Empty Quiz Demo", ownerId: "demo-faculty", number: "DEMO-102", description: "A course with an empty quiz list" },
  { _id: "demo-second-course", name: "Interface Design Demo", ownerId: "demo-other-faculty", number: "DEMO-201", description: "A course owned by the second faculty account" },
];

export async function seedDemo(demoPassword: string) {
  for (const person of people) {
    const previous = await Users.findOne({ username: person.username }).select("_id").lean();
    if (previous && previous._id !== person._id) throw new Error("A demo username belongs to a different account");
  }
  for (const person of people) {
    const password = await hashPassword(demoPassword);
    await Users.updateOne({ _id: person._id }, { $setOnInsert: { ...person, password } }, { upsert: true });
  }
  for (const course of courses) {
    await Courses.updateOne({ _id: course._id }, { $setOnInsert: course }, { upsert: true });
  }
  for (const student of people.filter(person => person.role === "STUDENT")) {
    const course = courses[0]._id;
    await Enrollments.updateOne({ course, user: student._id },
      { $setOnInsert: { _id: student._id + "-" + course, user: student._id, course, status: "ENROLLED" } }, { upsert: true });
  }

  const quiz = new Quizzes({
    _id: "demo-web-quiz", course: courses[0]._id, title: "Web Foundations Check",
    description: "<p>Answer one question of each type to practice <strong>web foundations</strong>.</p>",
    settings: { multipleAttempts: true, attemptLimit: 2 },
    published: true,
    questions: questionList([
      {
        id: "demo-multiple-choice", type: "multiple-choice", title: "Web markup", points: 2,
        prompt: "<p>Which language defines the <em>structure</em> of a web page?</p>",
        choices: [{ id: "html", text: "HTML" }, { id: "css", text: "CSS" }, { id: "sql", text: "SQL" }],
        correctChoice: "html",
      },
      {
        id: "demo-true-false", type: "true-false", title: "Stylesheets", points: 3,
        prompt: "<p>CSS controls how elements are presented.</p>", correctBoolean: true,
      },
      {
        id: "demo-fill", type: "fill-in-the-blank", title: "Database", points: 5,
        prompt: "<p>Which document database is used by this project?</p>", accepted: ["MongoDB", "Mongo"],
      },
    ]),
  }).toObject();
  await Quizzes.updateOne({ _id: quiz._id }, { $setOnInsert: quiz }, { upsert: true });
  await Quizzes.updateOne({ _id: "demo-draft-quiz" }, { $setOnInsert: {
    _id: "demo-draft-quiz", course: courses[0]._id, title: "Draft Practice Quiz", published: false,
  } }, { upsert: true });

  const examples = [
    { student: "demo-student-a", answers: [
      { questionId: "demo-multiple-choice", value: "html" },
      { questionId: "demo-true-false", value: true },
      { questionId: "demo-fill", value: "MONGODB" },
    ] },
    { student: "demo-student-b", answers: [
      { questionId: "demo-multiple-choice", value: "css" },
      { questionId: "demo-true-false", value: true },
      { questionId: "demo-fill", value: "Postgres" },
    ] },
  ];
  for (const { student, answers } of examples) {
    const submittedAt = new Date(Date.now() - 3_600_000);
    const startedAt = new Date(submittedAt.getTime() - 120_000);
    const snapshot = snapshotFor(quiz);
    const filter = { quiz: quiz._id, student, number: 1 };
    await Attempts.updateOne(filter, { $setOnInsert: {
      ...filter, course: quiz.course, _id: quiz._id + "-" + student + "-1",
      startedAt, submittedAt, expiresAt: new Date(startedAt.getTime() + 1_200_000), status: "submitted",
      snapshot, answers, ...grade(snapshot.questions, answers),
    } }, { upsert: true });
  }
}
