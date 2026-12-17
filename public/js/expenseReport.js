
const totalExpense = document.getElementById('totalExpense');
const totalTransactions = document.getElementById('totalTransactions');
const totalCategories = document.getElementById('totalCategories');

const expenseBreakdown = document.getElementById('expenseBreakdown');
const expenseTableBody = document.getElementById('expenseTableBody');

const categoryFilter = document.getElementById('categoryFilter');
const filteredTotal = document.getElementById('filteredTotal');
const transactionCount = document.getElementById('transactionCount');

const copyReport = document.getElementById('copyReport');
const copyButtonText = document.getElementById('copyButtonText');

const reportBadge = document.getElementById('reportBadge');
const statusMessage = document.getElementById('statusMessage');

const categoryColors = {

    Food: '#16a34a',
    Housing: '#0891b2',
    Utilities: '#2563eb',
    Health: '#dc2626',
    Entertainment: '#9333ea',
    Transportation: '#d97706',
    Other: '#64748b'

};

let expenses = [];
let filteredExpenses = [];

async function loadReport(filename) {

    try {

        reportBadge.textContent = 'Loading';
        statusMessage.textContent = 'Loading expense report...';

        const token = sessionStorage.getItem('user');

        if(!token) {

            alert('Please Sign In then try...');

            window.location.href = '/';

            return;
        }

        if(!filename) {
            throw new Error('Filename not found');
        }

        const response = await axios.get(
            `/file/report/${encodeURIComponent(filename)}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const result = response.data;

        if(!result.status) {
            throw new Error(
                result.message || 'Unable to retrieve report'
            );
        }

        console.log('Responce: ', response);
        console.log('Result: ',result);

        renderReport(result.data);

        reportBadge.textContent = 'Archived';

        statusMessage.textContent = '';

    } catch(error) {

        console.error(error);

        renderReport([]);

        reportBadge.textContent = 'Failed';

        statusMessage.textContent =
            error.response?.data?.message ||
            error.message ||
            'Unable to retrieve expense report';
    }
}

/* Format Indian Currency */

function formatCurrency(amount) {

    return Number(amount).toLocaleString('en-IN', {

        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2

    });
}


/* Calculate Total */

function calculateTotal(data) {

    return data.reduce((total, item) => {

        return total + Number(item.expense);

    }, 0);

}


/* Calculate Category Totals */

function getCategoryTotals(data) {

    const categories = Object.create(null);

    data.forEach(item => {

        const category = item.category || 'Other';

        if(!categories[category]) {

            categories[category] = 0;

        }

        categories[category] += Number(item.expense);

    });

    return categories;

}


/* Render Summary Cards */

function renderSummary() {

    const total = calculateTotal(expenses);

    const categories = getCategoryTotals(expenses);

    totalExpense.textContent = formatCurrency(total);

    totalTransactions.textContent = expenses.length;

    totalCategories.textContent =
        `${Object.keys(categories).length} expense categories`;

}


/* Render Category Breakdown */

function renderBreakdown() {

    expenseBreakdown.innerHTML = '';

    const total = calculateTotal(expenses);

    const categories = getCategoryTotals(expenses);

    const sortedCategories = Object.entries(categories)
        .sort((a, b) => b[1] - a[1]);

    if(sortedCategories.length === 0) {

        expenseBreakdown.textContent = 'No expense data available.';

        return;

    }

    sortedCategories.forEach(([category, amount]) => {

        const percentage = total > 0
            ? (amount / total) * 100
            : 0;

        const item = document.createElement('div');
        item.className = 'category-item';


        const info = document.createElement('div');
        info.className = 'category-info';


        const name = document.createElement('span');
        name.textContent = category;


        const price = document.createElement('span');
        price.className = 'category-amount';
        price.textContent = formatCurrency(amount);


        const track = document.createElement('div');
        track.className = 'progress-track';


        const bar = document.createElement('div');
        bar.className = 'progress-bar';

        bar.style.width =
            `${Math.max(0, Math.min(100, percentage))}%`;

        bar.style.backgroundColor =
            Object.hasOwn(categoryColors, category)
                ? categoryColors[category]
                : '#64748b';

        bar.title = `${percentage.toFixed(2)}%`;


        info.appendChild(name);
        info.appendChild(price);

        track.appendChild(bar);

        item.appendChild(info);
        item.appendChild(track);

        expenseBreakdown.appendChild(item);

    });

}


/* Render Category Filter */

function renderCategoryFilter() {

    categoryFilter.innerHTML =
        '<option value="All">All</option>';

    const categories = Object.keys(
        getCategoryTotals(expenses)
    );

    categories.forEach(category => {

        const option = document.createElement('option');

        option.value = category;
        option.textContent = category;

        categoryFilter.appendChild(option);

    });

}


/* Create Individual Table Row */

function createRow(item) {

    const tr = document.createElement('tr');

    const values = [

        item.expenseId,
        item.expense_disc,
        item.category || 'Other',
        formatCurrency(item.expense)

    ];

    values.forEach(value => {

        const td = document.createElement('td');

        td.textContent = value ?? '';

        tr.appendChild(td);

    });

    return tr;

}


/* Render Expense Table */

function renderTable(data) {

    expenseTableBody.innerHTML = '';

    if(data.length === 0) {

        const tr = document.createElement('tr');

        const td = document.createElement('td');

        td.colSpan = 4;
        td.className = 'empty-message';
        td.textContent = 'No transactions found';

        tr.appendChild(td);

        expenseTableBody.appendChild(tr);

    } else {

        data.forEach(item => {

            expenseTableBody.appendChild(
                createRow(item)
            );

        });

    }

    filteredTotal.textContent =
        formatCurrency(calculateTotal(data));

    transactionCount.textContent =
        `Showing ${data.length} of ${expenses.length} transactions`;

    copyReport.disabled = data.length === 0;

}


/* Filter Expenses By Category */

categoryFilter.addEventListener('change', (e) => {

    const category = e.target.value;

    filteredExpenses = category === 'All'

        ? expenses

        : expenses.filter(item =>
            (item.category || 'Other') === category
        );

    renderTable(filteredExpenses);

});


/* Escape CSV Values */

function escapeCSV(value) {

    let text = String(value ?? '');

    // Prevent spreadsheet formula injection.
    if(/^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) {

        text = "'" + text;

    }

    return '"' + text.replace(/"/g, '""') + '"';

}

async function copyToClipboard(text) {

    // Modern Clipboard API (HTTPS or localhost)
    if(window.isSecureContext && navigator.clipboard?.writeText) {

        await navigator.clipboard.writeText(text);

        return;
    }

    // Legacy fallback for HTTP
    const textarea = document.createElement('textarea');

    textarea.value = text;

    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';

    textarea.setAttribute('readonly', '');

    document.body.appendChild(textarea);

    try {

        textarea.focus();
        textarea.select();

        textarea.setSelectionRange(0, textarea.value.length);

        const copied = document.execCommand('copy');

        if(!copied) {

            throw new Error('Clipboard copy failed');

        }

    } finally {

        textarea.remove();

    }

}

/* Copy Report As CSV */

copyReport.addEventListener('click', async () => {

    try {

        const headers = [

            'ID',
            'Description',
            'Category',
            'Amount'

        ];

        const rows = filteredExpenses.map(item => [

            escapeCSV(item.expenseId),
            escapeCSV(item.expense_disc),
            escapeCSV(item.category || 'Other'),
            Number(item.expense)

        ].join(','));

        const csv = [

            headers.join(','),
            ...rows

        ].join('\r\n');

        await copyToClipboard(csv);

        copyButtonText.textContent = 'Copied successfully!';

        statusMessage.textContent = '';

        setTimeout(() => {

            copyButtonText.textContent =
                'Copy report as CSV';

        }, 2000);

    } catch(error) {

        console.error(error);

        statusMessage.textContent =
            'Unable to copy report. Please try again.';

    }

});


/* Render Complete Report */

function renderReport(data) {

    if(!Array.isArray(data)) {

        throw new Error('Invalid expense data');

    }

    expenses = data.map(item => {

        const amount = Number(item.expense);

        if(!Number.isFinite(amount) || amount < 0) {

            throw new Error('Invalid expense amount');

        }

        return {
            ...item,
            expense: amount,
            category: item.category || 'Other'
        };

    });

    filteredExpenses = [...expenses];

    renderSummary();

    renderBreakdown();

    renderCategoryFilter();

    renderTable(filteredExpenses);

}

/* Initialize Page */

const params = new URLSearchParams(window.location.search);

const filename = params.get('filename');

renderReport([]);

if(filename) {

    loadReport(filename);

} else {

    reportBadge.textContent = 'Failed';

    statusMessage.textContent = 'Filename not found';

}