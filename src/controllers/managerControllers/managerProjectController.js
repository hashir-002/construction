import mongoose from 'mongoose';
import Project from '../../models/Project.js';

function managerProjectFilter(req) {
  return {
    manager_id: req.user._id,
    ...(req.user.company_id ? { company_id: req.user.company_id } : {}),
  };
}

export async function getProjects(req, res) {
  try {
    const projects = await Project.find(managerProjectFilter(req))
      .populate('manager_id', 'full_name phone email role is_active')
      .sort({ created_at: -1 });

    return res.status(200).json({ projects });
  } catch (error) {
    console.error('Manager projects retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve projects' });
  }
}

export async function getProjectDetails(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  try {
    const project = await Project.findOne({
      _id: req.params.id,
      ...managerProjectFilter(req),
    }).populate('manager_id', 'full_name phone email role is_active');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    return res.status(200).json({ project });
  } catch (error) {
    console.error('Manager project details retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve project details' });
  }
}
