import mongoose from 'mongoose';
import {
   EVALUATION_PERIOD,
   RESULT_DECISION,
   RESULT_SCOPE_TYPE,
   RESULT_STATUS,
} from '../constants/statuses.js';

const resultSnapshotSchema = new mongoose.Schema(
   {
      scopeKey: {
         type: String,
         required: true,
         index: true,
      },
      version: {
         type: Number,
         required: true,
         min: 1,
      },
      scopeType: {
         type: String,
         enum: Object.values(RESULT_SCOPE_TYPE),
         required: true,
      },
      academicYear: {
         type: mongoose.Schema.Types.ObjectId,
         ref: 'AcademicYear',
         required: true,
         index: true,
      },
      program: {
         type: mongoose.Schema.Types.ObjectId,
         ref: 'Program',
         required: true,
         index: true,
      },
      level: {
         type: String,
         required: true,
         trim: true,
      },
      class: {
         type: mongoose.Schema.Types.ObjectId,
         ref: 'Class',
         required: true,
         index: true,
      },
      module: {
         type: String,
         enum: [...Object.values(EVALUATION_PERIOD), null],
         default: null,
         index: true,
      },
      subject: {
         type: mongoose.Schema.Types.ObjectId,
         ref: 'Subject',
         default: null,
         index: true,
      },
      enrollment: {
         type: mongoose.Schema.Types.ObjectId,
         ref: 'Enrollment',
         required: true,
         index: true,
      },
      student: {
         type: mongoose.Schema.Types.ObjectId,
         ref: 'Student',
         required: true,
         index: true,
      },
      studentInfo: {
         matricule: String,
         ina: String,
         firstName: String,
         lastName: String,
      },
      classInfo: {
         name: String,
         level: String,
      },
      scale: Number,
      average: Number,
      annualAverage: Number,
      overallAverage: Number,
      retakeAdjustedAverage: Number,
      appreciation: String,
      decision: {
         type: String,
         enum: [...Object.values(RESULT_DECISION), null],
         default: null,
      },
      rank: Number,
      status: {
         type: String,
         enum: Object.values(RESULT_STATUS),
         required: true,
      },
      reasons: [String],
      modules: {
         MODULE_1: Number,
         MODULE_2: Number,
      },
      subjects: [mongoose.Schema.Types.Mixed],
      sourceGradeIds: [
         {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Grade',
         },
      ],
      generatedAt: {
         type: Date,
         default: Date.now,
      },
      generatedBy: {
         type: mongoose.Schema.Types.ObjectId,
         ref: 'User',
         required: true,
      },
      finalizedAt: {
         type: Date,
         default: null,
      },
      finalizedBy: {
         type: mongoose.Schema.Types.ObjectId,
         ref: 'User',
         default: null,
      },
   },
   { timestamps: true }
);

resultSnapshotSchema.index({ scopeKey: 1, version: 1 }, { unique: true });
resultSnapshotSchema.index({
   academicYear: 1,
   program: 1,
   level: 1,
   class: 1,
   scopeType: 1,
   module: 1,
   subject: 1,
});
resultSnapshotSchema.index({ enrollment: 1, createdAt: -1 });

const ResultSnapshot = mongoose.model('ResultSnapshot', resultSnapshotSchema);

export default ResultSnapshot;
