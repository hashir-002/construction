import mongoose from 'mongoose';
import FinancialTransaction from '../../models/FinancialTransaction.js';
import LabourAttendance from '../../models/LabourAttendance.js';
import Project from '../../models/Project.js';
import WageRecord from '../../models/WageRecord.js';
import Worker from '../../models/Worker.js';

const EDITABLE_WORKER_FIELDS = ['project_id', 'full_name', 'phone', 'wage_amount', 'worker_type'];

function ensureManagerHasCompany(req, res) {
  if (!req.user.company_id) {
    res.status(400).json({ message: 'Manager must be associated with a company' });
    return false;
  }
  return true;
}

function validId(id) {
  return mongoose.isValidObjectId(id);
}

function handleError(error, res, fallback) {
  if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
  if (error.code === 11000) {
    return res.status(409).json({ message: 'Attendance has already been marked for this worker on this date' });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  console.error(`${fallback}:`, error);
  return res.status(500).json({ message: fallback });
}

async function assignedProject(projectId, req, session = null) {
  if (!validId(projectId)) return null;
  const query = Project.findOne({
    _id: projectId,
    company_id: req.user.company_id,
    manager_id: req.user._id,
  });
  if (session) query.session(session);
  return query;
}

async function assignedWorker(workerId, req, session = null) {
  if (!validId(workerId)) return null;
  const query = Worker.findOne({ _id: workerId, company_id: req.user.company_id });
  if (session) query.session(session);
  const worker = await query;
  if (!worker || !await assignedProject(worker.project_id, req, session)) return null;
  return worker;
}

export async function addWorker(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  const { project_id, full_name, phone, wage_amount, worker_type } = req.body ?? {};
  if (!validId(project_id)) return res.status(400).json({ message: 'Invalid project_id' });
  if (typeof full_name !== 'string' || !full_name.trim()) {
    return res.status(400).json({ message: 'full_name is required' });
  }

  try {
    if (!await assignedProject(project_id, req)) {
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
    return res.status(201).json({ message: 'Worker created successfully', worker });
  } catch (error) {
    return handleError(error, res, 'Could not create worker');
  }
}

export async function getAllWorkers(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid project id' });
  try {
    const project = await assignedProject(req.params.id, req);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    const workers = await Worker.find({
      project_id: project._id,
      company_id: req.user.company_id,
    }).sort({ created_at: -1 });
    return res.status(200).json({ workers });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve workers');
  }
}

export async function getWorkerDetails(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid worker id' });
  try {
    const worker = await assignedWorker(req.params.id, req);
    if (!worker) return res.status(404).json({ message: 'Worker not found' });
    return res.status(200).json({ worker });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve worker details');
  }
}

export async function updateWorker(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid worker id' });

  const updates = {};
  for (const field of EDITABLE_WORKER_FIELDS) {
    if (Object.hasOwn(req.body ?? {}, field)) updates[field] = req.body[field];
  }
  if (!Object.keys(updates).length) {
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
  if (Object.hasOwn(updates, 'project_id') && !validId(updates.project_id)) {
    return res.status(400).json({ message: 'Invalid project_id' });
  }

  try {
    const currentWorker = await assignedWorker(req.params.id, req);
    if (!currentWorker) return res.status(404).json({ message: 'Worker not found' });
    if (updates.project_id && !await assignedProject(updates.project_id, req)) {
      return res.status(404).json({ message: 'Project not found' });
    }
    const worker = await Worker.findByIdAndUpdate(
      currentWorker._id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
    return res.status(200).json({ message: 'Worker updated successfully', worker });
  } catch (error) {
    return handleError(error, res, 'Could not update worker');
  }
}

export async function deleteWorker(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid worker id' });
  try {
    let worker;
    let deletedAttendanceCount;
    let deletedWageRecordCount;
    let updatedFinancialTransactionCount;
    await mongoose.connection.transaction(async (session) => {
      worker = await assignedWorker(req.params.id, req, session);
      if (!worker) throw Object.assign(new Error('Worker not found'), { statusCode: 404 });
      const financialResult = await FinancialTransaction.updateMany(
        { company_id: req.user.company_id, labour_id: worker._id },
        { $set: { labour_id: worker.full_name } },
        { session }
      );
      updatedFinancialTransactionCount = financialResult.modifiedCount;
      deletedAttendanceCount = (await LabourAttendance.deleteMany(
        { worker_id: worker._id }, { session }
      )).deletedCount;
      deletedWageRecordCount = (await WageRecord.deleteMany(
        { worker_id: worker._id }, { session }
      )).deletedCount;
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
    return handleError(error, res, 'Could not delete worker');
  }
}

export async function markAttendance(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid worker id' });
  const { attendance_date, status, overtime_hours } = req.body ?? {};
  const parsedDate = new Date(attendance_date);
  if (!attendance_date || Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ message: 'Valid attendance_date is required' });
  }
  if (!['present', 'absent'].includes(status)) {
    return res.status(400).json({ message: 'status must be present or absent' });
  }
  if (overtime_hours != null && (typeof overtime_hours !== 'number' || overtime_hours < 0)) {
    return res.status(400).json({ message: 'overtime_hours must be a non-negative number' });
  }
  parsedDate.setUTCHours(0, 0, 0, 0);

  try {
    let attendance;
    let worker;
    await mongoose.connection.transaction(async (session) => {
      worker = await assignedWorker(req.params.id, req, session);
      if (!worker) throw Object.assign(new Error('Worker not found'), { statusCode: 404 });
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
    return res.status(201).json({ message: 'Attendance marked successfully', attendance, worker });
  } catch (error) {
    return handleError(error, res, 'Could not mark attendance');
  }
}

export async function clearDue(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid worker id' });
  try {
    let worker;
    let project;
    let paidAmount;
    let paidAttendanceCount;
    let financialTransaction;
    let wageRecord;
    const paidAt = new Date();
    await mongoose.connection.transaction(async (session) => {
      worker = await assignedWorker(req.params.id, req, session);
      if (!worker) throw Object.assign(new Error('Worker not found'), { statusCode: 404 });
      const unpaidCount = await LabourAttendance.countDocuments({
        worker_id: worker._id,
        is_paid: false,
      }).session(session);
      if (!unpaidCount) {
        throw Object.assign(new Error('No unpaid attendance records found'), { statusCode: 409 });
      }
      paidAmount = worker.due_wage_amount;
      project = await assignedProject(worker.project_id, req, session);
      if (!project) throw Object.assign(new Error('Worker project not found'), { statusCode: 404 });
      const currentBalance = project.project_balance ?? 0;
      if (currentBalance < paidAmount) {
        throw Object.assign(new Error('Project balance is insufficient to clear this due'), { statusCode: 409 });
      }
      paidAttendanceCount = (await LabourAttendance.updateMany(
        { worker_id: worker._id, is_paid: false },
        { $set: { is_paid: true } },
        { session }
      )).modifiedCount;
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
      project.project_balance = currentBalance - paidAmount;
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
    return handleError(error, res, 'Could not clear worker dues');
  }
}
