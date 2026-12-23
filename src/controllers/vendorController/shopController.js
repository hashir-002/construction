import Vendor from '../../models/Vendor.js';

export async function createShop(req, res) {
  const {
    shop_name, material_type, address, city,
    pincode, location_link, description,
  } = req.body ?? {};

  if (typeof shop_name !== 'string' || !shop_name.trim()) {
    return res.status(400).json({ message: 'shop_name is required' });
  }

  try {
    const vendor = await Vendor.create({
      owner_id: req.user._id,
      shop_name: shop_name.trim(),
      material_type,
      address,
      city,
      pincode,
      location_link,
      description,
    });

    return res.status(201).json({ message: 'Shop created successfully', vendor });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A shop already exists for this vendor' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Shop creation failed:', error);
    return res.status(500).json({ message: 'Could not create shop' });
  }
}

export async function getShopDetails(req, res) {
  try {
    const vendor = await Vendor.findOne({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    return res.status(200).json({ vendor });
  } catch (error) {
    console.error('Shop retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve shop' });
  }
}

export async function updateShop(req, res) {
  const updates = {};
  const fields = [
    'shop_name', 'material_type', 'address', 'city',
    'pincode', 'location_link', 'description',
  ];

  for (const field of fields) {
    if (Object.hasOwn(req.body ?? {}, field)) updates[field] = req.body[field];
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'Provide at least one shop field to update' });
  }

  try {
    const vendor = await Vendor.findOneAndUpdate(
      { owner_id: req.user._id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    return res.status(200).json({ message: 'Shop updated successfully', vendor });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Shop update failed:', error);
    return res.status(500).json({ message: 'Could not update shop' });
  }
}

export async function deleteShop(req, res) {
  try {
    const vendor = await Vendor.findOneAndDelete({ owner_id: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Shop not found' });

    return res.status(200).json({ message: 'Shop deleted successfully' });
  } catch (error) {
    console.error('Shop deletion failed:', error);
    return res.status(500).json({ message: 'Could not delete shop' });
  }
}
