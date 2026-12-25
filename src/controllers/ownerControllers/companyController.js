import Company from '../../models/Company.js';
import User from '../../models/User.js';

const EDITABLE_COMPANY_FIELDS = [
  'company_name',
  'company_code',
  'phone',
  'email',
  'address',
];

export async function updateCompany(req, res) {
  if (!req.user.company_id) {
    return res.status(404).json({ message: 'No company is associated with this owner' });
  }

  const updates = {};
  for (const field of EDITABLE_COMPANY_FIELDS) {
    if (Object.hasOwn(req.body ?? {}, field)) {
      const value = req.body[field];
      if (typeof value !== 'string' || (field !== 'address' && !value.trim())) {
        return res.status(400).json({ message: `Invalid ${field}` });
      }
      updates[field] = field === 'company_code'
        ? value.trim().toUpperCase()
        : value.trim();
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      message: `Provide at least one editable field: ${EDITABLE_COMPANY_FIELDS.join(', ')}`,
    });
  }

  try {
    const company = await Company.findByIdAndUpdate(
      req.user.company_id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    return res.status(200).json({
      message: 'Company updated successfully',
      company,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Company code already exists' });
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Company update failed:', error);
    return res.status(500).json({ message: 'Could not update company' });
  }
}

export async function getCompany(req, res) {
  if (!req.user.company_id) {
    return res.status(404).json({ message: 'No company is associated with this owner' });
  }

  try {
    const company = await Company.findById(req.user.company_id);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    return res.status(200).json({ company });
  } catch (error) {
    console.error('Company retrieval failed:', error);
    return res.status(500).json({ message: 'Could not retrieve company' });
  }
}

export async function addCompany(req, res) {
  if (req.user.company_id) {
    return res.status(409).json({ message: 'This owner already has a company' });
  }

  const {
    company_name,
    company_code,
    phone,
    email,
    address,
  } = req.body ?? {};

  if (typeof company_name !== 'string' || !company_name.trim()
      || typeof company_code !== 'string' || !company_code.trim()
      || typeof phone !== 'string' || !phone.trim()
      || typeof email !== 'string' || !email.trim()) {
    return res.status(400).json({
      message: 'company_name, company_code, phone, and email are required',
    });
  }

  try {
    const company = await Company.create({
      company_name: company_name.trim(),
      company_code: company_code.trim().toUpperCase(),
      owner_name: req.user.full_name,
      phone: phone.trim(),
      email: email.trim(),
      address: typeof address === 'string' ? address.trim() : address,
    });

    try {
      const updatedOwner = await User.findOneAndUpdate(
        { _id: req.user._id, role: 'owner', company_id: null },
        { $set: { company_id: company._id } },
        { returnDocument: 'after', runValidators: true }
      );
      if (!updatedOwner) {
        throw Object.assign(new Error('Could not link company. Reload your workspace and try again.'), { statusCode: 409 });
      }
      req.user = updatedOwner;
    } catch (error) {
      // Do not leave an unassigned company behind when linking its owner fails.
      await Company.findByIdAndDelete(company._id).catch((cleanupError) => {
        console.error('Company cleanup failed:', cleanupError);
      });
      throw error;
    }

    return res.status(201).json({
      message: 'Company created successfully',
      company,
      company_id: req.user.company_id,
    });
  } catch (error) {
    if (error.statusCode === 409) {
      return res.status(409).json({ message: error.message });
    }
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Company code already exists' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Company creation failed:', error);
    return res.status(500).json({ message: 'Could not create company' });
  }
}
