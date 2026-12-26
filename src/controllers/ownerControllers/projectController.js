import mongoose from 'mongoose';
import Project from '../../models/Project.js';
import Party from '../../models/Party.js';

const EDITABLE_PROJECT_FIELDS = [
  'project_name',
  'client_name',
  'address',
  'city',
  'contract_amount',
  'estimated_budget',
  'project_balance',
  'project_expenses',
  'start_date',
  'floors',
  'expected_end_date',
  'status',
  'manager_id',
];

function ensureOwnerHasCompany(req, res) {
  if (!req.user.company_id) {
    res.status(400).json({ message: 'Owner must be associated with a company' });
    return false;
  }
  return true;
}

export async function getProjects(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  try {
    const projects = await Project.find({ company_id: req.user.company_id })
      .populate('manager_id', 'full_name phone email role is_active')
      .sort({ created_at: -1 });

    return res.status(200).json({ projects });
  } catch (error) {
    console.error('Projects retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve projects' });
  }
}

export async function getProjectDetails(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  try {
    const project = await Project.findOne({
      _id: req.params.id,
      company_id: req.user.company_id,
    }).populate('manager_id', 'full_name phone email role is_active');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    return res.status(200).json({ project });
  } catch (error) {
    console.error('Project details retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve project details' });
  }
}

export async function updateProject(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  const updates = {};
  for (const field of EDITABLE_PROJECT_FIELDS) {
    if (Object.hasOwn(req.body ?? {}, field)) {
      updates[field] = req.body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      message: `Provide at least one editable field: ${EDITABLE_PROJECT_FIELDS.join(', ')}`,
    });
  }

  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, company_id: req.user.company_id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    ).populate('manager_id', 'full_name phone email role is_active');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    return res.status(200).json({
      message: 'Project updated successfully',
      project,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Project update failed:', error);
    return res.status(500).json({ message: 'Could not update project' });
  }
}

export async function deleteProject(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  try {
    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      company_id: req.user.company_id,
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    return res.status(200).json({
      message: 'Project deleted successfully',
      project,
    });
  } catch (error) {
    console.error('Project deletion failed:', error);
    return res.status(500).json({ message: 'Could not delete project' });
  }
}

export async function addProject(req, res) {
  const {
    project_name,
    client_name,
    phone,
    party_address,
    address,
    city,
    contract_amount,
    estimated_budget,
    start_date,
    expected_end_date,
  } = req.body ?? {};

  if (!ensureOwnerHasCompany(req, res)) return;

  if (typeof project_name !== 'string' || !project_name.trim()) {
    return res.status(400).json({ message: 'project_name is required' });
  }

  if (typeof client_name !== 'string' || !client_name.trim()) {
    return res.status(400).json({ message: 'client_name is required' });
  }

  try {
    const project = await Project.create({
      company_id: req.user.company_id,
      project_name: project_name.trim(),
      client_name: client_name.trim(),
      address,
      city,
      contract_amount,
      estimated_budget,
      start_date,
      expected_end_date,
    });

    const client = await Party.create({
      company_id: req.user.company_id,
      project_id: project._id,
      name: client_name.trim(),
      phone,
      address: party_address,
      party_type: 'client',
    });

    return res.status(201).json({
      message: 'Project created successfully',
      project,
      client,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Project creation failed:', error);
    return res.status(500).json({ message: 'Could not create project' });
  }
}
