import User from '../models/User.js';
import Student from '../models/Student.js';
import Faculty from '../models/Faculty.js';

export const getPendingRequests = async (req, res, next) => {
  try {
    const pendingUsers = await User.find({ status: 'pending' })
      .select('-password')
      .sort({ createdAt: -1 });

    // Enrich with additional data
    const enrichedRequests = await Promise.all(
      pendingUsers.map(async (user) => {
        let additionalData = {};
        if (user.role === 'student') {
          const student = await Student.findOne({ userId: user._id });
          additionalData = {
            studentId: student?.studentId,
            gpa: student?.gpa,
            attendance: student?.attendance,
          };
        } else if (user.role === 'faculty') {
          const faculty = await Faculty.findOne({ userId: user._id });
          additionalData = {
            facultyId: faculty?.facultyId,
          };
        }
        return {
          ...user.toObject(),
          ...additionalData,
        };
      })
    );

    res.json({
      count: enrichedRequests.length,
      requests: enrichedRequests,
    });
  } catch (error) {
    next(error);
  }
};

export const approveRequest = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.status !== 'pending') {
      return res.status(400).json({ message: 'User is not pending approval' });
    }

    // Update user status
    user.status = 'approved';
    user.isApproved = true;
    user.approvedAt = new Date();
    await user.save();

    res.json({
      message: `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} approved successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const rejectRequest = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.status !== 'pending') {
      return res.status(400).json({ message: 'User is not pending approval' });
    }

    // Update user status
    user.status = 'rejected';
    user.isApproved = false;
    await user.save();

    res.json({
      message: `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} request rejected`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getApprovedUsers = async (req, res, next) => {
  try {
    const { role } = req.query;

    let query = { status: 'approved' };
    if (role) {
      query.role = role;
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
};
