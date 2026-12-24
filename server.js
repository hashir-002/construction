import 'dotenv/config';
import { createServer } from 'node:http';
import express from 'express';
import cors from 'cors';
import { connectDatabase } from './src/config/db.js';
import { broadcastChanges } from './src/middleware/broadcastChanges.js';
import { createSocketServer } from './src/realtime/socket.js';
import authRoutes from './src/routes/authRoutes.js';
import companyRoutes from './src/routes/ownerRoutes/companyRoutes.js';
import projectRoutes from './src/routes/ownerRoutes/projectRoutes.js';
import workerRoutes from './src/routes/ownerRoutes/workerRoutes.js';
import materialRoutes from './src/routes/ownerRoutes/materialRoutes.js';
import financeRoutes from './src/routes/ownerRoutes/financeRoutes.js';
import progressRoutes from './src/routes/ownerRoutes/progressRoutes.js';
import ownerOrderAndServiceRoutes from './src/routes/ownerRoutes/orderandServiceRoutes.js';
import managerCompanyRoutes from './src/routes/managerRoutes/companyRoutes.js';
import managerProjectRoutes from './src/routes/managerRoutes/projectRoutes.js';
import managerMaterialRoutes from './src/routes/managerRoutes/materialRoutes.js';
import managerWorkerRoutes from './src/routes/managerRoutes/workerRoutes.js';
import managerProgressRoutes from './src/routes/managerRoutes/progressRoutes.js';
import accountantCompanyRoutes from './src/routes/accountantRoutes/companyRoutes.js';
import accountantFinanceRoutes from './src/routes/accountantRoutes/financeRoutes.js';
import accountantProjectRoutes from './src/routes/accountantRoutes/projectRoutes.js';
import vendorShopRoutes from './src/routes/vendorRoutes/shopRoutes.js';
import vendorProductRoutes from './src/routes/vendorRoutes/productRoutes.js';
import vendorOrderRoutes from './src/routes/vendorRoutes/orderRoutes.js';
import serviceShopRoutes from './src/routes/serviceRoutes/shopRoutes.js';
import serviceRequestRoutes from './src/routes/serviceRoutes/requestRoutes.js';
import adminUsersRoutes from './src/routes/adminRoutes/usersRoutes.js';
import adminSubscriptionRoutes from './src/routes/adminRoutes/subscriptionRoutes.js';

const tokenSecret = process.env.TOKEN_SECRET
  || process.env.ACCESS_TOKEN_SECRET
  || process.env.JWT_SECRET;
if (!tokenSecret || tokenSecret.length < 32) {
  throw new Error('TOKEN_SECRET (or ACCESS_TOKEN_SECRET/JWT_SECRET) must contain at least 32 characters');
}

const app = express();
const httpServer = createServer(app);
const io = createSocketServer(httpServer);
app.use(cors());
app.use(express.json());
app.use(broadcastChanges(io));
app.use('/api/v1', authRoutes);
app.use('/api/v1', companyRoutes);
app.use('/api/v1', projectRoutes);
app.use('/api/v1', workerRoutes);
app.use('/api/v1', materialRoutes);
app.use('/api/v1', financeRoutes);
app.use('/api/v1', progressRoutes);
app.use('/api/v1', ownerOrderAndServiceRoutes);
app.use('/api/v1', managerCompanyRoutes);
app.use('/api/v1', managerProjectRoutes);
app.use('/api/v1', managerMaterialRoutes);
app.use('/api/v1', managerWorkerRoutes);
app.use('/api/v1', managerProgressRoutes);
app.use('/api/v1', accountantCompanyRoutes);
app.use('/api/v1', accountantFinanceRoutes);
app.use('/api/v1', accountantProjectRoutes);
app.use('/api/v1', vendorShopRoutes);
app.use('/api/v1', vendorProductRoutes);
app.use('/api/v1', vendorOrderRoutes);
app.use('/api/v1', serviceShopRoutes);
app.use('/api/v1', serviceRequestRoutes);
app.use('/api/v1', adminUsersRoutes);
app.use('/api/v1', adminSubscriptionRoutes);

httpServer.listen(process.env.PORT || 5000, () => console.log(`Server listening on ${process.env.PORT || 5000}`));

async function connectWithRetry() {
  try {
    await connectDatabase();
  } catch (error) {
    console.error('Database connection failed:', error.message);
    setTimeout(connectWithRetry, 30000);
  }
}

connectWithRetry();
