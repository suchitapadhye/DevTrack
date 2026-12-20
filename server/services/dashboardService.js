import Project from '../models/Project.js';
import Task from '../models/Task.js';

export async function getDashboard(userId) {
  const projects = await Project.find({ $or: [{ owner: userId }, { members: userId }] })
    .select('name description owner updatedAt').populate('owner', 'name').sort({ updatedAt: -1 });
  const projectIds = projects.map((project) => project._id);
  if (!projectIds.length) {
    return {
      stats: { totalProjects: 0, totalTasks: 0, completed: 0, inProgress: 0, todo: 0, overdue: 0 },
      projects: [], recentTasks: [], upcomingTasks: []
    };
  }

  const now = new Date();
  const upcomingLimit = new Date(now);
  upcomingLimit.setDate(upcomingLimit.getDate() + 14);
  const [aggregation, recentTasks, overdueTasks, nearDeadlines] = await Promise.all([
    Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      {
        $facet: {
          totals: [{
            $group: {
              _id: null,
              totalTasks: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
              inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
              todo: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } },
              overdue: { $sum: { $cond: [{ $and: [{ $ne: ['$status', 'completed'] }, { $lt: ['$dueDate', now] }, { $ne: ['$dueDate', null] }] }, 1, 0] } }
            }
          }],
          perProject: [{
            $group: {
              _id: '$project',
              total: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
            }
          }]
        }
      }
    ]),
    Task.find({ project: { $in: projectIds } }).sort({ updatedAt: -1 }).limit(6)
      .select('title status priority dueDate assignedTo project updatedAt').populate('project', 'name').populate('assignedTo', 'name'),
    Task.find({ project: { $in: projectIds }, status: { $ne: 'completed' }, dueDate: { $ne: null, $lt: now } })
      .sort({ dueDate: -1 }).limit(4).select('title status priority dueDate project').populate('project', 'name'),
    Task.find({ project: { $in: projectIds }, status: { $ne: 'completed' }, dueDate: { $gt: now, $lte: upcomingLimit } })
      .sort({ dueDate: 1 }).limit(4).select('title status priority dueDate project').populate('project', 'name')
  ]);

  const totals = aggregation[0]?.totals[0] || { totalTasks: 0, completed: 0, inProgress: 0, todo: 0, overdue: 0 };
  const projectStats = new Map(aggregation[0]?.perProject.map((item) => [String(item._id), item]) || []);
  const projectOverview = projects.map((project) => {
    const counts = projectStats.get(String(project._id)) || { total: 0, completed: 0 };
    return { ...project.toObject(), taskCount: counts.total, completedTaskCount: counts.completed, progress: counts.total ? Math.round((counts.completed / counts.total) * 100) : 0 };
  });
  return {
    stats: { totalProjects: projects.length, totalTasks: totals.totalTasks, completed: totals.completed, inProgress: totals.inProgress, todo: totals.todo, overdue: totals.overdue },
    projects: projectOverview,
    recentTasks,
    upcomingTasks: [...overdueTasks, ...nearDeadlines]
  };
}
