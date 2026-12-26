import mongoose from 'mongoose';
import FinancialTransaction from '../../models/FinancialTransaction.js';
import Material from '../../models/Material.js';
import Party from '../../models/Party.js';
import Project from '../../models/Project.js';
import StockRequest from '../../models/StockRequest.js';
import StockTransaction from '../../models/StockTransaction.js';

function ensureOwnerHasCompany(req, res) {
  if (!req.user.company_id) {
    res.status(400).json({ message: 'Owner must be associated with a company' });
    return false;
  }
  return true;
}

function isValidId(value) {
  return mongoose.isValidObjectId(value);
}

function isNonNegativeNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function handleError(error, res, message) {
  if (error.statusCode) {
    return res.status(error.statusCode).json({ message: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: 'This material already exists in the project' });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  console.error(`${message}:`, error);
  return res.status(500).json({ message });
}

async function getOwnedProject(projectId, companyId, session = null) {
  if (!isValidId(projectId)) return null;
  return Project.findOne({
    _id: projectId,
    company_id: companyId,
  }).session(session);
}

export async function addMaterial(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  const {
    project_id,
    material_name,
    category,
    unit,
  } = req.body ?? {};

  if (!isValidId(project_id)) {
    return res.status(400).json({ message: 'Invalid project_id' });
  }
  if (typeof material_name !== 'string' || !material_name.trim()) {
    return res.status(400).json({ message: 'material_name is required' });
  }
  if (typeof unit !== 'string' || !unit.trim()) {
    return res.status(400).json({ message: 'unit is required' });
  }

  try {
    if (!await getOwnedProject(project_id, req.user.company_id)) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const material = await Material.create({
      company_id: req.user.company_id,
      project_id,
      material_name: material_name.trim(),
      category,
      unit: unit.trim(),
    });

    return res.status(201).json({
      message: 'Material created successfully',
      material,
    });
  } catch (error) {
    return handleError(error, res, 'Could not create material');
  }
}

export async function getMaterials(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  try {
    if (!await getOwnedProject(req.params.id, req.user.company_id)) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const materials = await Material.find({
      company_id: req.user.company_id,
      project_id: req.params.id,
    }).sort({ created_at: -1 });

    return res.status(200).json({ materials });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve materials');
  }
}

export async function deleteMaterial(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid material id' });
  }

  try {
    let material;
    let deletedFinancialTransactionCount = 0;
    let deletedStockTransactionCount = 0;
    let deletedStockRequestCount = 0;

    await mongoose.connection.transaction(async (session) => {
      material = await Material.findOne({
        _id: req.params.id,
        company_id: req.user.company_id,
      }).session(session);
      if (!material) {
        const error = new Error('Material not found');
        error.statusCode = 404;
        throw error;
      }

      const stockTransactionIds = await StockTransaction.distinct('_id', {
        material_id: material._id,
      }).session(session);

      if (stockTransactionIds.length > 0) {
        const financialResult = await FinancialTransaction.deleteMany({
          company_id: req.user.company_id,
          stock_transaction_id: { $in: stockTransactionIds },
        }, { session });
        deletedFinancialTransactionCount = financialResult.deletedCount;
      }

      const stockRequestResult = await StockRequest.deleteMany(
        { material_id: material._id },
        { session }
      );
      deletedStockRequestCount = stockRequestResult.deletedCount;

      const stockTransactionResult = await StockTransaction.deleteMany(
        { material_id: material._id },
        { session }
      );
      deletedStockTransactionCount = stockTransactionResult.deletedCount;

      await Material.deleteOne({ _id: material._id }, { session });
    });

    return res.status(200).json({
      message: 'Material and all related records deleted successfully',
      material,
      deleted_financial_transaction_count: deletedFinancialTransactionCount,
      deleted_stock_transaction_count: deletedStockTransactionCount,
      deleted_stock_request_count: deletedStockRequestCount,
    });
  } catch (error) {
    return handleError(error, res, 'Could not delete material');
  }
}

