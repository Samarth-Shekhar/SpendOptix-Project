import { Router } from 'express';
import {
  deleteShortlist,
  getAnalyticsMetros,
  getAnalyticsOverview,
  getAnalyticsReach,
  getDataQuality,
  getFilters,
  getInventory,
  getInventoryById,
  getShortlists,
  postBudgetEstimate,
  postShortlist,
} from '../controllers/apiController.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'spendoptix-inventory-explorer' });
});

apiRouter.get('/inventory', getInventory);
apiRouter.get('/inventory/:id', getInventoryById);
apiRouter.get('/filters', getFilters);
apiRouter.get('/analytics/overview', getAnalyticsOverview);
apiRouter.get('/analytics/reach', getAnalyticsReach);
apiRouter.get('/analytics/metros', getAnalyticsMetros);
apiRouter.get('/data-quality', getDataQuality);
apiRouter.get('/shortlists', getShortlists);
apiRouter.post('/shortlists', postShortlist);
apiRouter.delete('/shortlists/:id', deleteShortlist);
apiRouter.post('/budget/estimate', postBudgetEstimate);

