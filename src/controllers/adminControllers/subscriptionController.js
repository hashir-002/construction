import mongoose from 'mongoose';
import Company from '../../models/Company.js';
import ServiceProvider from '../../models/ServiceProvider.js';
import Subscription from '../../models/Subscription.js';
import Vendor from '../../models/Vendor.js';

function subscriptionErrorResponse(error, res, fallbackMessage) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  console.error(`${fallbackMessage}:`, error);
  return res.status(500).json({ message: fallbackMessage });
}

function parseSubscriptionBody(body = {}) {
  const { plan, amount, start_date, end_date } = body;
  const startDate = new Date(start_date);
  const endDate = new Date(end_date);

  if (typeof plan !== 'string' || !plan.trim()) {
    return { error: 'plan is required' };
  }
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
    return { error: 'amount must be a non-negative number' };
  }
  if (!start_date || Number.isNaN(startDate.getTime())) {
    return { error: 'A valid start_date is required' };
  }
  if (!end_date || Number.isNaN(endDate.getTime())) {
    return { error: 'A valid end_date is required' };
  }
  if (endDate <= startDate) {
    return { error: 'end_date must be after start_date' };
  }

  return {
    values: {
      plan: plan.trim(),
      amount,
      start_date: startDate,
      end_date: endDate,
    },
  };
}

function createSubscriptionHandler({ Model, idField, type, targetName }) {
  return async function createSubscription(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: `Invalid ${idField}` });
    }

    const parsed = parseSubscriptionBody(req.body);
    if (parsed.error) {
      return res.status(400).json({ message: parsed.error });
    }

    try {
      if (!await Model.exists({ _id: req.params.id })) {
        return res.status(404).json({ message: `${targetName} not found` });
      }

      const subscription = await Subscription.create({
        [idField]: req.params.id,
        subscription_type: type,
        is_active: true,
        ...parsed.values,
      });

      return res.status(201).json({
        message: 'Subscription created successfully',
        subscription,
      });
    } catch (error) {
      return subscriptionErrorResponse(error, res, 'Could not create subscription');
    }
  };
}

export const createCompanySubscription = createSubscriptionHandler({
  Model: Company,
  idField: 'company_id',
  type: 'company',
  targetName: 'Company',
});

export const createVendorSubscription = createSubscriptionHandler({
  Model: Vendor,
  idField: 'vendor_id',
  type: 'vendor',
  targetName: 'Vendor',
});

export const createProviderSubscription = createSubscriptionHandler({
  Model: ServiceProvider,
  idField: 'service_provider_id',
  type: 'service',
  targetName: 'Service provider',
});

export async function invalidateSubscription(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid subscription id' });
  }

  try {
    const subscription = await Subscription.findByIdAndUpdate(
      req.params.id,
      { $set: { is_active: false } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!subscription) {
      return res.status(404).json({ message: 'Subscription not found' });
    }
    return res.status(200).json({
      message: 'Subscription invalidated successfully',
      subscription,
    });
  } catch (error) {
    return subscriptionErrorResponse(error, res, 'Could not invalidate subscription');
  }
}
