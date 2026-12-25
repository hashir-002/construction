import mongoose from 'mongoose';
import FinancialTransaction from '../../models/FinancialTransaction.js';
import LabourAttendance from '../../models/LabourAttendance.js';
import Project from '../../models/Project.js';
import WageRecord from '../../models/WageRecord.js';
import Worker from '../../models/Worker.js';

const EDITABLE_WORKER_FIELDS = [
  'project_id',
  'full_name',
  'phone',
  'wage_amount',
  'worker_type',
];

function ensureOwnerHasCompany(req, res) {
  if (!req.user.company_id) {
    res.status(400).json({ message: 'Owner must be associated with a company' });
    return false;
  }
  return true;
}

function hasValidId(id) {
  return mongoose.isValidObjectId(id);
}

function validationResponse(error, res, fallbackMessage) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  console.error(`${fallbackMessage}:`, error);
  return res.status(500).json({ message: fallbackMessage });
}

async function companyOwnsProject(projectId, companyId, session) {
  if (!hasValidId(projectId)) return false;
  return Boolean(await Project.exists({
    _id: projectId,
    company_id: companyId,
  }).session(session ?? null));
}

export async function addWorker(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  const {
    project_id,
    full_name,
    phone,
    wage_amount,
    worker_type,
  } = req.body ?? {};

  if (!hasValidId(project_id)) {
    return res.status(400).json({ message: 'Invalid project_id' });
  }
  if (typeof full_name !== 'string' || !full_name.trim()) {
    return res.status(400).json({ message: 'full_name is required' });
  }

  try {
    if (!await companyOwnsProject(project_id, req.user.company_id)) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const worker = await Worker.create({
      company_id: req.user.company_id,
      project_id,
      full_name: full_name.trim(),
      phone,
      wage_amount,
      worker_type,
    });

    return res.status(201).json({
      message: 'Worker created successfully',
      worker,
    });
  } catch (error) {
    return validationResponse(error, res, 'Could not create worker');
  }
}

export async function getAllWorkers(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!hasValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  try {
    if (!await companyOwnsProject(req.params.id, req.user.company_id)) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const workers = await Worker.find({
      project_id: req.params.id,
      company_id: req.user.company_id,
    }).sort({ created_at: -1 });

    return res.status(200).json({ workers });
  } catch (error) {
    console.error('Workers retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve workers' });
  }
}

export async function getWorkerDetails(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!hasValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid worker id' });
  }

  try {
    const worker = await Worker.findOne({
      _id: req.params.id,
      company_id: req.user.company_id,
    });

    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }
    return res.status(200).json({ worker });
  } catch (error) {
    console.error('Worker details retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve worker details' });
  }
}

export async function getWorkerAttendance(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!hasValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid worker id' });
  }

  try {
    const worker = await Worker.findOne({
      _id: req.params.id,
      company_id: req.user.company_id,
    });

    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    const attendance = await LabourAttendance.find({
      worker_id: worker._id,
    }).sort({ attendance_date: -1 });

    return res.status(200).json({ attendance });
  } catch (error) {
    console.error('Worker attendance retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve worker attendance' });
  }
}

export async function updateWorker(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!hasValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid worker id' });
  }

  const updates = {};
  for (const field of EDITABLE_WORKER_FIELDS) {
    if (Object.hasOwn(req.body ?? {}, field)) updates[field] = req.body[field];
  }
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      message: `Provide at least one editable field: ${EDITABLE_WORKER_FIELDS.join(', ')}`,
    });
  }
  if (Object.hasOwn(updates, 'full_name')) {
    if (typeof updates.full_name !== 'string' || !updates.full_name.trim()) {
      return res.status(400).json({ message: 'Invalid full_name' });
    }
    updates.full_name = updates.full_name.trim();
  }
  if (Object.hasOwn(updates, 'project_id') && !hasValidId(updates.project_id)) {
    return res.status(400).json({ message: 'Invalid project_id' });
  }

  try {
    if (Object.hasOwn(updates, 'project_id')
        && !await companyOwnsProject(updates.project_id, req.user.company_id)) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const worker = await Worker.findOneAndUpdate(
      { _id: req.params.id, company_id: req.user.company_id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    return res.status(200).json({
      message: 'Worker updated successfully',
      worker,
    });
  } catch (error) {
    return validationResponse(error, res, 'Could not update worker');
  }
}

export async function deleteWorker(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!hasValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid worker id' });
  }

  try {
    let worker;
    let deletedAttendanceCount;
    let deletedWageRecordCount;
    let updatedFinancialTransactionCount;

    await mongoose.connection.transaction(async (session) => {
      worker = await Worker.findOne({
        _id: req.params.id,
        company_id: req.user.company_id,
      }).session(session);
      if (!worker) {
        const error = new Error('Worker not found');
        error.statusCode = 404;
        throw error;
      }

      const financialResult = await FinancialTransaction.updateMany(
        {
          company_id: req.user.company_id,
          labour_id: worker._id,
        },
        { $set: { labour_id: worker.full_name } },
        { session }
      );
      updatedFinancialTransactionCount = financialResult.modifiedCount;

      const attendanceResult = await LabourAttendance.deleteMany(
        { worker_id: worker._id },
        { session }
      );
      deletedAttendanceCount = attendanceResult.deletedCount;

      const wageRecordResult = await WageRecord.deleteMany(
        { worker_id: worker._id },
        { session }
      );
      deletedWageRecordCount = wageRecordResult.deletedCount;

      await Worker.deleteOne({ _id: worker._id }, { session });
    });

    return res.status(200).json({
      message: 'Worker and related records deleted successfully',
      worker,
      deleted_attendance_count: deletedAttendanceCount,
      deleted_wage_record_count: deletedWageRecordCount,
      updated_financial_transaction_count: updatedFinancialTransactionCount,
    });
  } catch (error) {
    if (error.statusCode === 404) {
      return res.status(404).json({ message: error.message });
    }
    console.error('Worker deletion failed:', error);
    return res.status(500).json({ message: 'Could not delete worker' });
  }
}

