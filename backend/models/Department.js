import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      unique: true,
      trim: true,
      maxlength: [100, 'Department name cannot exceed 100 characters']
    },
    code: {
      type: String,
      required: [true, 'Department code is required'],
      unique: true,
      uppercase: true,
      maxlength: [10, 'Department code cannot exceed 10 characters']
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: ''
    },
    headId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    faculty: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty'
    }],
    students: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student'
    }],
    totalStudents: {
      type: Number,
      default: 0
    },
    averageGPA: {
      type: Number,
      default: 0
    },
    averageAttendance: {
      type: Number,
      default: 0
    },
    riskStudentCount: {
      type: Number,
      default: 0
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

// Index for faster queries
departmentSchema.index({ name: 1 });
departmentSchema.index({ code: 1 });
departmentSchema.index({ headId: 1 });

// Pre-save middleware to update timestamp
departmentSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

const Department = mongoose.model('Department', departmentSchema);

export default Department;
