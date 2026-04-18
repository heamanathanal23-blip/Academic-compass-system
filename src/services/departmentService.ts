import {
  createDepartmentRecord,
  getDepartmentsRaw,
  getFaculty,
  getStudents,
  removeDepartmentRecord,
  syncDepartmentNameAcrossSystem,
  updateDepartmentRecord,
  updateFacultyRecord,
} from "@/lib/firebaseData";

async function buildDepartmentSummaries() {
  const [departments, students, faculty] = await Promise.all([
    getDepartmentsRaw(),
    getStudents(),
    getFaculty(),
  ]);

  return departments.map((department) => {
    const departmentStudents = students.filter((student) => student.department === department.name);
    const departmentFaculty = faculty.filter((member) => member.department === department.name);
    const averageGPA =
      departmentStudents.length > 0
        ? departmentStudents.reduce((sum, student) => sum + Number(student.gpa || 0), 0) / departmentStudents.length
        : 0;
    const averageAttendance =
      departmentStudents.length > 0
        ? departmentStudents.reduce((sum, student) => sum + Number(student.attendance || 0), 0) / departmentStudents.length
        : 0;

    return {
      ...department,
      totalStudents: departmentStudents.length,
      totalFaculty: departmentFaculty.length,
      averageGPA,
      averageAttendance: Number(averageAttendance.toFixed(1)),
      riskStudentCount: departmentStudents.filter((student) => student.riskLevel === "high").length,
      faculty: departmentFaculty,
    };
  });
}

export const departmentService = {
  getDepartments: async () => {
    return buildDepartmentSummaries();
  },

  getDepartmentById: async (id: string) => {
    const departments = await buildDepartmentSummaries();
    const department = departments.find((item) => item._id === id || item.id === id);
    if (!department) {
      throw new Error("Department not found");
    }
    return department;
  },

  getDepartmentStats: async (deptId: string) => {
    return departmentService.getDepartmentById(deptId);
  },

  createDepartment: async (department: {
    name: string;
    code: string;
    description?: string;
    headId?: string;
  }) => {
    return createDepartmentRecord(department);
  },

  updateDepartment: async (
    id: string,
    department: {
      name?: string;
      code?: string;
      description?: string;
      headId?: string;
    }
  ) => {
    const existingDepartment = await departmentService.getDepartmentById(id);
    await updateDepartmentRecord(id, department);
    if (department.name && existingDepartment.name) {
      await syncDepartmentNameAcrossSystem(existingDepartment.name, department.name);
    }
    return departmentService.getDepartmentById(id);
  },

  deleteDepartment: async (id: string) => {
    await removeDepartmentRecord(id);
    return { success: true };
  },

  assignFacultyToDepartment: async (deptId: string, facultyId: string) => {
    const facultyList = await getFaculty();
    const selectedFaculty = facultyList.find((member) => member._id === facultyId || member.id === facultyId);
    const department = await departmentService.getDepartmentById(deptId);

    if (!selectedFaculty) {
      throw new Error("Faculty member not found");
    }

    await updateFacultyRecord(String(selectedFaculty._id), {
      department: department.name,
    });

    return departmentService.getDepartmentById(deptId);
  },

  removeFacultyFromDepartment: async (deptId: string, facultyId: string) => {
    const facultyList = await getFaculty();
    const selectedFaculty = facultyList.find((member) => member._id === facultyId || member.id === facultyId);

    if (!selectedFaculty) {
      throw new Error("Faculty member not found");
    }

    await updateFacultyRecord(String(selectedFaculty._id), {
      department: null,
    });

    return departmentService.getDepartmentById(deptId);
  },
};