export async function markAttendance(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!hasValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid worker id' });
  }

  const { attendance_date, status, overtime_hours } = req.body ?? {};
  const parsedDate = new Date(attendance_date);
  if (!attendance_date || Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ message: 'Valid attendance_date is required' });
  }
  if (!['present', 'absent'].includes(status)) {
    return res.status(400).json({ message: 'status must be present or absent' });
  }
  if (overtime_hours != null
      && (typeof overtime_hours !== 'number' || overtime_hours < 0)) {
    return res.status(400).json({ message: 'overtime_hours must be a non-negative number' });
  }

  // Attendance is day-based; normalization also makes the unique index reliable
  // when clients submit different times for the same calendar date.
  parsedDate.setUTCHours(0, 0, 0, 0);

  try {
    let attendance;
    let worker;
    await mongoose.connection.transaction(async (session) => {
      worker = await Worker.findOne({
        _id: req.params.id,
        company_id: req.user.company_id,
      }).session(session);
      if (!worker) {
        const error = new Error('Worker not found');
        error.statusCode = 404;
        throw error;
      }

      [attendance] = await LabourAttendance.create([{
        worker_id: worker._id,
        attendance_date: parsedDate,
        status,
        overtime_hours,
        recorded_by: req.user._id,
        is_paid: false,
      }], { session });

      if (status === 'present') {
        worker = await Worker.findByIdAndUpdate(
          worker._id,
          { $inc: { due_wage_amount: worker.wage_amount } },
          { returnDocument: 'after', session, runValidators: true }
        );
      }
    });

    return res.status(201).json({
      message: 'Attendance marked successfully',
      attendance,
      worker,
    });
  } catch (error) {
    if (error.statusCode === 404) {
      return res.status(404).json({ message: error.message });
    }
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Attendance has already been marked for this worker on this date',
      });
    }
    return validationResponse(error, res, 'Could not mark attendance');
  }
}

export async function clearDue(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!hasValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid worker id' });
  }

  try {
    let worker;
    let paidAmount;
    let paidAttendanceCount;
    let financialTransaction;
    let wageRecord;
    let project;
    const paidAt = new Date();

    await mongoose.connection.transaction(async (session) => {
      worker = await Worker.findOne({
        _id: req.params.id,
        company_id: req.user.company_id,
      }).session(session);
      if (!worker) {
        const error = new Error('Worker not found');
        error.statusCode = 404;
        throw error;
      }

      const unpaidAttendanceCount = await LabourAttendance.countDocuments({
        worker_id: worker._id,
        is_paid: false,
      }).session(session);
      if (unpaidAttendanceCount === 0) {
        const error = new Error('No unpaid attendance records found');
        error.statusCode = 409;
        throw error;
      }

      paidAmount = worker.due_wage_amount;

      project = await Project.findOne({
        _id: worker.project_id,
        company_id: req.user.company_id,
      }).session(session);
      if (!project) {
        const error = new Error('Worker project not found');
        error.statusCode = 404;
        throw error;
      }

      const currentProjectBalance = project.project_balance ?? 0;
      if (currentProjectBalance < paidAmount) {
        const error = new Error('Project balance is insufficient to clear this due');
        error.statusCode = 409;
        throw error;
      }

      const attendanceResult = await LabourAttendance.updateMany(
        { worker_id: worker._id, is_paid: false },
        { $set: { is_paid: true } },
        { session }
      );
      paidAttendanceCount = attendanceResult.modifiedCount;

      worker = await Worker.findByIdAndUpdate(
        worker._id,
        { $set: { due_wage_amount: 0 } },
        { returnDocument: 'after', session, runValidators: true }
      );

      [financialTransaction] = await FinancialTransaction.create([{
        company_id: req.user.company_id,
        project_id: worker.project_id,
        transaction_type: 'expense',
        category: 'labour_wage',
        amount: paidAmount,
        labour_id: worker._id,
        transaction_date: paidAt,
        recorded_by: req.user._id,
      }], { session });

      [wageRecord] = await WageRecord.create([{
        worker_id: worker._id,
        project_id: worker.project_id,
        wage_date: paidAt,
        amount: paidAmount,
      }], { session });

      project.project_expenses = (project.project_expenses ?? 0) + paidAmount;
      project.project_balance = currentProjectBalance - paidAmount;
      await project.save({ session });
    });

    return res.status(200).json({
      message: 'Worker dues cleared successfully',
      paid_amount: paidAmount,
      paid_attendance_count: paidAttendanceCount,
      worker,
      financial_transaction: financialTransaction,
      wage_record: wageRecord,
      project,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    return validationResponse(error, res, 'Could not clear worker dues');
  }
}
