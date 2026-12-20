import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  content: { type: String, required: true, trim: true, minlength: 1, maxlength: 5000 }
}, { timestamps: true });

commentSchema.index({ task: 1, createdAt: 1 });
export default mongoose.model('Comment', commentSchema);
