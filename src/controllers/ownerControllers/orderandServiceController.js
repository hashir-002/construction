import mongoose from 'mongoose';
import Delivery from '../../models/Delivery.js';
import Material from '../../models/Material.js';
import Product from '../../models/Product.js';
import Project from '../../models/Project.js';
import Request from '../../models/Request.js';
import ServiceProvider from '../../models/ServiceProvider.js';
import Vendor from '../../models/Vendor.js';

const REQUEST_RELATIONS = [
  'company_id',
  'project_id',
  'material_id',
  'vendor_id',
  'product_id',
  'provider_id',
];

const DELIVERY_RELATIONS = [
  'company_id',
  'project_id',
  'vendor_id',
  'product_id',
  'request_id',
];

function ensureOwnerHasCompany(req, res) {
  if (!req.user.company_id) {
    res.status(400).json({ message: 'Owner must be associated with a company' });
    return false;
  }
  return true;
}

function isPositiveNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isNonNegativeNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function handleError(error, res, message) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  console.error(`${message}:`, error);
  return res.status(500).json({ message });
}

async function ownedProject(projectId, companyId) {
  if (!mongoose.isValidObjectId(projectId)) return null;
  return Project.findOne({ _id: projectId, company_id: companyId });
}

export async function getProducts(req, res) {
  try {
    const products = await Product.find()
      .populate('vendor_id')
      .sort({ created_at: -1 });
    return res.status(200).json({ products });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve products');
  }
}

export async function getProductDetails(req, res) {
  const productId = req.params.id;
  if (!mongoose.isValidObjectId(productId)) {
    return res.status(400).json({ message: 'Invalid product id' });
  }

  try {
    const product = await Product.findById(productId).populate({
      path: 'vendor_id',
      populate: { path: 'owner_id', select: 'full_name phone email' },
    });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    return res.status(200).json({ product });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve product details');
  }
}

export async function orderProduct(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  const productId = req.params.id;
  const {
    project_id,
    material_id,
    quantity,
    delivery_address,
    final_price,
  } = req.body ?? {};

  if (!mongoose.isValidObjectId(productId)) {
    return res.status(400).json({ message: 'Invalid product id' });
  }
  if (!mongoose.isValidObjectId(project_id)) {
    return res.status(400).json({ message: 'Invalid project_id' });
  }
  if (!mongoose.isValidObjectId(material_id)) {
    return res.status(400).json({ message: 'Invalid material_id' });
  }
  if (!isPositiveNumber(quantity)) {
    return res.status(400).json({ message: 'quantity must be a positive number' });
  }
  if (typeof delivery_address !== 'string' || !delivery_address.trim()) {
    return res.status(400).json({ message: 'delivery_address is required' });
  }
  if (final_price != null && !isNonNegativeNumber(final_price)) {
    return res.status(400).json({ message: 'final_price must be a non-negative number' });
  }

  try {
    const [product, project, material] = await Promise.all([
      Product.findById(productId),
      ownedProject(project_id, req.user.company_id),
      Material.findOne({
        _id: material_id,
        project_id,
        company_id: req.user.company_id,
      }),
    ]);

    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!material) {
      return res.status(404).json({ message: 'Material not found in this project' });
    }

    const vendor = await Vendor.findById(product.vendor_id);
    if (!vendor) return res.status(404).json({ message: 'Product vendor not found' });

    const request = await Request.create({
      company_id: req.user.company_id,
      project_id,
      material_id,
      vendor_id: product.vendor_id,
      product_id: product._id,
      request_type: 'product_order',
      quantity,
      requested_date: new Date(),
      pickup_address: vendor.address,
      delivery_address: delivery_address.trim(),
      final_price: final_price ?? product.price * quantity,
      status: 'sent',
      created_by: req.user._id.toString(),
    });

    return res.status(201).json({ message: 'Product order sent successfully', request });
  } catch (error) {
    return handleError(error, res, 'Could not order product');
  }
}

export async function getMyOrders(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  try {
    const requests = await Request.find({
      company_id: req.user.company_id,
      request_type: 'product_order',
    })
      .populate(REQUEST_RELATIONS)
      .sort({ created_at: -1 });
    return res.status(200).json({ requests });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve orders');
  }
}

