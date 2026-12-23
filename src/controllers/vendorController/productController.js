import Product from '../../models/Product.js';
import Vendor from '../../models/Vendor.js';

export async function addProduct(req, res) {
  const {
    product_name, category, brand, description, unit,
    price, stock_quantity, image_url, is_available,
  } = req.body ?? {};

  if (typeof product_name !== 'string' || !product_name.trim()
      || typeof unit !== 'string' || !unit.trim()
      || typeof price !== 'number' || price < 0) {
    return res.status(400).json({
      message: 'product_name, unit, and a non-negative price are required',
    });
  }
  if (stock_quantity != null
      && (typeof stock_quantity !== 'number' || stock_quantity < 0)) {
    return res.status(400).json({ message: 'stock_quantity must be a non-negative number' });
  }
  if (is_available != null && typeof is_available !== 'boolean') {
    return res.status(400).json({ message: 'is_available must be a boolean' });
  }

  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) {
      return res.status(404).json({ message: 'Create a shop before adding products' });
    }

    const product = await Product.create({
      vendor_id: vendor._id,
      product_name: product_name.trim(),
      category,
      brand,
      description,
      unit: unit.trim(),
      price,
      stock_quantity,
      image_url,
      is_available,
    });

    return res.status(201).json({ message: 'Product added successfully', product });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Product creation failed:', error);
    return res.status(500).json({ message: 'Could not add product' });
  }
}

export async function getProducts(req, res) {
  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    const products = await Product.find({ vendor_id: vendor._id });
    return res.status(200).json({ products });
  } catch (error) {
    console.error('Products retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve products' });
  }
}

export async function getProductDetails(req, res) {
  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    const product = await Product.findOne({
      _id: req.params.id,
      vendor_id: vendor._id,
    });
    if (!product) return res.status(404).json({ message: 'Product not found' });

    return res.status(200).json({ product });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid product id' });
    }
    console.error('Product retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve product' });
  }
}

export async function updateProduct(req, res) {
  const updates = {};
  const fields = [
    'product_name', 'category', 'brand', 'description', 'unit',
    'price', 'stock_quantity', 'image_url', 'is_available',
  ];

  for (const field of fields) {
    if (Object.hasOwn(req.body ?? {}, field)) updates[field] = req.body[field];
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'Provide at least one product field to update' });
  }

  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, vendor_id: vendor._id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
    if (!product) return res.status(404).json({ message: 'Product not found' });

    return res.status(200).json({ message: 'Product updated successfully', product });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Product update failed:', error);
    return res.status(500).json({ message: 'Could not update product' });
  }
}

export async function deleteProduct(req, res) {
  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      vendor_id: vendor._id,
    });
    if (!product) return res.status(404).json({ message: 'Product not found' });

    return res.status(200).json({ message: 'Product deleted successfully' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid product id' });
    }
    console.error('Product deletion failed:', error);
    return res.status(500).json({ message: 'Could not delete product' });
  }
}
