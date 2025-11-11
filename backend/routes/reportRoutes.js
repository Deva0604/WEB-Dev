const express = require('express');
const { getMonthlyReport, getCategoryReport } = require('../controllers/reportController');

const router = express.Router();

router.get('/monthly', getMonthlyReport);
router.get('/category', getCategoryReport);

module.exports = router;
