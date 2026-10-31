import { Response } from 'express';
import { Lead } from '../models/Lead';
import { Activity } from '../models/Activity';
import { AuthenticatedRequest } from '../middleware/auth';

/**
 * Get dashboard analytics & summary metrics.
 * Strictly scoped to the authenticated tenant.
 */
export const getDashboardSummary = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const tenantId = req.tenantId;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  // Status aggregation
  const statusCounts = await Lead.aggregate([
    { $match: { tenantId } },
    { $group: { _id: '$status', count: { $sum: 1 }, totalValue: { $sum: '$dealValue' } } },
  ]);

  // Source aggregation
  const sourceCounts = await Lead.aggregate([
    { $match: { tenantId } },
    { $group: { _id: '$source', count: { $sum: 1 } } },
  ]);

  // Format status map
  const statusMap: Record<string, { count: number; value: number }> = {
    New: { count: 0, value: 0 },
    Contacted: { count: 0, value: 0 },
    Qualified: { count: 0, value: 0 },
    Won: { count: 0, value: 0 },
    Lost: { count: 0, value: 0 },
  };

  let totalLeads = 0;
  let totalPipelineValue = 0;
  let wonRevenue = 0;

  statusCounts.forEach((item) => {
    if (statusMap[item._id]) {
      statusMap[item._id] = { count: item.count, value: item.totalValue || 0 };
    }
    totalLeads += item.count;
    totalPipelineValue += item.totalValue || 0;
    if (item._id === 'Won') {
      wonRevenue += item.totalValue || 0;
    }
  });

  // Follow-ups requiring attention
  const [overdueCount, todayCount, totalActiveLeads] = await Promise.all([
    Lead.countDocuments({
      tenantId,
      status: { $nin: ['Won', 'Lost'] },
      nextFollowUp: { $lt: startOfToday },
    }),
    Lead.countDocuments({
      tenantId,
      status: { $nin: ['Won', 'Lost'] },
      nextFollowUp: { $gte: startOfToday, $lte: endOfToday },
    }),
    Lead.countDocuments({
      tenantId,
      status: { $nin: ['Won', 'Lost'] },
    }),
  ]);

  // Conversion rate (Won / Total)
  const conversionRate = totalLeads > 0 ? ((statusMap.Won.count / totalLeads) * 100).toFixed(1) : '0.0';

  // Recent activities across the workspace
  const recentActivities = await Activity.find({ tenantId })
    .populate('leadId', 'name company status')
    .populate('performedBy', 'name email avatar')
    .sort({ createdAt: -1 })
    .limit(8);

  res.json({
    success: true,
    data: {
      metrics: {
        totalLeads,
        activeLeads: totalActiveLeads,
        wonLeads: statusMap.Won.count,
        conversionRate: `${conversionRate}%`,
        totalPipelineValue,
        wonRevenue,
        followUps: {
          overdue: overdueCount,
          dueToday: todayCount,
          totalPending: overdueCount + todayCount,
        },
      },
      statusDistribution: Object.keys(statusMap).map((status) => ({
        status,
        count: statusMap[status].count,
        value: statusMap[status].value,
      })),
      sourceDistribution: sourceCounts.map((item) => ({
        source: item._id,
        count: item.count,
      })),
      recentActivities,
    },
  });
};
