const Transaction = require('../models/Transaction');
const { monthDateBounds } = require('../utils/dateUtils');

const getMonthlyReport = async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const userId = req.user._id;

    if (!month || !year) {
      return res.status(400).json({ message: 'Month and year query parameters are required.' });
    }

    const { start, end } = monthDateBounds(year, month);
    const buildMatchStage = () => ({
      $match: { user: userId, date: { $gte: start, $lte: end } }
    });

    const [totals, byCategory, dailyTrend] = await Promise.all([
      Transaction.aggregate([
        buildMatchStage(),
        { $group: { _id: '$type', total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        buildMatchStage(),
        {
          $group: {
            _id: { category: '$category', type: '$type' },
            total: { $sum: '$amount' }
          }
        },
        { $sort: { total: -1 } }
      ]),
      Transaction.aggregate([
        buildMatchStage(),
        {
          $group: {
            _id: {
              day: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
              type: '$type'
            },
            total: { $sum: '$amount' }
          }
        },
        { $sort: { '_id.day': 1 } }
      ])
    ]);

    const incomeTotal = totals.find((item) => item._id === 'income')?.total || 0;
    const expenseTotal = totals.find((item) => item._id === 'expense')?.total || 0;

    const categoryBreakdown = byCategory.map((item) => ({
      category: item._id.category,
      type: item._id.type,
      total: item.total
    }));

    const daily = dailyTrend.reduce((acc, item) => {
      const { day, type } = item._id;
      if (!acc[day]) {
        acc[day] = { income: 0, expense: 0 };
      }
      acc[day][type] = item.total;
      return acc;
    }, {});

    const dailySeries = Object.keys(daily)
      .sort()
      .map((day) => ({
        day,
        income: daily[day].income,
        expense: daily[day].expense
      }));

    res.json({
      range: {
        start: start.toISOString(),
        end: end.toISOString()
      },
      totals: {
        income: incomeTotal,
        expense: expenseTotal,
        net: incomeTotal - expenseTotal
      },
      categoryBreakdown,
      dailySeries
    });
  } catch (error) {
    next(error);
  }
};

const getCategoryReport = async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const userId = req.user._id;
    const match = { user: userId };

    if (month && year) {
      const { start, end } = monthDateBounds(year, month);
      match.date = { $gte: start, $lte: end };
    }

    const categorySummary = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: { category: '$category', type: '$type' },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { total: -1 } }
    ]);

    res.json(
      categorySummary.map((item) => ({
        category: item._id.category,
        type: item._id.type,
        total: item.total
      }))
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMonthlyReport,
  getCategoryReport
};
