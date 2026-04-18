import { getUnresolvedAlerts, resolveAlert } from '../services/alertService.js';
import Alert from '../models/Alert.js';
import Student from '../models/Student.js';
import Faculty from '../models/Faculty.js';
import { getMockAlerts, getMockFaculty, getMockStudentById, isPureMockMode } from '../utils/mockData.js';

export const getAllAlerts = async (req, res, next) => {
  try {
    const { resolved } = req.query;

    if (isPureMockMode()) {
      let scope = {};
      if (req.user.role === 'faculty') {
        const faculty = getMockFaculty({ userId: req.user.userId })[0];
        if (faculty) scope.department = faculty.department;
      } else if (req.user.role === 'student') {
        const student = getMockStudentById(req.user.userId);
        if (student) scope.studentId = student._id;
      }

      let alerts = getMockAlerts(scope);
      if (resolved !== undefined) {
        alerts = alerts.filter((alert) => alert.resolved === (resolved === 'true'));
      }
      return res.json({ count: alerts.length, alerts });
    }

    let query = {};

    if (resolved !== undefined) {
      query.resolved = resolved === 'true';
    }

    // Faculty and students can only see alerts for their scope
    if (req.user.role === 'faculty') {
      const faculty = await Faculty.findOne({ userId: req.user.userId });
      if (!faculty) {
        return res.json({ count: 0, alerts: [] });
      }

      const students = await Student.find({ department: faculty.department }).select('_id');
      query.studentId = { $in: students.map((student) => student._id) };
    } else if (req.user.role === 'student') {
      const student = await Student.findOne({ userId: req.user.userId });
      if (student) {
        query.studentId = student._id;
      } else {
        return res.json({ count: 0, alerts: [] });
      }
    }

    const alerts = await Alert.find(query)
      .populate('studentId', 'name email studentId')
      .sort({ createdAt: -1 });

    res.json({
      count: alerts.length,
      alerts: alerts.map((alert) => ({
        ...alert.toObject(),
        studentId: alert.studentId?.studentId || String(alert.studentId?._id || ''),
        studentName: alert.studentId?.name || '',
        message: alert.description || alert.reason,
      }))
    });
  } catch (error) {
    next(error);
  }
};

export const getUnresolvedAlertsList = async (req, res, next) => {
  try {
    const alerts = await getUnresolvedAlerts();
    res.json({
      count: alerts.length,
      alerts
    });
  } catch (error) {
    next(error);
  }
};

export const getStudentAlerts = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const alerts = await Alert.find({ studentId })
      .populate('studentId', 'name email studentId')
      .sort({ createdAt: -1 });

    res.json({
      count: alerts.length,
      alerts
    });
  } catch (error) {
    next(error);
  }
};

export const resolveAlertById = async (req, res, next) => {
  try {
    const { alertId } = req.params;

    const alert = await resolveAlert(alertId, req.user.userId);

    if (!alert) {
      return res.status(404).json({ message: 'Alert not found' });
    }

    res.json({
      message: 'Alert resolved successfully',
      alert
    });
  } catch (error) {
    next(error);
  }
};
