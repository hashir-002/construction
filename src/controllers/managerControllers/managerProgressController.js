import mongoose from 'mongoose';
import ProgressPhoto from '../../models/ProgressPhoto.js';
import ProgressUpdate from '../../models/ProgressUpdate.js';
import Project from '../../models/Project.js';

const EDITABLE_PROGRESS_FIELDS = ['title', 'description', 'completion_percentage', 'status'];

function ensureManagerHasCompany(req, res) {
  if (!req.user.company_id) {
    res.status(400).json({ message: 'Manager must be associated with a company' });
    return false;
  }
  return true;
}

function invalidId(id) {
  return !mongoose.isValidObjectId(id);
}

async function findAssignedProject(projectId, req) {
  return Project.findOne({
    _id: projectId,
    company_id: req.user.company_id,
    manager_id: req.user._id,
  }).select('_id');
}

async function findAssignedProgress(progressId, req) {
  const progress = await ProgressUpdate.findById(progressId);
  if (!progress) return null;
  return await findAssignedProject(progress.project_id, req) ? progress : null;
}

function handleError(error, res, message) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  console.error(`${message}:`, error);
  return res.status(500).json({ message });
}

export async function addProgressUpdate(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (invalidId(req.params.id)) return res.status(400).json({ message: 'Invalid project id' });

  const { title, description, completion_percentage, status } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ message: 'title is required' });
  }
  if (typeof status !== 'string' || !status.trim()) {
    return res.status(400).json({ message: 'status is required' });
  }

  try {
    const project = await findAssignedProject(req.params.id, req);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const progress = await ProgressUpdate.create({
      project_id: project._id,
      title: title.trim(),
      description,
      completion_percentage,
      status: status.trim(),
      updated_date: new Date(),
      recorded_by: req.user._id,
    });
    return res.status(201).json({ message: 'Progress update added successfully', progress });
  } catch (error) {
    return handleError(error, res, 'Could not add progress update');
  }
}

export async function getProgresses(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (invalidId(req.params.id)) return res.status(400).json({ message: 'Invalid project id' });

  try {
    const project = await findAssignedProject(req.params.id, req);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const progresses = await ProgressUpdate.find({ project_id: project._id })
      .sort({ updated_date: -1, created_at: -1 })
      .lean();
    const photos = await ProgressPhoto.find({
      progress_id: { $in: progresses.map(({ _id }) => _id) },
    }).sort({ created_at: -1 }).lean();
    const photosByProgress = new Map();
    for (const photo of photos) {
      const key = photo.progress_id.toString();
      photosByProgress.set(key, [...(photosByProgress.get(key) ?? []), photo]);
    }
    return res.status(200).json({
      progresses: progresses.map((progress) => ({
        ...progress,
        progress_photos: photosByProgress.get(progress._id.toString()) ?? [],
      })),
    });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve progress updates');
  }
}

export async function updateProgress(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (invalidId(req.params.id)) return res.status(400).json({ message: 'Invalid progress id' });

  const updates = {};
  for (const field of EDITABLE_PROGRESS_FIELDS) {
    if (Object.hasOwn(req.body ?? {}, field)) updates[field] = req.body[field];
  }
  if (!Object.keys(updates).length) {
    return res.status(400).json({
      message: `Provide at least one editable field: ${EDITABLE_PROGRESS_FIELDS.join(', ')}`,
    });
  }
  updates.updated_date = new Date();

  try {
    const assignedProgress = await findAssignedProgress(req.params.id, req);
    if (!assignedProgress) return res.status(404).json({ message: 'Progress update not found' });
    const progress = await ProgressUpdate.findByIdAndUpdate(
      assignedProgress._id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
    return res.status(200).json({ message: 'Progress update updated successfully', progress });
  } catch (error) {
    return handleError(error, res, 'Could not update progress');
  }
}

export async function addProgressPhoto(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (invalidId(req.params.id)) return res.status(400).json({ message: 'Invalid progress id' });

  const { image_url } = req.body ?? {};
  if (typeof image_url !== 'string' || !image_url.trim()) {
    return res.status(400).json({ message: 'image_url is required' });
  }

  try {
    const progress = await findAssignedProgress(req.params.id, req);
    if (!progress) return res.status(404).json({ message: 'Progress update not found' });
    const progressPhoto = await ProgressPhoto.create({
      project_id: progress.project_id,
      progress_id: progress._id,
      image_url: image_url.trim(),
    });
    return res.status(201).json({
      message: 'Progress photo added successfully',
      progress_photo: progressPhoto,
    });
  } catch (error) {
    return handleError(error, res, 'Could not add progress photo');
  }
}

export async function deleteProgressPhoto(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid progress photo id' });
  }

  try {
    const progressPhoto = await ProgressPhoto.findById(req.params.id);
    if (!progressPhoto || !await findAssignedProject(progressPhoto.project_id, req)) {
      return res.status(404).json({ message: 'Progress photo not found' });
    }
    await progressPhoto.deleteOne();
    return res.status(200).json({
      message: 'Progress photo deleted successfully',
      progress_photo: progressPhoto,
    });
  } catch (error) {
    return handleError(error, res, 'Could not delete progress photo');
  }
}
