import mongoose from 'mongoose';
import ProgressPhoto from '../../models/ProgressPhoto.js';
import ProgressUpdate from '../../models/ProgressUpdate.js';
import Project from '../../models/Project.js';

const EDITABLE_PROGRESS_FIELDS = [
  'title',
  'description',
  'completion_percentage',
  'status',
];

function ensureOwnerHasCompany(req, res) {
  if (!req.user.company_id) {
    res.status(400).json({ message: 'Owner must be associated with a company' });
    return false;
  }
  return true;
}

function invalidId(id) {
  return !mongoose.isValidObjectId(id);
}

async function findOwnedProject(projectId, companyId) {
  return Project.findOne({ _id: projectId, company_id: companyId }).select('_id');
}

async function findOwnedProgress(progressId, companyId) {
  const progress = await ProgressUpdate.findById(progressId);
  if (!progress) return null;

  const project = await findOwnedProject(progress.project_id, companyId);
  return project ? progress : null;
}

export async function addProgressUpdate(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  const {
    title,
    description,
    completion_percentage,
    status,
  } = req.body ?? {};

  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ message: 'title is required' });
  }
  if (typeof status !== 'string' || !status.trim()) {
    return res.status(400).json({ message: 'status is required' });
  }

  try {
    const project = await findOwnedProject(req.params.id, req.user.company_id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const progress = await ProgressUpdate.create({
      project_id: project._id,
      title: title.trim(),
      description,
      completion_percentage,
      status: status.trim(),
      updated_date: new Date(),
      recorded_by: req.user._id,
    });

    return res.status(201).json({
      message: 'Progress update added successfully',
      progress,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Progress update creation failed:', error);
    return res.status(500).json({ message: 'Could not add progress update' });
  }
}

export async function getProgresses(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  try {
    const project = await findOwnedProject(req.params.id, req.user.company_id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const progresses = await ProgressUpdate.find({ project_id: project._id })
      .sort({ updated_date: -1, created_at: -1 })
      .lean();
    const progressIds = progresses.map((progress) => progress._id);
    const photos = await ProgressPhoto.find({ progress_id: { $in: progressIds } })
      .sort({ created_at: -1 })
      .lean();
    const photosByProgress = new Map();

    for (const photo of photos) {
      const key = photo.progress_id.toString();
      const existingPhotos = photosByProgress.get(key) ?? [];
      existingPhotos.push(photo);
      photosByProgress.set(key, existingPhotos);
    }

    const progressesWithPhotos = progresses.map((progress) => ({
      ...progress,
      progress_photos: photosByProgress.get(progress._id.toString()) ?? [],
    }));

    return res.status(200).json({ progresses: progressesWithPhotos });
  } catch (error) {
    console.error('Progress retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve progress updates' });
  }
}

export async function updateProgress(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid progress id' });
  }

  const updates = {};
  for (const field of EDITABLE_PROGRESS_FIELDS) {
    if (Object.hasOwn(req.body ?? {}, field)) {
      updates[field] = req.body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      message: `Provide at least one editable field: ${EDITABLE_PROGRESS_FIELDS.join(', ')}`,
    });
  }
  updates.updated_date = new Date();

  try {
    const ownedProgress = await findOwnedProgress(req.params.id, req.user.company_id);
    if (!ownedProgress) {
      return res.status(404).json({ message: 'Progress update not found' });
    }

    const progress = await ProgressUpdate.findByIdAndUpdate(
      ownedProgress._id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );

    return res.status(200).json({
      message: 'Progress update updated successfully',
      progress,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Progress update failed:', error);
    return res.status(500).json({ message: 'Could not update progress' });
  }
}

export async function addProgressPhoto(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid progress id' });
  }

  const { image_url } = req.body ?? {};
  if (typeof image_url !== 'string' || !image_url.trim()) {
    return res.status(400).json({ message: 'image_url is required' });
  }

  try {
    const progress = await findOwnedProgress(req.params.id, req.user.company_id);
    if (!progress) {
      return res.status(404).json({ message: 'Progress update not found' });
    }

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
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Progress photo creation failed:', error);
    return res.status(500).json({ message: 'Could not add progress photo' });
  }
}

export async function deleteProgressPhoto(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid progress photo id' });
  }

  try {
    const progressPhoto = await ProgressPhoto.findById(req.params.id);
    if (!progressPhoto) {
      return res.status(404).json({ message: 'Progress photo not found' });
    }

    const project = await findOwnedProject(progressPhoto.project_id, req.user.company_id);
    if (!project) {
      return res.status(404).json({ message: 'Progress photo not found' });
    }

    await progressPhoto.deleteOne();
    return res.status(200).json({
      message: 'Progress photo deleted successfully',
      progress_photo: progressPhoto,
    });
  } catch (error) {
    console.error('Progress photo deletion failed:', error);
    return res.status(500).json({ message: 'Could not delete progress photo' });
  }
}
