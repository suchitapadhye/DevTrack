import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 5000, default: '' },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: ['todo', 'in_progress', 'completed'], default: 'todo', index: true },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium', index: true },
  dueDate: { type: Date, default: null }
}, { timestamps: true });

taskSchema.index({ project: 1, status: 1, updatedAt: -1 });
taskSchema.index({ project: 1, assignedTo: 1, status: 1 });
taskSchema.index({ project: 1, dueDate: 1 });

export default mongoose.model('Task', taskSchema);
