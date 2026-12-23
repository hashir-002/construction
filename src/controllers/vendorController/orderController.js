import mongoose from 'mongoose';
import Company from '../../models/Company.js';
import Delivery from '../../models/Delivery.js';
import FinancialTransaction from '../../models/FinancialTransaction.js';
import Material from '../../models/Material.js';
import Party from '../../models/Party.js';
import Product from '../../models/Product.js';
import Receipt from '../../models/Receipt.js';
import Request from '../../models/Request.js';
import StockTransaction from '../../models/StockTransaction.js';
import User from '../../models/User.js';
import Vendor from '../../models/Vendor.js';

export async function getOrderRequests(req, res) {
  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    const requests = await Request.find({ vendor_id: vendor._id })
      .populate('product_id')
      .populate('company_id')
      .sort({ created_at: -1 });

    return res.status(200).json({ requests });
  } catch (error) {
    console.error('Order request retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve order requests' });
  }
}

export async function acceptVisitRequest(req, res) {
  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    const request = await Request.findOneAndUpdate(
      { _id: req.params.id, vendor_id: vendor._id, request_type: 'shop_visit' },
      { $set: { status: 'accepted' } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!request) return res.status(404).json({ message: 'Shop visit request not found' });

    return res.status(200).json({ message: 'Visit request accepted', request });
  } catch (error) {
    if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid request id' });
    console.error('Visit request acceptance failed:', error);
    return res.status(500).json({ message: 'Could not accept visit request' });
  }
}

export async function acceptOrderRequest(req, res) {
  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    const request = await Request.findOneAndUpdate(
      { _id: req.params.id, vendor_id: vendor._id, request_type: 'product_order' },
      { $set: { status: 'accepted', final_agreed: true } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!request) return res.status(404).json({ message: 'Product order request not found' });

    return res.status(200).json({ message: 'Order request accepted', request });
  } catch (error) {
    if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid request id' });
    console.error('Order request acceptance failed:', error);
    return res.status(500).json({ message: 'Could not accept order request' });
  }
}

export async function bidPrice(req, res) {
  const { final_price } = req.body ?? {};
  if (typeof final_price !== 'number' || !Number.isFinite(final_price) || final_price < 0) {
    return res.status(400).json({ message: 'final_price must be a non-negative number' });
  }

  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    const request = await Request.findOneAndUpdate(
      { _id: req.params.id, vendor_id: vendor._id },
      { $set: { final_price } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!request) return res.status(404).json({ message: 'Request not found' });

    return res.status(200).json({ message: 'Bid price updated', request });
  } catch (error) {
    if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid request id' });
    console.error('Bid price update failed:', error);
    return res.status(500).json({ message: 'Could not update bid price' });
  }
}

export async function startDelivery(req, res) {
  const {
    company_id, project_id, product_id, request_id, quantity, delivered_date,
  } = req.body ?? {};

  if (!mongoose.isValidObjectId(company_id) || !mongoose.isValidObjectId(project_id)
      || !mongoose.isValidObjectId(request_id)
      || typeof quantity !== 'number' || quantity <= 0) {
    return res.status(400).json({
      message: 'Valid company_id, project_id, request_id, and positive quantity are required',
    });
  }
  if (product_id != null && !mongoose.isValidObjectId(product_id)) {
    return res.status(400).json({ message: 'Invalid product_id' });
  }

  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    const request = await Request.findOne({ _id: request_id, vendor_id: vendor._id });
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.company_id.toString() !== company_id
        || (request.project_id && request.project_id.toString() !== project_id)
        || (request.product_id && product_id
          && request.product_id.toString() !== product_id)) {
      return res.status(400).json({ message: 'Delivery values do not match the request' });
    }

    const deliveryProductId = product_id ?? request.product_id ?? null;
    if (deliveryProductId) {
      const product = await Product.exists({ _id: deliveryProductId, vendor_id: vendor._id });
      if (!product) return res.status(404).json({ message: 'Product not found' });
    }

    const delivery = await Delivery.create({
      company_id,
      project_id,
      vendor_id: vendor._id,
      product_id: deliveryProductId,
      request_id,
      quantity,
      status: 'started',
      delivered_date,
    });

    return res.status(201).json({ message: 'Delivery started', delivery });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Delivery creation failed:', error);
    return res.status(500).json({ message: 'Could not start delivery' });
  }
}

export async function getDeliveries(req, res) {
  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    const deliveries = await Delivery.find({ vendor_id: vendor._id })
      .populate('product_id')
      .populate('request_id')
      .populate('company_id')
      .sort({ created_at: -1 });

    return res.status(200).json({ deliveries });
  } catch (error) {
    console.error('Delivery retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve deliveries' });
  }
}

export async function startRequestedDelivery(req, res) {
  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    const delivery = await Delivery.findOneAndUpdate(
      { _id: req.params.id, vendor_id: vendor._id, status: 'pending' },
      { $set: { status: 'started' } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!delivery) {
      return res.status(404).json({ message: 'Pending delivery not found' });
    }

    return res.status(200).json({ message: 'Delivery started', delivery });
  } catch (error) {
    if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid delivery id' });
    console.error('Delivery start failed:', error);
    return res.status(500).json({ message: 'Could not start requested delivery' });
  }
}

