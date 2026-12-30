// ============ Конфигурация ============
const STORAGE_KEY = 'expense_tracker_data_v1';

// ============ Состояние ============
let expenses = [];

// ============ Утилиты ============
const formatMoney = (n) => {
    return new Intl.NumberFormat('ru-RU', {
        style: 'currency',
        currency: 'RUB',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(n);
};

const formatDate = (dateStr) => {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
};

const todayISO = () => new Date().toISOString().split('T')[0];

const showToast = (message, type = '') => {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => toast.classList.remove('show'), 2500);
};

// ============ Работа с localStorage ============
const loadExpenses = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        expenses = raw ? JSON.parse(raw) : [];
    } catch (e) {
        console.error('Ошибка загрузки:', e);
        expenses = [];
    }
};

const saveExpenses = () => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch (e) {
        showToast('Ошибка сохранения', 'error');
    }
};

// ============ Добавление расхода ============
const addExpense = (e) => {
    e.preventDefault();

    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const description = document.getElementById('description').value.trim();
    const date = document.getElementById('date').value;

    if (!amount || amount <= 0) {
        showToast('Введите корректную сумму', 'error');
        return;
    }
    if (!category) {
        showToast('Выберите категорию', 'error');
        return;
    }
    if (!date) {
        showToast('Укажите дату', 'error');
        return;
    }

    const expense = {
        id: Date.now().toString(),
        amount,
        category,
        description,
        date,
        createdAt: new Date().toISOString()
    };

    expenses.unshift(expense);
    saveExpenses();
    render();

    e.target.reset();
    document.getElementById('date').value = todayISO();
    showToast(`Расход добавлен: ${formatMoney(amount)}`, 'success');
};

// ============ Удаление расхода ============
const deleteExpense = (id) => {
    if (!confirm('Удалить этот расход?')) return;
    expenses = expenses.filter(exp => exp.id !== id);
    saveExpenses();
    render();
    showToast('Расход удалён');
};

// ============ Удаление всех расходов ============
const clearAll = () => {
    if (expenses.length === 0) {
        showToast('Список уже пуст');
        return;
    }
    if (!confirm(`Удалить все расходы (${expenses.length} шт.)? Это действие нельзя отменить.`)) return;
    expenses = [];
    saveExpenses();
    render();
    showToast('Все расходы удалены');
};

// ============ Фильтрация ============
const getFilteredExpenses = () => {
    const search = document.getElementById('searchInput').value.toLowerCase().trim();
    const category = document.getElementById('filterCategory').value;
    const period = document.getElementById('filterPeriod').value;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return expenses.filter(exp => {
        // Поиск
        if (search) {
            const haystack = (exp.description + ' ' + exp.category).toLowerCase();
            if (!haystack.includes(search)) return false;
        }

        // Категория
        if (category && exp.category !== category) return false;

        // Период
        if (period !== 'all') {
            const expDate = new Date(exp.date + 'T00:00:00');
            let from;
            if (period === 'today') {
                from = today;
            } else if (period === 'week') {
                from = new Date(today);
                from.setDate(from.getDate() - 7);
            } else if (period === 'month') {
                from = new Date(today);
                from.setMonth(from.getMonth() - 1);
            } else if (period === 'year') {
                from = new Date(today);
                from.setFullYear(from.getFullYear() - 1);
            }
            if (from && expDate < from) return false;
        }

        return true;
    });
};

// ============ Отрисовка статистики ============
const renderStats = () => {
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthTotal = expenses
        .filter(e => new Date(e.date + 'T00:00:00') >= monthStart)
        .reduce((sum, e) => sum + e.amount, 0);

    const avg = expenses.length > 0 ? total / expenses.length : 0;

    document.getElementById('totalExpenses').textContent = formatMoney(total);
    document.getElementById('monthExpenses').textContent = formatMoney(monthTotal);
    document.getElementById('avgExpense').textContent = formatMoney(avg);
};

// ============ Отрисовка списка ============
const renderList = () => {
    const container = document.getElementById('expensesContainer');
    const filtered = getFilteredExpenses();

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="emoji">📭</span>
                <p>${expenses.length === 0
                    ? 'Пока нет расходов. Добавьте первый!'
                    : 'Ничего не найдено по выбранным фильтрам.'}</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(exp => `
        <div class="expense-item" data-id="${exp.id}">
            <div class="expense-icon">${exp.category.split(' ')[0]}</div>
            <div class="expense-info">
                <div class="expense-category">${escapeHtml(exp.category)}</div>
                ${exp.description ? `<div class="expense-description">${escapeHtml(exp.description)}</div>` : ''}
                <div class="expense-date">${formatDate(exp.date)}</div>
            </div>
            <div class="expense-amount">-${formatMoney(exp.amount)}</div>
            <button class="delete-btn" data-delete="${exp.id}" title="Удалить">✕</button>
        </div>
    `).join('');
};

const escapeHtml = (str) => {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

// ============ Полный рендер ============
const render = () => {
    renderStats();
    renderList();
};

// ============ Инициализация ============
const init = () => {
    // Устанавливаем сегодняшнюю дату
    document.getElementById('date').value = todayISO();

    // Слушатели
    document.getElementById('expenseForm').addEventListener('submit', addExpense);
    document.getElementById('searchInput').addEventListener('input', renderList);
    document.getElementById('filterCategory').addEventListener('change', renderList);
    document.getElementById('filterPeriod').addEventListener('change', renderList);
    document.getElementById('clearAll').addEventListener('click', clearAll);

    // Делегирование для кнопок удаления
    document.getElementById('expensesContainer').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-delete]');
        if (btn) deleteExpense(btn.dataset.delete);
    });

    loadExpenses();
    render();
};

document.addEventListener('DOMContentLoaded', init);