import Request from '../../models/Request.js';
import ServiceProvider from '../../models/ServiceProvider.js';

async function findServiceProvider(userId) {
  return ServiceProvider.findOne({ owner_id: userId });
}

export async function getRequests(req, res) {
  try {
    const serviceProvider = await findServiceProvider(req.user._id);
    if (!serviceProvider) {
      return res.status(404).json({ message: 'Service provider not found' });
    }

    const requests = await Request.find({
      provider_id: serviceProvider._id,
      request_type: 'service_booking',
    })
      .populate('company_id')
      .populate('project_id')
      .populate('material_id')
      .populate('vendor_id')
      .populate('product_id')
      .populate('provider_id')
      .sort({ created_at: -1 });

    return res.status(200).json({ requests });
  } catch (error) {
    console.error('Service request retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve service requests' });
  }
}

export async function bidPrice(req, res) {
  const { quoted_price } = req.body ?? {};
  if (typeof quoted_price !== 'number' || !Number.isFinite(quoted_price) || quoted_price < 0) {
    return res.status(400).json({ message: 'quoted_price must be a non-negative number' });
  }

  try {
    const serviceProvider = await findServiceProvider(req.user._id);
    if (!serviceProvider) {
      return res.status(404).json({ message: 'Service provider not found' });
    }

    const request = await Request.findOneAndUpdate(
      {
        _id: req.params.id,
        provider_id: serviceProvider._id,
        request_type: 'service_booking',
      },
      { $set: { quoted_price } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!request) {
      return res.status(404).json({ message: 'Service request not found' });
    }

    return res.status(200).json({ message: 'Quoted price updated', request });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid request id' });
    }
    console.error('Service bid price update failed:', error);
    return res.status(500).json({ message: 'Could not update quoted price' });
  }
}

export async function acceptServiceRequest(req, res) {
  try {
    const serviceProvider = await findServiceProvider(req.user._id);
    if (!serviceProvider) {
      return res.status(404).json({ message: 'Service provider not found' });
    }

    const request = await Request.findOneAndUpdate(
      {
        _id: req.params.id,
        provider_id: serviceProvider._id,
        request_type: 'service_booking',
      },
      { $set: { status: 'accepted', final_agreed: true } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!request) {
      return res.status(404).json({ message: 'Service request not found' });
    }

    return res.status(200).json({ message: 'Service request accepted', request });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid request id' });
    }
    console.error('Service request acceptance failed:', error);
    return res.status(500).json({ message: 'Could not accept service request' });
  }
}