export async function bidPrice(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  const { final_price } = req.body ?? {};
  if (!isNonNegativeNumber(final_price)) {
    return res.status(400).json({ message: 'final_price must be a non-negative number' });
  }

  try {
    const request = await Request.findOneAndUpdate(
      { _id: req.params.id, company_id: req.user.company_id },
      { $set: { final_price } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!request) return res.status(404).json({ message: 'Request not found' });
    return res.status(200).json({ message: 'Bid price updated', request });
  } catch (error) {
    return handleError(error, res, 'Could not update bid price');
  }
}

export async function getDeliveries(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  const projectId = req.body?.project_id ?? req.params.id;
  if (!mongoose.isValidObjectId(projectId)) {
    return res.status(400).json({ message: 'Invalid project_id' });
  }

  try {
    if (!await ownedProject(projectId, req.user.company_id)) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const deliveries = await Delivery.find({
      company_id: req.user.company_id,
      project_id: projectId,
    })
      .populate(DELIVERY_RELATIONS)
      .sort({ created_at: -1 });
    return res.status(200).json({ deliveries });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve deliveries');
  }
}

async function cancelSentRequest(req, res, request_type, label) {
  if (!ensureOwnerHasCompany(req, res)) return;
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid request id' });
  }

  const filter = { _id: req.params.id, company_id: req.user.company_id, request_type };
  try {
    const cancelled = await Request.findOneAndDelete({ ...filter, status: 'sent' });
    if (cancelled) return res.status(200).json({ message: `${label} cancelled successfully` });
    if (!await Request.exists(filter)) return res.status(404).json({ message: `${label} not found` });
    return res.status(409).json({ message: 'Only sent requests can be cancelled.' });
  } catch (error) {
    return handleError(error, res, `Could not cancel ${label.toLowerCase()}`);
  }
}

export async function cancelOrder(req, res) {
  return cancelSentRequest(req, res, 'product_order', 'Order');
}

export async function cancelBooking(req, res) {
  return cancelSentRequest(req, res, { $in: ['shop_visit', 'service_booking'] }, 'Booking');
}

export async function sendVisitRequest(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  const { vendor_id } = req.body ?? {};
  if (!mongoose.isValidObjectId(vendor_id)) {
    return res.status(400).json({ message: 'Invalid vendor_id' });
  }

  try {
    const vendor = await Vendor.findById(vendor_id);
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    const request = await Request.create({
      company_id: req.user.company_id,
      vendor_id,
      request_type: 'shop_visit',
      requested_date: new Date(),
      pickup_address: vendor.address,
      status: 'sent',
      created_by: req.user._id.toString(),
    });
    return res.status(201).json({ message: 'Shop visit request sent successfully', request });
  } catch (error) {
    return handleError(error, res, 'Could not send shop visit request');
  }
}

export async function getAllRequests(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  try {
    const requests = await Request.find({
      company_id: req.user.company_id,
      request_type: { $ne: 'product_order' },
    })
      .populate(REQUEST_RELATIONS)
      .sort({ created_at: -1 });
    return res.status(200).json({ requests });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve requests');
  }
}

export async function getProjectServices(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  try {
    const project = await ownedProject(req.params.id, req.user.company_id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const city = project.city?.trim();
    if (!city) return res.status(200).json({ providers: [] });
    const providers = await ServiceProvider.find({ city, is_active: true })
      .collation({ locale: 'en', strength: 2 })
      .select('business_name address city pincode service_area')
      .sort({ business_name: 1, _id: 1 });
    return res.status(200).json({ providers });
  } catch (error) {
    return handleError(error, res, 'Could not retrieve service providers');
  }
}

export async function bookService(req, res) {
  if (!ensureOwnerHasCompany(req, res)) return;

  const { provider_id, project_id } = req.body ?? {};
  if (!mongoose.isValidObjectId(provider_id)) {
    return res.status(400).json({ message: 'Invalid provider_id' });
  }
  if (project_id != null && !mongoose.isValidObjectId(project_id)) {
    return res.status(400).json({ message: 'Invalid project_id' });
  }

  try {
    const [provider, project] = await Promise.all([
      ServiceProvider.findById(provider_id),
      project_id ? ownedProject(project_id, req.user.company_id) : Promise.resolve(null),
    ]);
    if (!provider) return res.status(404).json({ message: 'Service provider not found' });
    if (project_id && !project) return res.status(404).json({ message: 'Project not found' });

    const request = await Request.create({
      company_id: req.user.company_id,
      project_id: project_id ?? null,
      provider_id,
      request_type: 'service_booking',
      requested_date: new Date(),
      status: 'sent',
      created_by: req.user._id.toString(),
    });
    return res.status(201).json({ message: 'Service booking sent successfully', request });
  } catch (error) {
    return handleError(error, res, 'Could not book service');
  }
}
