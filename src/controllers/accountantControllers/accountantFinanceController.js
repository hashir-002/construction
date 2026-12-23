import mongoose from 'mongoose';
import FinancialTransaction, { FINANCIAL_CATEGORIES } from '../../models/FinancialTransaction.js';
import Party, { PARTY_TYPES } from '../../models/Party.js';
import Project from '../../models/Project.js';

const PARTY_FIELDS = ['name', 'party_type', 'phone', 'address', 'project_id'];
const PAYMENT_FIELDS = ['party_id', 'transaction_type', 'category', 'amount', 'transaction_date'];

function ensureAccountantHasCompany(req, res) {
  if (!req.user.company_id) {
    res.status(400).json({ message: 'Accountant must be associated with a company' });
    return false;
  }
  return true;
}

function validId(id) {
  return mongoose.isValidObjectId(id);
}

function positiveAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

function editableFields(body, fields) {
  return Object.fromEntries(fields
    .filter((field) => Object.hasOwn(body ?? {}, field))
    .map((field) => [field, body[field]]));
}

function handleError(error, res, fallback) {
  if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  console.error(`${fallback}:`, error);
  return res.status(500).json({ message: fallback });
}

function companyProject(id, companyId, session = null) {
  const query = Project.findOne({ _id: id, company_id: companyId });
  if (session) query.session(session);
  return query;
}

