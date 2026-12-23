import mongoose from 'mongoose';
import FinancialTransaction from '../../models/FinancialTransaction.js';
import Material from '../../models/Material.js';
import Project from '../../models/Project.js';
import StockRequest from '../../models/StockRequest.js';
import StockTransaction from '../../models/StockTransaction.js';

function isValidId(value) {
  return mongoose.isValidObjectId(value);
}

function isPositiveNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function ensureManagerHasCompany(req, res) {
  if (!req.user.company_id) {
    res.status(400).json({ message: 'Manager must be associated with a company' });
    return false;
  }
  return true;
}

function handleError(error, res, message) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  console.error(`${message}:`, error);
  return res.status(500).json({ message });
}

async function getAssignedProject(projectId, req) {
  if (!isValidId(projectId)) return null;
  return Project.findOne({
    _id: projectId,
    company_id: req.user.company_id,
    manager_id: req.user._id,
  });
}

async function getProjectMaterial(materialId, projectId, companyId) {
  return Material.findOne({
    _id: materialId,
    project_id: projectId,
    company_id: companyId,
  });
}

export async function getMaterials(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  try {
    const project = await getAssignedProject(req.params.id, req);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const materials = await Material.find({
      company_id: req.user.company_id,
      project_id: project._id,
    }).sort({ created_at: -1 });

    return res.status(200).json({ materials });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve materials');
  }
}

export async function addMaterialConsumption(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  const { material_id, quantity } = req.body ?? {};
  if (!isValidId(material_id)) {
    return res.status(400).json({ message: 'Invalid material_id' });
  }
  if (!isPositiveNumber(quantity)) {
    return res.status(400).json({ message: 'quantity must be a positive number' });
  }

  try {
    const project = await getAssignedProject(req.params.id, req);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const material = await getProjectMaterial(
      material_id,
      project._id,
      req.user.company_id
    );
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

export async function getPurchaseTransactions(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  const { id: projectId, materialId } = req.params;

  if (!isValidId(projectId)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }
  if (!isValidId(materialId)) {
    return res.status(400).json({ message: 'Invalid material id' });
  }

  try {
    const project = await getAssignedProject(projectId, req);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const material = await getProjectMaterial(
      materialId,
      project._id,
      req.user.company_id
    );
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

export async function addStockRequest(req, res) {
  if (!ensureManagerHasCompany(req, res)) return;
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid project id' });
  }

  const { material_id, quantity } = req.body ?? {};
  if (!isValidId(material_id)) {
    return res.status(400).json({ message: 'Invalid material_id' });
  }
  if (!isPositiveNumber(quantity)) {
    return res.status(400).json({ message: 'quantity must be a positive number' });
  }

  try {
    const project = await getAssignedProject(req.params.id, req);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const material = await getProjectMaterial(
      material_id,
      project._id,
      req.user.company_id
    );
    if (!material) {
      return res.status(404).json({ message: 'Material not found in this project' });
    }

    const stockRequest = await StockRequest.create({
      company_id: req.user.company_id,
      project_id: project._id,
      request_from: req.user._id,
      material_id: material._id,
      quantity,
      status: 'sent',
    });

    return res.status(201).json({
      message: 'Stock request sent successfully',
      stock_request: stockRequest,
    });
  } catch (error) {
    return handleError(error, res, 'Could not create stock request');
  }
}