export async function addPurchasedMaterialTransaction(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  const {
    material_id,
    supplier_name,
    quantity,
    unit_price,
    discount,
    transaction_date,
    party_id,
    amount,
  } = req.body ?? {};

  if (!isValidId(material_id)) {
    return res.status(400).json({ message: 'Invalid material_id' });
  }
  if (!isValidId(party_id)) {
    return res.status(400).json({ message: 'Invalid party_id' });
  }
  if (typeof supplier_name !== 'string' || !supplier_name.trim()) {
    return res.status(400).json({ message: 'supplier_name is required' });
  }
  for (const [field, value] of Object.entries({ quantity, unit_price, discount, amount })) {
    if (!isNonNegativeNumber(value)) {
      return res.status(400).json({ message: `${field} must be a non-negative number` });
    }
  }

  const parsedTransactionDate = new Date(transaction_date);
  if (!transaction_date || Number.isNaN(parsedTransactionDate.getTime())) {
    return res.status(400).json({ message: 'Valid transaction_date is required' });
  }

  // This calculation follows the requested API contract exactly.
  const totalAmount = unit_price - discount;
  if (totalAmount < 0) {
    return res.status(400).json({ message: 'discount cannot exceed unit_price' });
  }
  if (amount > totalAmount) {
    return res.status(400).json({ message: 'amount cannot exceed total_amount' });
  }

  try {
    let project;
    let stockTransaction;
    let expenseTransaction;
    let dueTransaction = null;

    await mongoose.connection.transaction(async (session) => {
      project = await getOwnedProject(req.params.id, req.user.company_id, session);
      if (!project) {
        const error = new Error('Project not found');
        error.statusCode = 404;
        throw error;
      }

      const material = await Material.findOne({
        _id: material_id,
        project_id: project._id,
        company_id: req.user.company_id,
      }).session(session);
      if (!material) {
        const error = new Error('Material not found in this project');
        error.statusCode = 404;
        throw error;
      }

      const party = await Party.exists({
        _id: party_id,
        company_id: req.user.company_id,
      }).session(session);
      if (!party) {
        const error = new Error('Party not found');
        error.statusCode = 404;
        throw error;
      }

      const currentProjectBalance = project.project_balance ?? 0;
      if (currentProjectBalance < amount) {
        const error = new Error('Project balance is insufficient for this payment');
        error.statusCode = 409;
        throw error;
      }

      [stockTransaction] = await StockTransaction.create([{
        project_id: project._id,
        material_id: material._id,
        supplier_name: supplier_name.trim(),
        transaction_type: 'purchase',
        quantity,
        unit_price,
        discount,
        total_amount: totalAmount,
        transaction_date: parsedTransactionDate,
        recorded_by: req.user._id,
      }], { session });

      [expenseTransaction] = await FinancialTransaction.create([{
        company_id: req.user.company_id,
        project_id: project._id,
        party_id,
        transaction_type: 'expense',
        category: 'material_purchase',
        amount,
        stock_transaction_id: stockTransaction._id,
        transaction_date: parsedTransactionDate,
        recorded_by: req.user._id,
      }], { session });

      const dueAmount = totalAmount - amount;
      if (dueAmount > 0) {
        [dueTransaction] = await FinancialTransaction.create([{
          company_id: req.user.company_id,
          project_id: project._id,
          party_id,
          transaction_type: 'due',
          category: 'material_purchase',
          amount: dueAmount,
          stock_transaction_id: stockTransaction._id,
          transaction_date: parsedTransactionDate,
          recorded_by: req.user._id,
        }], { session });
      }

      project.project_expenses = (project.project_expenses ?? 0) + amount;
      project.project_balance = currentProjectBalance - amount;
      await project.save({ session });
    });

    return res.status(201).json({
      message: 'Purchased material transaction created successfully',
      total_amount: totalAmount,
      stock_transaction: stockTransaction,
      expense_transaction: expenseTransaction,
      due_transaction: dueTransaction,
      project,
    });
  } catch (error) {
    return handleError(error, res, 'Could not create purchased material transaction');
  }
}

