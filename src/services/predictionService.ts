import { getStudents } from "@/lib/firebaseData";

function buildPrediction(student: Record<string, any>) {
  const gpa = Number(student.gpa || 0);
  const attendance = Number(student.attendance || 0);
  const score = Math.max(0, Math.min(100, Math.round(gpa * 20 + attendance * 0.3)));

  return {
    studentId: student._id,
    studentName: student.name,
    predictedSuccessScore: score,
    riskLevel: student.riskLevel || "low",
    confidence: score > 75 ? 0.91 : score > 50 ? 0.82 : 0.74,
  };
}

export const predictionService = {
  getForStudent: async (studentId: string) => {
    const students = await getStudents();
    const student = students.find((item) => item._id === studentId || item.id === studentId);
    if (!student) {
      throw new Error("Student not found");
    }
    return buildPrediction(student);
  },

  getAll: async () => {
    const students = await getStudents();
    return students.map(buildPrediction);
  },
};
