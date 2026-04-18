// In-memory mock data store for development fallback
const now = () => new Date();

const mockData = {
  users: [
    {
      _id: '1',
      name: 'Admin User',
      email: 'admin@university.edu',
      password: 'password123',
      role: 'admin',
      department: 'Administration',
      status: 'approved',
      isApproved: true,
      approvedAt: now(),
      createdAt: now(),
    },
    {
      _id: '2',
      name: 'Faculty Member',
      email: 'faculty@university.edu',
      password: 'password123',
      role: 'faculty',
      department: 'Computer Science',
      status: 'approved',
      isApproved: true,
      approvedAt: now(),
      createdAt: now(),
    },
    {
      _id: '3',
      name: 'Test Student',
      email: 'student@university.edu',
      password: 'password123',
      role: 'student',
      department: 'Computer Science',
      status: 'approved',
      isApproved: true,
      approvedAt: now(),
      createdAt: now(),
    },
  ],
  departments: [
    { _id: 'd1', name: 'Computer Science', code: 'CS', description: 'Computer Science Department' },
    { _id: 'd2', name: 'Electrical Engineering', code: 'EE', description: 'Electrical Engineering Department' },
    { _id: 'd3', name: 'Mechanical Engineering', code: 'ME', description: 'Mechanical Engineering Department' },
  ],
  faculty: [
    {
      _id: '20',
      facultyId: 'FAC001',
      userId: '2',
      name: 'Faculty Member',
      email: 'faculty@university.edu',
      department: 'Computer Science',
      courses: ['CS101', 'CS201'],
      studentsAdvised: ['10'],
      createdAt: now(),
    },
  ],
  students: [
    {
      _id: '10',
      studentId: 'STU001',
      userId: '3',
      name: 'Test Student',
      email: 'student@university.edu',
      department: 'Computer Science',
      semester: 4,
      gpa: 3.5,
      attendance: 88,
      riskLevel: 'low',
      enrollmentYear: 2022,
      advisorId: '2',
      gpaHistory: [],
      attendanceHistory: [],
      createdAt: now(),
    },
  ],
  alerts: [
    {
      _id: 'a1',
      studentId: '10',
      reason: 'Low Attendance',
      severity: 'medium',
      description: 'Attendance needs monitoring.',
      resolved: false,
      createdAt: now(),
    },
  ],
};

const nextId = (collection, prefix = '') => `${prefix}${collection.length + 1 + Date.now()}`;

export const isPureMockMode = () => process.env.USE_PURE_MOCK === 'true';

export const getMockUser = (email) => mockData.users.find((user) => user.email === email);
export const getMockUserById = (id) => mockData.users.find((user) => user._id === id);

export const createMockUser = (userData) => {
  const newUser = {
    _id: nextId(mockData.users),
    status: userData.role === 'admin' ? 'approved' : 'pending',
    isApproved: userData.role === 'admin',
    ...userData,
    createdAt: now(),
  };
  mockData.users.push(newUser);
  return newUser;
};

export const getAllMockStudents = (filters = {}) => {
  let students = [...mockData.students];

  if (filters.department) students = students.filter((student) => student.department === filters.department);
  if (filters.riskLevel) students = students.filter((student) => student.riskLevel === filters.riskLevel);
  if (filters.userId) students = students.filter((student) => student.userId === filters.userId);
  if (filters.advisorId) students = students.filter((student) => student.advisorId === filters.advisorId);
  if (filters.search) {
    const value = filters.search.toLowerCase();
    students = students.filter(
      (student) =>
        student.name.toLowerCase().includes(value) ||
        student.email.toLowerCase().includes(value) ||
        student.studentId.toLowerCase().includes(value)
    );
  }

  return students;
};

export const getMockStudentById = (id) =>
  mockData.students.find((student) => student._id === id || student.userId === id);

export const createMockStudent = (studentData) => {
  const student = {
    _id: nextId(mockData.students),
    studentId: `STU${mockData.students.length + 1}`.padEnd(6, '0'),
    ...studentData,
    createdAt: now(),
  };
  mockData.students.push(student);
  return student;
};

export const updateMockStudent = (id, updates) => {
  const student = mockData.students.find((item) => item._id === id);
  if (!student) return null;
  Object.assign(student, updates);
  return student;
};

export const deleteMockStudent = (id) => {
  const index = mockData.students.findIndex((student) => student._id === id);
  if (index === -1) return null;
  return mockData.students.splice(index, 1)[0];
};

export const getMockFaculty = (filters = {}) => {
  let faculty = [...mockData.faculty];
  if (filters.department) faculty = faculty.filter((item) => item.department === filters.department);
  if (filters.userId) faculty = faculty.filter((item) => item.userId === filters.userId);
  if (filters.search) {
    const value = filters.search.toLowerCase();
    faculty = faculty.filter(
      (item) =>
        item.name.toLowerCase().includes(value) ||
        item.email.toLowerCase().includes(value) ||
        item.facultyId.toLowerCase().includes(value)
    );
  }
  return faculty;
};

export const getMockFacultyById = (id) =>
  mockData.faculty.find((item) => item._id === id || item.userId === id);

export const createMockFaculty = (facultyData) => {
  const faculty = {
    _id: nextId(mockData.faculty),
    facultyId: `FAC${mockData.faculty.length + 1}`.padEnd(6, '0'),
    studentsAdvised: [],
    courses: [],
    ...facultyData,
    createdAt: now(),
  };
  mockData.faculty.push(faculty);
  return faculty;
};

export const getMockDepartments = () => {
  return mockData.departments.map((department) => {
    const students = mockData.students.filter((student) => student.department === department.name);
    const faculty = mockData.faculty.filter((member) => member.department === department.name);
    const averageGPA = students.length
      ? Number((students.reduce((sum, student) => sum + student.gpa, 0) / students.length).toFixed(2))
      : 0;
    const averageAttendance = students.length
      ? Number((students.reduce((sum, student) => sum + student.attendance, 0) / students.length).toFixed(2))
      : 0;

    return {
      ...department,
      totalStudents: students.length,
      totalFaculty: faculty.length,
      averageGPA,
      averageAttendance,
      riskStudentCount: students.filter((student) => ['medium', 'high'].includes(student.riskLevel)).length,
    };
  });
};

export const createMockDepartment = (departmentData) => {
  const department = {
    _id: nextId(mockData.departments),
    ...departmentData,
  };
  mockData.departments.push(department);
  return department;
};

export const getMockAlerts = (scope = {}) => {
  let alerts = [...mockData.alerts];
  if (scope.studentId) alerts = alerts.filter((alert) => alert.studentId === scope.studentId);
  if (scope.department) {
    const allowedStudentIds = mockData.students
      .filter((student) => student.department === scope.department)
      .map((student) => student._id);
    alerts = alerts.filter((alert) => allowedStudentIds.includes(alert.studentId));
  }

  return alerts.map((alert) => {
    const student = mockData.students.find((item) => item._id === alert.studentId);
    return {
      ...alert,
      studentName: student?.name || '',
      studentCode: student?.studentId || '',
      message: alert.description || alert.reason,
    };
  });
};

export const getMockPendingUsers = () => mockData.users.filter((user) => user.status === 'pending');
export const getMockUsers = () => mockData.users;
export const getMockStudents = () => mockData.students;
export const getMockData = () => mockData;