export async function addMaterialConsumption(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  const { material_id, quantity } = req.body ?? {};
  if (!isValidId(material_id)) {
    return res.status(400).json({ message: 'Invalid material_id' });
  }
  if (!isNonNegativeNumber(quantity) || quantity === 0) {
    return res.status(400).json({ message: 'quantity must be a positive number' });
  }

  try {
    const project = await getOwnedProject(req.params.id, req.user.company_id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const material = await Material.findOne({
      _id: material_id,
      project_id: project._id,
      company_id: req.user.company_id,
    });
    if (!material) {
      return res.status(404).json({ message: 'Material not found in this project' });
    }

    const stockTransaction = await StockTransaction.create({
      project_id: project._id,
      material_id: material._id,
      transaction_type: 'consumed',
      quantity,
      transaction_date: new Date(),
      recorded_by: req.user._id,
    });

    return res.status(201).json({
      message: 'Material consumption recorded successfully',
      stock_transaction: stockTransaction,
    });
  } catch (error) {
    return handleError(error, res, 'Could not record material consumption');
  }
}

export async function getMaterialConsumption(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid material id' });
  }

  try {
    const material = await Material.findOne({
      _id: req.params.id,
      company_id: req.user.company_id,
    });
    if (!material) {
      return res.status(404).json({ message: 'Material not found' });
    }

    const stockTransactions = await StockTransaction.find({
      project_id: material.project_id,
      material_id: material._id,
      transaction_type: 'consumed',
    }).sort({ transaction_date: -1, created_at: -1 });

    return res.status(200).json({
      material,
      stock_transactions: stockTransactions,
    });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve material consumption');
  }
}

export async function getPurchaseTransactions(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  const { id: projectId, materialId } = req.params;
  if (!isValidId(projectId)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }
  if (!isValidId(materialId)) {
    return res.status(400).json({ message: 'Invalid material id' });
  }

  try {
    const project = await getOwnedProject(projectId, req.user.company_id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const material = await Material.findOne({
      _id: materialId,
      project_id: project._id,
      company_id: req.user.company_id,
    });
    if (!material) {
      return res.status(404).json({ message: 'Material not found in this project' });
    }

    const stockTransactions = await StockTransaction.find({
      project_id: project._id,
      material_id: material._id,
      transaction_type: 'purchase',
    }).sort({ transaction_date: -1, created_at: -1 });

    const financialTransactions = stockTransactions.length === 0
      ? []
      : await FinancialTransaction.find({
        company_id: req.user.company_id,
        project_id: project._id,
        stock_transaction_id: { $in: stockTransactions.map(({ _id }) => _id) },
      }).sort({ transaction_date: -1, created_at: -1 });

    return res.status(200).json({
      stock_transactions: stockTransactions,
      financial_transactions: financialTransactions,
    });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve purchase transactions');
  }
}

export async function getStockRequests(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  try {
    const stockRequests = await StockRequest.find({
      company_id: req.user.company_id,
    }).sort({ created_at: -1 });

    return res.status(200).json({ stock_requests: stockRequests });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve stock requests');
  }
}

export async function acceptStockRequest(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid stock request id' });
  }

  try {
    const stockRequest = await StockRequest.findOneAndUpdate(
      {
        _id: req.params.id,
        company_id: req.user.company_id,
      },
      { $set: { status: 'approved' } },
      { returnDocument: 'after', runValidators: true }
    );

    if (!stockRequest) {
      return res.status(404).json({ message: 'Stock request not found' });
    }

    return res.status(200).json({
      message: 'Stock request approved successfully',
      stock_request: stockRequest,
    });
  } catch (error) {
    return handleError(error, res, 'Could not approve stock request');
  }
}