export async function addClientPayment(req, res) {
  if (!ensureAccountantHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid project id' });
  const amount = positiveAmount(req.body?.amount);
  if (amount === null) return res.status(400).json({ message: 'amount must be a positive number' });
  if (!req.body?.transaction_date || Number.isNaN(Date.parse(req.body.transaction_date))) {
    return res.status(400).json({ message: 'A valid transaction_date is required' });
  }

  try {
    let transaction;
    let project;
    await mongoose.connection.transaction(async (session) => {
      project = await companyProject(req.params.id, req.user.company_id, session);
      if (!project) throw Object.assign(new Error('Project not found'), { statusCode: 404 });
      const client = await Party.findOne({
        company_id: req.user.company_id,
        project_id: project._id,
        party_type: 'client',
      }).session(session);
      if (!client) {
        throw Object.assign(new Error('Client party not found for this project'), { statusCode: 404 });
      }
      [transaction] = await FinancialTransaction.create([{
        company_id: req.user.company_id,
        project_id: project._id,
        party_id: client._id,
        transaction_type: 'income',
        category: 'client_payment',
        amount,
        transaction_date: req.body.transaction_date,
        recorded_by: req.user._id,
      }], { session });
      project.project_balance = (project.project_balance ?? 0) + amount;
      await project.save({ session });
    });
    return res.status(201).json({
      message: 'Client payment added successfully',
      financial_transaction: transaction,
      project,
    });
  } catch (error) {
    return handleError(error, res, 'Could not add client payment');
  }
}

export async function getFinancialTransactions(req, res) {
  if (!ensureAccountantHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid project id' });
  try {
    if (!await companyProject(req.params.id, req.user.company_id)) {
      return res.status(404).json({ message: 'Project not found' });
    }
    const financialTransactions = await FinancialTransaction.find({
      company_id: req.user.company_id,
      project_id: req.params.id,
    }).populate('party_id').sort({ transaction_date: -1, created_at: -1 });
    return res.status(200).json({ financial_transactions: financialTransactions });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve financial transactions');
  }
}

export async function addPayment(req, res) {
  if (!ensureAccountantHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid project id' });
  const { party_id, category, transaction_date } = req.body ?? {};
  const amount = positiveAmount(req.body?.amount);
  if (!validId(party_id)) return res.status(400).json({ message: 'Invalid party_id' });
  if (!FINANCIAL_CATEGORIES.includes(category)) return res.status(400).json({ message: 'Invalid category' });
  if (amount === null) return res.status(400).json({ message: 'amount must be a positive number' });
  if (transaction_date && Number.isNaN(Date.parse(transaction_date))) {
    return res.status(400).json({ message: 'transaction_date must be valid' });
  }

  try {
    if (!await companyProject(req.params.id, req.user.company_id)) {
      return res.status(404).json({ message: 'Project not found' });
    }
    if (!await Party.exists({ _id: party_id, company_id: req.user.company_id })) {
      return res.status(404).json({ message: 'Party not found' });
    }
    const transaction = await FinancialTransaction.create({
      company_id: req.user.company_id,
      project_id: req.params.id,
      party_id,
      transaction_type: 'expense',
      category,
      amount,
      transaction_date: transaction_date ?? new Date(),
      recorded_by: req.user._id,
    });
    return res.status(201).json({
      message: 'Payment added successfully',
      financial_transaction: transaction,
    });
  } catch (error) {
    return handleError(error, res, 'Could not add payment');
  }
}

export async function addParty(req, res) {
  if (!ensureAccountantHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid project id' });
  const { name, party_type, phone } = req.body ?? {};
  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ message: 'name is required' });
  }
  if (!PARTY_TYPES.includes(party_type)) return res.status(400).json({ message: 'Invalid party_type' });
  try {
    if (!await companyProject(req.params.id, req.user.company_id)) {
      return res.status(404).json({ message: 'Project not found' });
    }
    const party = await Party.create({
      company_id: req.user.company_id,
      project_id: req.params.id,
      name: name.trim(),
      party_type,
      phone,
    });
    return res.status(201).json({ message: 'Party added successfully', party });
  } catch (error) {
    return handleError(error, res, 'Could not add party');
  }
}

export async function updateParty(req, res) {
  if (!ensureAccountantHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid party id' });
  const updates = editableFields(req.body, PARTY_FIELDS);
  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: 'Provide at least one editable party field' });
  }
  if (updates.project_id && !validId(updates.project_id)) {
    return res.status(400).json({ message: 'Invalid project_id' });
  }
  try {
    if (updates.project_id && !await companyProject(updates.project_id, req.user.company_id)) {
      return res.status(404).json({ message: 'Project not found' });
    }
    const party = await Party.findOneAndUpdate(
      { _id: req.params.id, company_id: req.user.company_id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
    if (!party) return res.status(404).json({ message: 'Party not found' });
    return res.status(200).json({ message: 'Party updated successfully', party });
  } catch (error) {
    return handleError(error, res, 'Could not update party');
  }
}

export async function updatePayment(req, res) {
  if (!ensureAccountantHasCompany(req, res)) return;
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid financial transaction id' });
  }
  const updates = editableFields(req.body, PAYMENT_FIELDS);
  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: 'Provide at least one editable payment field' });
  }
  if (updates.party_id && !validId(updates.party_id)) {
    return res.status(400).json({ message: 'Invalid party_id' });
  }
  if (updates.amount !== undefined && positiveAmount(updates.amount) === null) {
    return res.status(400).json({ message: 'amount must be a positive number' });
  }
  try {
    if (updates.party_id
        && !await Party.exists({ _id: updates.party_id, company_id: req.user.company_id })) {
      return res.status(404).json({ message: 'Party not found' });
    }
    const transaction = await FinancialTransaction.findOneAndUpdate(
      { _id: req.params.id, company_id: req.user.company_id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
    if (!transaction) {
      return res.status(404).json({ message: 'Financial transaction not found' });
    }
    return res.status(200).json({
      message: 'Payment updated successfully',
      financial_transaction: transaction,
    });
  } catch (error) {
    return handleError(error, res, 'Could not update payment');
  }
}

export async function deleteParty(req, res) {
  if (!ensureAccountantHasCompany(req, res)) return;
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid party id' });
  try {
    const party = await Party.findOneAndDelete({
      _id: req.params.id,
      company_id: req.user.company_id,
    });
    if (!party) return res.status(404).json({ message: 'Party not found' });
    return res.status(200).json({ message: 'Party deleted successfully', party });
  } catch (error) {
    return handleError(error, res, 'Could not delete party');
  }
}

export async function deletePayment(req, res) {
  if (!ensureAccountantHasCompany(req, res)) return;
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid financial transaction id' });
  }
  try {
    const transaction = await FinancialTransaction.findOneAndDelete({
      _id: req.params.id,
      company_id: req.user.company_id,
    });
    if (!transaction) {
      return res.status(404).json({ message: 'Financial transaction not found' });
    }
    return res.status(200).json({
      message: 'Payment deleted successfully',
      financial_transaction: transaction,
    });
  } catch (error) {
    return handleError(error, res, 'Could not delete payment');
  }
}
