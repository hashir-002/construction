import Company from '../../models/Company.js';
import User from '../../models/User.js';

export async function joinCompany(req, res) {
  const { code } = req.body ?? {};

  if (typeof code !== 'string' || !code.trim()) {
    return res.status(400).json({ message: 'code is required' });
  }

  try {
    const company = await Company.findOne({
      company_code: code.trim().toUpperCase(),
    });
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    const accountant = await User.findOneAndUpdate(
      { _id: req.user._id, role: 'accountant' },
      { $set: { company_id: company._id } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!accountant) {
      return res.status(404).json({ message: 'Accountant not found' });
    }

    req.user = accountant;
    return res.status(200).json({
      message: 'Company joined successfully',
      company,
      company_id: accountant.company_id,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Company join failed:', error);
    return res.status(500).json({ message: 'Could not join company' });
  }
}

export async function getCompany(req, res) {
  if (!req.user.company_id) {
    return res.status(404).json({ message: 'No company is associated with this accountant' });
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
