(() => {
  const API_BASE_URL = 'http://localhost:5000/api';
  const STORAGE_KEYS = {
    token: 'pf_token',
    user: 'pf_user'
  };

  let authToken = window.localStorage.getItem(STORAGE_KEYS.token) || null;
  let currentUser = null;
  try {
    currentUser = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.user));
  } catch (error) {
    currentUser = null;
  }

  let incomeExpenseChart = null;
  let categoryChart = null;
  let listenersBound = false;

  const appShell = document.getElementById('app');
  const authView = document.getElementById('authView');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const loginFeedback = document.getElementById('loginFeedback');
  const registerFeedback = document.getElementById('registerFeedback');
  const loginTab = document.getElementById('loginTab');
  const registerTab = document.getElementById('registerTab');
  const logoutBtn = document.getElementById('logoutBtn');
  const monthPicker = document.getElementById('monthPicker');
  const transactionForm = document.getElementById('transactionForm');
  const transactionDateInput = document.getElementById('date');
  const formFeedback = document.getElementById('formFeedback');
  const transactionsBody = document.getElementById('transactionsBody');
  const incomeTotal = document.getElementById('incomeTotal');
  const expenseTotal = document.getElementById('expenseTotal');
  const netTotal = document.getElementById('netTotal');
  const passwordToggles = document.querySelectorAll('.toggle-password');

  const hasToken = () => Boolean(authToken);

  const setFeedback = (node, message = '', isError = false) => {
    if (!node) {
      return;
    }
    node.textContent = message;
    node.style.color = isError ? '#d64545' : '#1d2580';
  };

  const clearAuthFeedback = () => {
    setFeedback(loginFeedback);
    setFeedback(registerFeedback);
  };

  const clearFormFeedback = () => {
    setFeedback(formFeedback);
  };

  const resetPasswordFields = () => {
    passwordToggles.forEach((btn) => {
      const targetId = btn.dataset.target;
      const field = targetId ? document.getElementById(targetId) : null;
      if (!field) {
        return;
      }
      field.type = 'password';
      btn.classList.remove('active');
      btn.setAttribute('aria-label', 'Show password');
    });
  };

  const togglePasswordVisibility = (event) => {
    const button = event.currentTarget;
    const targetId = button.dataset.target;
    const field = targetId ? document.getElementById(targetId) : null;
    if (!field) {
      return;
    }
    const showPassword = field.type === 'password';
    field.type = showPassword ? 'text' : 'password';
    button.classList.toggle('active', showPassword);
    button.setAttribute('aria-label', showPassword ? 'Hide password' : 'Show password');
  };

  const saveAuth = (token, user) => {
    authToken = token;
    currentUser = user || null;
    window.localStorage.setItem(STORAGE_KEYS.token, token);
    window.localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  };

  const clearAuth = () => {
    authToken = null;
    currentUser = null;
    window.localStorage.removeItem(STORAGE_KEYS.token);
    window.localStorage.removeItem(STORAGE_KEYS.user);
  };

  const destroyCharts = () => {
    if (incomeExpenseChart) {
      incomeExpenseChart.destroy();
      incomeExpenseChart = null;
    }
    if (categoryChart) {
      categoryChart.destroy();
      categoryChart = null;
    }
  };

  const resetDashboard = () => {
    incomeTotal.textContent = '$0.00';
    expenseTotal.textContent = '$0.00';
    netTotal.textContent = '$0.00';
    incomeTotal.className = 'value income-value';
    expenseTotal.className = 'value expense-value';
    netTotal.className = 'value net-value';
    transactionsBody.innerHTML = '<tr><td colspan="6">No transactions yet.</td></tr>';
  };

  const showAuth = () => {
    appShell.classList.add('hidden');
    authView.classList.remove('hidden');
    loginForm.reset();
    registerForm.reset();
    clearAuthFeedback();
    clearFormFeedback();
    switchAuthTab('loginForm');
    resetPasswordFields();
  };

  const showApp = () => {
    authView.classList.add('hidden');
    appShell.classList.remove('hidden');
    clearAuthFeedback();
  };

  const logout = (message, isError = false) => {
    clearAuth();
    destroyCharts();
    resetDashboard();
    transactionForm.reset();
    clearFormFeedback();
    resetPasswordFields();
    showAuth();
    if (message) {
      switchAuthTab('loginForm');
      setFeedback(loginFeedback, message, isError);
    }
  };

  const buildHeaders = (options = {}) => {
    const headers = { ...options };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    return headers;
  };

  const http = async (url, options = {}) => {
    const config = { ...options };
    config.headers = buildHeaders(options.headers || {});
    if (config.body && !config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, config);

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const message = errorBody.message || 'Request failed';

      if (response.status === 401 && hasToken()) {
        logout(message || 'Session expired. Please log in again.', true);
      }

      throw new Error(message);
    }

    return response.status === 204 ? null : response.json();
  };

  const formatCurrency = (value) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value || 0);

  const initMonthPicker = () => {
    const now = new Date();
    const monthValue = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    monthPicker.value = monthValue;
    transactionDateInput.valueAsDate = now;
  };

  const getMonthBounds = (monthValue) => {
    const [year, month] = monthValue.split('-').map(Number);
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const fmt = (date) => date.toISOString().split('T')[0];
    return {
      year,
      month,
      start: fmt(startDate),
      end: fmt(endDate)
    };
  };

  const loadReport = async (monthValue) => {
    if (!hasToken()) {
      return;
    }
    try {
      const { year, month } = getMonthBounds(monthValue);
      const data = await http(`${API_BASE_URL}/reports/monthly?year=${year}&month=${month}`);
      renderReport(data);
    } catch (error) {
      console.error(error);
      if (!hasToken()) {
        return;
      }
      setFeedback(formFeedback, error.message, true);
    }
  };

  const loadTransactions = async (monthValue) => {
    if (!hasToken()) {
      return;
    }
    try {
      const { start, end } = getMonthBounds(monthValue);
      const data = await http(
        `${API_BASE_URL}/transactions?startDate=${start}&endDate=${end}`
      );
      renderTransactions(data);
    } catch (error) {
      console.error(error);
      if (!hasToken()) {
        return;
      }
      setFeedback(formFeedback, error.message, true);
    }
  };

  const renderReport = (report) => {
    if (!report || !report.totals) {
      resetDashboard();
      return;
    }
    incomeTotal.textContent = formatCurrency(report.totals.income);
    expenseTotal.textContent = formatCurrency(report.totals.expense);
    netTotal.textContent = formatCurrency(report.totals.net);

    // Add color classes for better visual distinction
    incomeTotal.className = 'value income-value';
    expenseTotal.className = 'value expense-value';
    netTotal.className = 'value net-value';

    updateIncomeExpenseChart(report);
    updateCategoryChart(report);
  };

  const renderTransactions = (transactions) => {
    if (!transactions || transactions.length === 0) {
      transactionsBody.innerHTML = '<tr><td colspan="6">No transactions yet.</td></tr>';
      return;
    }

    transactionsBody.innerHTML = transactions
      .map((transaction) => {
        const date = new Date(transaction.date).toLocaleDateString();
        const badgeClass = transaction.type === 'income' ? 'income' : 'expense';
        return `
          <tr>
            <td>${date}</td>
            <td><span class="badge ${badgeClass}">${transaction.type}</span></td>
            <td>${transaction.category}</td>
            <td>${transaction.description || ''}</td>
            <td class="numeric">${formatCurrency(transaction.amount)}</td>
            <td class="numeric">
              <button class="delete-btn" data-id="${transaction._id}">Delete</button>
            </td>
          </tr>
        `;
      })
      .join('');
  };

  const updateIncomeExpenseChart = (report) => {
    const ctx = document.getElementById('incomeExpenseChart');
    const data = [report.totals.income, report.totals.expense];

    if (incomeExpenseChart) {
      incomeExpenseChart.data.datasets[0].data = data;
      incomeExpenseChart.update();
      return;
    }

    incomeExpenseChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Income', 'Expense'],
        datasets: [
          {
            data,
            backgroundColor: ['#2f9a5d', '#d64545'],
            borderWidth: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 1.5,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 15,
              font: {
                size: 12
              }
            }
          }
        }
      }
    });
  };

  const updateCategoryChart = (report) => {
    const ctx = document.getElementById('categoryChart');
    const categories = [...new Set(report.categoryBreakdown.map((item) => item.category))];
    const incomeData = categories.map((category) => {
      const entry = report.categoryBreakdown.find(
        (item) => item.category === category && item.type === 'income'
      );
      return entry ? entry.total : 0;
    });
    const expenseData = categories.map((category) => {
      const entry = report.categoryBreakdown.find(
        (item) => item.category === category && item.type === 'expense'
      );
      return entry ? entry.total : 0;
    });

    if (categoryChart) {
      categoryChart.data.labels = categories;
      categoryChart.data.datasets[0].data = incomeData;
      categoryChart.data.datasets[1].data = expenseData;
      categoryChart.update();
      return;
    }

    categoryChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: categories,
        datasets: [
          {
            label: 'Income',
            data: incomeData,
            backgroundColor: '#2f9a5d'
          },
          {
            label: 'Expense',
            data: expenseData,
            backgroundColor: '#d64545'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 1.2,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 15,
              font: {
                size: 12
              }
            }
          }
        },
        scales: {
          x: {
            stacked: false,
            ticks: {
              maxRotation: 45,
              minRotation: 0,
              font: {
                size: 11
              }
            }
          },
          y: {
            stacked: false,
            beginAtZero: true,
            ticks: {
              font: {
                size: 11
              }
            }
          }
        }
      }
    });
  };

  const switchAuthTab = (targetId) => {
    const forms = {
      loginForm,
      registerForm
    };

    [loginTab, registerTab].forEach((tab) => {
      tab.classList.remove('active');
      if (tab.dataset.target === targetId) {
        tab.classList.add('active');
      }
    });

    Object.entries(forms).forEach(([id, form]) => {
      if (id === targetId) {
        form.classList.add('active');
      } else {
        form.classList.remove('active');
      }
    });
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    clearAuthFeedback();

    const formData = new FormData(registerForm);
    const payload = Object.fromEntries(formData.entries());

    if (payload.password !== payload.confirmPassword) {
      setFeedback(registerFeedback, 'Passwords do not match.', true);
      return;
    }

    try {
      const data = await http(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      saveAuth(data.token, data.user);
      showApp();
      hydrateDashboard();
    } catch (error) {
      setFeedback(registerFeedback, error.message, true);
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    clearAuthFeedback();

    const formData = new FormData(loginForm);
    const payload = Object.fromEntries(formData.entries());

    try {
      const data = await http(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      saveAuth(data.token, data.user);
      showApp();
      hydrateDashboard();
    } catch (error) {
      setFeedback(loginFeedback, error.message, true);
    }
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    clearFormFeedback();

    if (!hasToken()) {
      setFeedback(formFeedback, 'Please log in to add transactions.', true);
      return;
    }

    const formData = new FormData(transactionForm);
    const payload = Object.fromEntries(formData.entries());
    payload.amount = Number(payload.amount);

    try {
      await http(`${API_BASE_URL}/transactions`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      setFeedback(formFeedback, 'Transaction added');
      transactionForm.reset();
      transactionDateInput.valueAsDate = new Date();
      const monthValue = monthPicker.value;
      await Promise.all([loadReport(monthValue), loadTransactions(monthValue)]);
    } catch (error) {
      setFeedback(formFeedback, error.message, true);
    }
  };

  const handleDelete = async (event) => {
    if (!event.target.matches('.delete-btn')) {
      return;
    }
    const { id } = event.target.dataset;
    if (!id || !hasToken()) {
      return;
    }
    try {
      await http(`${API_BASE_URL}/transactions/${id}`, { method: 'DELETE' });
      const monthValue = monthPicker.value;
      await Promise.all([loadReport(monthValue), loadTransactions(monthValue)]);
    } catch (error) {
      setFeedback(formFeedback, error.message, true);
    }
  };

  const hydrateDashboard = () => {
    initMonthPicker();
    const monthValue = monthPicker.value;
    loadReport(monthValue);
    loadTransactions(monthValue);
  };

  const initListeners = () => {
    if (listenersBound) {
      return;
    }
    listenersBound = true;

    transactionForm.addEventListener('submit', handleFormSubmit);
    monthPicker.addEventListener('change', () => {
      const monthValue = monthPicker.value;
      loadReport(monthValue);
      loadTransactions(monthValue);
    });
    transactionsBody.addEventListener('click', handleDelete);
  logoutBtn.addEventListener('click', () => logout('You have been logged out.'));
    loginForm.addEventListener('submit', handleLogin);
    registerForm.addEventListener('submit', handleRegister);
    loginTab.addEventListener('click', () => {
      switchAuthTab('loginForm');
      clearAuthFeedback();
      resetPasswordFields();
    });
    registerTab.addEventListener('click', () => {
      switchAuthTab('registerForm');
      clearAuthFeedback();
      resetPasswordFields();
    });
    passwordToggles.forEach((btn) => btn.addEventListener('click', togglePasswordVisibility));
  };

  const bootstrap = () => {
    initListeners();
    resetDashboard();

    if (hasToken()) {
      showApp();
      hydrateDashboard();
    } else {
      showAuth();
    }
  };

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
