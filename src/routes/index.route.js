import { Router } from 'express';
import checkHealthRoute from './checkHealth.route.js';
import profileRoute from './profile.routes.js';
import authRoute from './auth.route.js';
import testAuth from './testAuth.route.js';
import creditAccoutRoute from './credit_account.route.js';
import assetRoute from './asset.route.js';
import incomeRoute from './income.route.js';
import incomeTypeRoute from './income_type.route.js'
import savingRoute from './saving.route.js';
import expenseRoute from './expense.route.js'
import expenseCategoryRoute from './expense_category.route.js'
import debtRoute from './debt.route.js';
import debtPaymentRoute from './debt_payment.route.js';

import healthScoreRoute from './health_score.route.js'
import creditScoreRoute from './credit_score.route.js'
import financialDataRoute from './financial.route.js'
import dashboardRoute from './dashboard.route.js'

import budgetRoute from './budget.route.js'


const router = Router();
router.use(checkHealthRoute);
router.use(profileRoute);
router.use(authRoute); 
router.use(testAuth);
router.use(creditAccoutRoute);
router.use(assetRoute);
router.use(incomeRoute);
router.use(incomeTypeRoute);
router.use(savingRoute);
router.use(expenseRoute);
router.use(expenseCategoryRoute);

router.use(healthScoreRoute);
router.use(debtRoute);
router.use(debtPaymentRoute);
router.use(creditScoreRoute);

router.use(financialDataRoute)
router.use(dashboardRoute)

router.use(budgetRoute)

export default router;
