const express = require('express');
const {
  createTransaction,
  getTransactions,
  deleteTransaction
} = require('../controllers/transactionController');

const router = express.Router();

router.get('/', getTransactions);
router.post('/', createTransaction);
router.delete('/:id', deleteTransaction);

module.exports = router;