export async function createReceipt(req, res) {
  const {
    request_id,
    receipt_number,
    payer_id,
    receiver_id,
    amount_received,
    product_id,
    product_quantity,
    due_amount = 0,
  } = req.body ?? {};

  if (Object.hasOwn(req.body ?? {}, 'amount_recieved')) {
    return res.status(400).json({
      message: 'amount_recieved is misspelled; use amount_received',
    });
  }

  if (!mongoose.isValidObjectId(request_id) || !mongoose.isValidObjectId(payer_id)
      || !mongoose.isValidObjectId(receiver_id) || !mongoose.isValidObjectId(product_id)
      || typeof receipt_number !== 'string' || !receipt_number.trim()) {
    return res.status(400).json({ message: 'Valid receipt and relation fields are required' });
  }
  if (typeof amount_received !== 'number' || amount_received < 0
      || typeof due_amount !== 'number' || due_amount < 0
      || typeof product_quantity !== 'number' || product_quantity <= 0) {
    return res.status(400).json({
      message: 'amount_received and due_amount must be non-negative, and product_quantity must be positive',
    });
  }

  try {
    let receipt;
    let party;
    let stockTransaction;
    let expenseTransaction;
    let dueTransaction = null;

    await mongoose.connection.transaction(async (session) => {
      const vendor = await Vendor.findOne({ owner_id: req.user._id }).session(session);
      if (!vendor) throw Object.assign(new Error('Shop not found'), { statusCode: 404 });

      const request = await Request.findOne({
        _id: request_id,
        vendor_id: vendor._id,
      }).session(session);
      if (!request) throw Object.assign(new Error('Request not found'), { statusCode: 404 });
      if (!request.company_id || !request.project_id || !request.material_id
          || !request.product_id) {
        throw Object.assign(
          new Error('Request must reference a company, project, material, and product'),
          { statusCode: 400 }
        );
      }

      const companyId = request.company_id;
      const projectId = request.project_id;

      if (companyId.toString() !== payer_id) {
        throw Object.assign(
          new Error('payer_id must match the company on the request'),
          { statusCode: 400 }
        );
      }
      // Operations in a MongoDB transaction must run sequentially on the session.
      const payer = await Company.exists({ _id: payer_id }).session(session);
      if (!payer) throw Object.assign(new Error('Payer company not found'), { statusCode: 404 });

      const receiver = await User.exists({ _id: receiver_id }).session(session);
      if (!receiver) throw Object.assign(new Error('Receiver not found'), { statusCode: 404 });

      const material = await Material.exists({
        _id: request.material_id,
        company_id: companyId,
        project_id: projectId,
      }).session(session);
      if (!material) throw Object.assign(new Error('Request material not found'), { statusCode: 404 });

      const product = await Product.findOne({ _id: product_id, vendor_id: vendor._id })
        .session(session);
      if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
      if (request.product_id.toString() !== product_id) {
        throw Object.assign(new Error('product_id does not match the request'), { statusCode: 400 });
      }

      party = await Party.findOneAndUpdate(
        { company_id: companyId, project_id: projectId, vendor_id: vendor._id },
        { $setOnInsert: {
          company_id: companyId,
          project_id: projectId,
          name: vendor.shop_name,
          party_type: 'vendor',
          phone: req.user.phone,
          address: vendor.address,
          vendor_id: vendor._id,
        } },
        { upsert: true, returnDocument: 'after', runValidators: true, session }
      );

      const transactionDate = new Date();

      [receipt] = await Receipt.create([{
        request_id,
        receipt_number: receipt_number.trim(),
        payer_id,
        receiver_id,
        amount_received,
        product_id,
        product_quantity,
        due_amount,
      }], { session });

      [stockTransaction] = await StockTransaction.create([{
        project_id: projectId,
        material_id: request.material_id,
        supplier_name: vendor.shop_name,
        transaction_type: 'purchase',
        quantity: product_quantity,
        unit_price: product.price,
        discount: null,
        total_amount: amount_received + due_amount,
        transaction_date: transactionDate,
        recorded_by: req.user._id,
      }], { session });

      [expenseTransaction] = await FinancialTransaction.create([{
        company_id: companyId,
        project_id: projectId,
        party_id: party._id,
        transaction_type: 'expense',
        category: 'material_purchase',
        amount: amount_received,
        stock_transaction_id: stockTransaction._id,
        transaction_date: transactionDate,
        recorded_by: req.user._id,
      }], { session });

      if (due_amount > 0) {
        [dueTransaction] = await FinancialTransaction.create([{
          company_id: companyId,
          project_id: projectId,
          party_id: party._id,
          transaction_type: 'due',
          category: 'material_purchase',
          amount: due_amount,
          stock_transaction_id: stockTransaction._id,
          transaction_date: transactionDate,
          recorded_by: req.user._id,
        }], { session });
      }
    });

    return res.status(201).json({
      message: 'Receipt and related transactions created successfully',
      receipt,
      party,
      stock_transaction: stockTransaction,
      expense_transaction: expenseTransaction,
      due_transaction: dueTransaction,
    });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
    if (error.code === 11000 && error.keyPattern?.receipt_number) {
      return res.status(409).json({ message: 'Receipt number already exists' });
    }
    if (error.code === 11000 && error.keyPattern?.vendor_id) {
      return res.status(409).json({ message: 'Vendor party already exists for this project' });
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Receipt creation failed:', error);
    return res.status(500).json({ message: 'Could not create receipt and transactions' });
  }
}
