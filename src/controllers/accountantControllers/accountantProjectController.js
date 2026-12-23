import mongoose from 'mongoose';
import Project from '../../models/Project.js';

function ensureAccountantHasCompany(req, res) {
  if (!req.user.company_id) {
    res.status(400).json({ message: 'Accountant must be associated with a company' });
    return false;
  }
  return true;
}

export async function getProjects(req, res) {
  if (!ensureAccountantHasCompany(req, res)) return;
  try {
    const projects = await Project.find({ company_id: req.user.company_id })
      .populate('manager_id', 'full_name phone email role is_active')
      .sort({ created_at: -1 });
    return res.status(200).json({ projects });
  } catch (error) {
    console.error('Accountant projects retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve projects' });
  }
}

export async function getProjectDetails(req, res) {
  if (!ensureAccountantHasCompany(req, res)) return;
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      company_id: req.user.company_id,
    }).populate('manager_id', 'full_name phone email role is_active');
    if (!project) return res.status(404).json({ message: 'Project not found' });
    return res.status(200).json({ project });
  } catch (error) {
    console.error('Accountant project details retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve project details' });
  }
}
