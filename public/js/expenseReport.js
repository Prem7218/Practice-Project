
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

let expenses = [];
let filteredExpenses = [];

function normalizeCategory(value) {

    const category = String(value || 'other')
        .trim()
        .toLowerCase();

    if (category === 'transport') {

        return 'Transportation';

    }

    return category.charAt(0).toUpperCase()
        + category.slice(1);

}

function renderExpenseBreakdown(data) {

    // Category Colors

    const colors = {

        Food: '#f09749',

        Transportation: '#3599db',

        Housing: '#5946e5',

        Utilities: '#24ae90',

        Health: '#e77696',

        Entertainment: '#a855f7',

        Other: '#94a3b8'

    };


    // Calculate Total

    const total = calculateTotal(data);


    // Sort Categories By Highest Expense

    const groups = Object.entries(

        getCategoryTotals(data)

    ).sort((a, b) => b[1] - a[1]);


    expenseBreakdown.replaceChildren();


    // Empty State

    if (!groups.length) {

        expenseBreakdown.textContent =
            'No expense data available.';

        return;

    }


    // Generate Progress Bars

    for (const [category, amount] of groups) {

        const percentage = total > 0

            ? (amount / total) * 100

            : 0;


        const color = Object.hasOwn(colors, category)

            ? colors[category]

            : colors.Other;


        // Main Item

        const item = document.createElement('div');

        item.className = 'breakdown-item';


        // Header

        const header = document.createElement('div');

        header.className = 'breakdown-header';


        // Category Name

        const name = document.createElement('span');

        name.className = 'breakdown-name';


        // Category Dot

        const dot = document.createElement('span');

        dot.className = 'category-dot';

        dot.style.backgroundColor = color;


        name.append(dot, category);


        // Category Amount

        const price = document.createElement('span');

        price.className = 'breakdown-amount';

        price.textContent = formatCurrency(amount);


        // Percentage

        const share = document.createElement('span');

        share.className = 'breakdown-percentage';

        share.textContent =

            ` · ${percentage.toFixed(1)}%`;


        price.appendChild(share);

        header.append(name, price);


        // Progress Track

        const track = document.createElement('div');

        track.className = 'progress-bar';

        track.setAttribute('aria-hidden', 'true');


        // Progress Fill

        const fill = document.createElement('div');

        fill.className = 'progress-fill';

        fill.style.width = `${percentage}%`;

        fill.style.backgroundColor = color;


        track.appendChild(fill);


        // Append Elements

        item.append(header, track);

        expenseBreakdown.appendChild(item);

    }

}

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

        minimumFractionDigits: 2,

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


/* Render Category Filter */

function renderCategoryFilter() {

    categoryFilter.replaceChildren();


    // Default Option

    const defaultOption = document.createElement('option');

    defaultOption.value = 'All';

    defaultOption.textContent = 'All categories';

    categoryFilter.appendChild(defaultOption);


    // Get Unique Categories

    const categories = Object.keys(

        getCategoryTotals(expenses)

    ).sort();


    // Generate Dropdown Options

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


    // ==========================================
    // COLUMN 1 - EXPENSE ID
    // ==========================================

    const idTd = document.createElement('td');

    idTd.textContent = item.expenseId ?? '';


    // ==========================================
    // COLUMN 2 - DESCRIPTION
    // ==========================================

    const descriptionTd = document.createElement('td');

    descriptionTd.textContent =
        item.expense_disc || 'No description';


    // ==========================================
    // COLUMN 3 - CATEGORY
    // ==========================================

    const categoryTd = document.createElement('td');

    const categoryBadge = document.createElement('span');


    const categoryName = normalizeCategory(item.category);


    const categoryClass = categoryName
        .toLowerCase()
        .replace(/[^a-z]/g, '');


    categoryBadge.className =

        `category-badge category-${categoryClass}`;


    categoryBadge.textContent = categoryName;


    categoryTd.appendChild(categoryBadge);


    // ==========================================
    // COLUMN 4 - AMOUNT
    // ==========================================

    const amountTd = document.createElement('td');

    amountTd.textContent = formatCurrency(item.expense);


    // Append All Columns

    tr.append(

        idTd,

        descriptionTd,

        categoryTd,

        amountTd

    );


    return tr;

}


/* Render Expense Table */

function renderTable(data) {

    expenseTableBody.replaceChildren();


    // Empty State

    if (data.length === 0) {

        const tr = document.createElement('tr');

        const td = document.createElement('td');

        td.colSpan = 4;

        td.className = 'empty-state';

        td.textContent = 'No transactions found.';

        tr.appendChild(td);

        expenseTableBody.appendChild(tr);

    }

    else {

        const fragment = document.createDocumentFragment();


        data.forEach(item => {

            fragment.appendChild(

                createRow(item)

            );

        });


        expenseTableBody.appendChild(fragment);

    }


    // Update Filtered Total

    filteredTotal.textContent =

        formatCurrency(calculateTotal(data));


    // Update Transaction Count

    transactionCount.textContent =

        `Showing ${data.length} of ${expenses.length} transactions`;


    // Disable Copy When Empty

    copyReport.disabled = data.length === 0;


    // Reset Scroll Position After Filtering

    const tableContainer = document.querySelector(
        '.table-container'
    );

    if (tableContainer) {

        tableContainer.scrollTop = 0;

    }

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

    // Validate Data

    if (!Array.isArray(data)) {

        throw new Error('Invalid expense data');

    }


    // Normalize Expense Records

    expenses = data.map(item => {

        const amount = Number(item.expense);


        if (!Number.isFinite(amount) || amount < 0) {

            throw new Error('Invalid expense amount');

        }


        return {

            ...item,

            expense: amount,

            category: normalizeCategory(item.category)

        };

    });


    // Store Filtered Expenses

    filteredExpenses = [...expenses];


    // Render Summary Cards

    renderSummary();


    // Render New Colored Progress Bars

    renderExpenseBreakdown(expenses);


    // Render Category Dropdown

    renderCategoryFilter();


    // Render Transaction History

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