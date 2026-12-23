import ServiceProvider from '../../models/ServiceProvider.js';

const serviceFields = [
  'business_name',
  'address',
  'city',
  'pincode',
  'service_area',
];

export async function addService(req, res) {
  const { business_name, address, city, pincode, service_area } = req.body ?? {};

  if (typeof business_name !== 'string' || !business_name.trim()) {
    return res.status(400).json({ message: 'business_name is required' });
  }

  try {
    const serviceProvider = await ServiceProvider.create({
      owner_id: req.user._id,
      business_name: business_name.trim(),
      address,
      city,
      pincode,
      service_area,
    });

    return res.status(201).json({
      message: 'Service added successfully',
      serviceProvider,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A service already exists for this account' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Service creation failed:', error);
    return res.status(500).json({ message: 'Could not add service' });
  }
}

export async function getService(req, res) {
  try {
    const serviceProvider = await ServiceProvider.findOne({ owner_id: req.user._id });
    if (!serviceProvider) {
      return res.status(404).json({ message: 'Service not found' });
    }

    return res.status(200).json({ serviceProvider });
  } catch (error) {
    console.error('Service retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve service' });
  }
}

export async function updateService(req, res) {
  const updates = {};
  for (const field of serviceFields) {
    if (Object.hasOwn(req.body ?? {}, field)) updates[field] = req.body[field];
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'Provide at least one service field to update' });
  }

  try {
    const serviceProvider = await ServiceProvider.findOneAndUpdate(
      { owner_id: req.user._id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
    if (!serviceProvider) {
      return res.status(404).json({ message: 'Service not found' });
    }

    return res.status(200).json({
      message: 'Service updated successfully',
      serviceProvider,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Service update failed:', error);
    return res.status(500).json({ message: 'Could not update service' });
  }
}

export async function deleteService(req, res) {
  try {
    const serviceProvider = await ServiceProvider.findOneAndDelete({
      owner_id: req.user._id,
    });
    if (!serviceProvider) {
      return res.status(404).json({ message: 'Service not found' });
    }

    return res.status(200).json({ message: 'Service deleted successfully' });
  } catch (error) {
    console.error('Service deletion failed:', error);
    return res.status(500).json({ message: 'Could not delete service' });
  }
}
