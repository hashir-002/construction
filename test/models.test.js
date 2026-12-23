import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import Company from '../src/models/Company.js';
import User, { ACCOUNT_TYPES, USER_ROLES } from '../src/models/User.js';
import Project from '../src/models/Project.js';
import Worker from '../src/models/Worker.js';
import LabourAttendance from '../src/models/LabourAttendance.js';
import WageRecord from '../src/models/WageRecord.js';
import Material from '../src/models/Material.js';
import StockTransaction from '../src/models/StockTransaction.js';
import StockRequest from '../src/models/StockRequest.js';
import BoqItem from '../src/models/BoqItem.js';
import ProgressUpdate from '../src/models/ProgressUpdate.js';
import ProgressPhoto from '../src/models/ProgressPhoto.js';
import Party from '../src/models/Party.js';
import FinancialTransaction from '../src/models/FinancialTransaction.js';
import Subscription, { SUBSCRIPTION_TYPES } from '../src/models/Subscription.js';
import Vendor from '../src/models/Vendor.js';
import ServiceProvider from '../src/models/ServiceProvider.js';
import TransportProvider from '../src/models/TransportProvider.js';
import Product from '../src/models/Product.js';
import Request from '../src/models/Request.js';
import Delivery from '../src/models/Delivery.js';
import Receipt from '../src/models/Receipt.js';

const models = [
  Company, User, Project, Worker, LabourAttendance, WageRecord, Material,
  StockTransaction, StockRequest, BoqItem, ProgressUpdate, ProgressPhoto, Party,
  FinancialTransaction, Subscription, Vendor, ServiceProvider,
  TransportProvider, Product, Request, Delivery, Receipt,
];

test('all context collections expose created_at timestamps', () => {
  for (const Model of models) {
    assert.ok(Model.schema.path('created_at'), `${Model.modelName} needs created_at`);
  }
  assert.ok(Product.schema.path('updated_at'));
});

test('construction user authentication fields and enums are configured', () => {
  assert.deepEqual(User.schema.path('role').enumValues, USER_ROLES);
  assert.deepEqual(User.schema.path('account_type').enumValues, ACCOUNT_TYPES);
  assert.equal(User.schema.path('company_id').options.ref, 'Company');
  assert.equal(User.schema.path('password').options.select, false);
  assert.equal(User.schema.path('refreshToken'), undefined);
});

test('company codes are normalized to uppercase', () => {
  const company = new Company({ company_code: '  build01  ' });
  assert.equal(company.company_code, 'BUILD01');
});

test('core ERP and marketplace references point to their intended models', () => {
  assert.equal(Project.schema.path('manager_id').options.ref, 'User');
  assert.equal(Worker.schema.path('project_id').options.ref, 'Project');
  assert.equal(LabourAttendance.schema.path('worker_id').options.ref, 'Worker');
  assert.equal(WageRecord.schema.path('project_id').options.ref, 'Project');
  assert.equal(Material.schema.path('project_id').options.ref, 'Project');
  assert.equal(StockTransaction.schema.path('material_id').options.ref, 'Material');
  assert.equal(StockRequest.schema.path('request_from').options.ref, 'User');
  assert.equal(StockRequest.schema.path('req_from').options.ref, 'User');
  assert.equal(BoqItem.schema.path('project_id').options.ref, 'Project');
  assert.equal(ProgressUpdate.schema.path('recorded_by').options.ref, 'User');
  assert.equal(ProgressPhoto.schema.path('progress_id').options.ref, 'ProgressUpdate');
  assert.equal(Party.schema.path('vendor_id').options.ref, 'Vendor');
  assert.equal(FinancialTransaction.schema.path('party_id').options.ref, 'Party');
  assert.equal(Subscription.schema.path('company_id').options.ref, 'Company');
  assert.equal(Subscription.schema.path('vendor_id').options.ref, 'Vendor');
  assert.equal(
    Subscription.schema.path('service_provider_id').options.ref,
    'ServiceProvider'
  );
  assert.deepEqual(
    Subscription.schema.path('subscription_type').enumValues,
    SUBSCRIPTION_TYPES
  );
  assert.equal(Vendor.schema.path('owner_id').options.ref, 'User');
  assert.equal(ServiceProvider.schema.path('owner_id').options.ref, 'User');
  assert.equal(TransportProvider.schema.path('owner_id').options.ref, 'User');
  assert.equal(Product.schema.path('vendor_id').options.ref, 'Vendor');
  assert.equal(Request.schema.path('material_id').options.ref, 'Material');
  assert.equal(Request.schema.path('provider_id').options.ref, 'ServiceProvider');
  assert.equal(Delivery.schema.path('request_id').options.ref, 'Request');
  assert.equal(Receipt.schema.path('payer_id').options.ref, 'Company');
  assert.equal(Receipt.schema.path('receiver_id').options.ref, 'User');
  assert.equal(Receipt.schema.path('product_quantity').options.required, true);
});

test('workers default to the mason worker type', () => {
  assert.equal(Worker.schema.path('worker_type').defaultValue, 'mason');
});

test('project financial totals have safe zero defaults', () => {
  assert.equal(Project.schema.path('project_balance').defaultValue, 0);
  assert.equal(Project.schema.path('project_expenses').defaultValue, 0);
});

test('attendance payment state and stock transaction values match the context', async () => {
  assert.equal(LabourAttendance.schema.path('is_paid').defaultValue, false);
  assert.deepEqual(
    StockTransaction.schema.path('transaction_type').enumValues,
    ['purchase', 'consumed', 'returned']
  );
  assert.equal(StockTransaction.schema.path('discount').defaultValue, null);
  const objectId = new mongoose.Types.ObjectId();
  const baseTransaction = {
    project_id: objectId,
    material_id: objectId,
    quantity: 1,
    transaction_date: new Date(),
    recorded_by: objectId,
  };
  const purchase = new StockTransaction({
    ...baseTransaction,
    transaction_type: 'purchase',
  });
  const consumption = new StockTransaction({
    ...baseTransaction,
    transaction_type: 'consumed',
  });
  await assert.rejects(
    purchase.validate(),
    (error) => Boolean(error.errors.supplier_name)
  );
  await consumption.validate();
});

test('materials are uniquely named within each company project', () => {
  const uniqueIndex = Material.schema.indexes().find(([, options]) => options.unique);
  assert.deepEqual(uniqueIndex, [
    { company_id: 1, project_id: 1, material_name: 1 },
    { unique: true },
  ]);
});

test('financial transactions can retain a deleted worker name in labour_id', () => {
  const transaction = new FinancialTransaction({ labour_id: 'Amit Kumar' });
  assert.equal(transaction.labour_id, 'Amit Kumar');
});
