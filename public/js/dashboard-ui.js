const ExpenseUI = (() => {

    const users = document.getElementById('users');

    const premiumOverlay =
        document.getElementById('premiumOverlay');

    const blurredPreview =
        document.getElementById('blurredPreview');

    const premiumMember =
        document.getElementById('premiumMember');

    const output =
        document.getElementById('output');

    const pagination =
        document.getElementById('pagination');

    const pageSize =
        document.getElementById('pageSize');


    // ==========================================
    // PREMIUM USER CHECK
    // ==========================================

    function setPremium(premium_user) {

        const isPremium = premium_user === true;

        users.hidden = !isPremium;

        premiumOverlay.hidden = isPremium;

        blurredPreview.hidden = isPremium;

        premiumMember.hidden = !isPremium;

        if (!isPremium) {

            users.replaceChildren();

        }

    }


    // ==========================================
    // FORMAT INDIAN CURRENCY
    // ==========================================

    function formatCurrency(amount) {

        return new Intl.NumberFormat('en-IN', {

            style: 'currency',

            currency: 'INR',

            minimumFractionDigits: 2,

            maximumFractionDigits: 2

        }).format(Number(amount));

    }


    // ==========================================
    // FORMAT CATEGORY
    // ==========================================

    function formatCategory(category) {

        const value = String(category || 'other')
            .toLowerCase()
            .trim();

        if (value === 'transport') {

            return 'Transportation';

        }

        return value.charAt(0).toUpperCase()
            + value.slice(1);

    }


    // ==========================================
    // CREATE EXPENSE ROW
    // ==========================================

    function createExpenseRow(expense, handlers) {

        const li = document.createElement('li');

        li.className = 'web-link';

        li.dataset.id = expense.expenseId;


        // Category

        const category = document.createElement('span');

        const categoryName = String(
            expense.category || 'other'
        )
            .toLowerCase()
            .trim()
            .replace(/[^a-z]/g, '');

        category.classList.add(

            'category-badge',

            'category-' + categoryName

        );

        category.textContent =
            formatCategory(expense.category);


        // Description

        const description = document.createElement('p');

        description.className = 'expense-description';

        description.textContent =
            expense.expense_disc || 'No description';


        // Amount

        const amount = document.createElement('span');

        amount.className = 'expense-amount';

        amount.textContent =
            formatCurrency(expense.expense);


        // Action Container

        const actions = document.createElement('div');

        actions.className = 'expense-actions';


        // Edit Button

        const editBtn = document.createElement('button');

        editBtn.type = 'button';

        editBtn.className = 'edit-bookmark';

        editBtn.textContent = 'Edit';

        editBtn.setAttribute(
            'aria-label',
            'Edit ' + description.textContent
        );

        editBtn.addEventListener('click', () => {

            handlers.edit(expense);

        });


        // Delete Button

        const deleteBtn = document.createElement('button');

        deleteBtn.type = 'button';

        deleteBtn.className = 'delete-bookmark';

        deleteBtn.textContent = 'Delete';

        deleteBtn.setAttribute(
            'aria-label',
            'Delete ' + description.textContent
        );

        deleteBtn.addEventListener('click', () => {

            handlers.delete(expense);

        });


        actions.append(editBtn, deleteBtn);

        li.append(

            category,

            description,

            amount,

            actions

        );

        return li;

    }


    // ==========================================
    // PAGINATION VARIABLES
    // ==========================================

    let currentPage = 1;

    let allExpenses = [];

    let actionHandlers = null;


    // ==========================================
    // CREATE PAGINATION BUTTON
    // ==========================================

    function createPageButton(text, page, disabled) {

        const button = document.createElement('button');

        button.type = 'button';

        button.textContent = text;

        button.disabled = disabled;

        button.addEventListener('click', () => {

            currentPage = page;

            displayExpenses();

        });

        return button;

    }


    // ==========================================
    // DISPLAY EXPENSE HISTORY
    // ==========================================

    function displayExpenses() {

        const limit = Number(pageSize.value) || 5;

        const totalExpenses = allExpenses.length;

        const totalPages = Math.max(

            1,

            Math.ceil(totalExpenses / limit)

        );

        currentPage = Math.max(

            1,

            Math.min(currentPage, totalPages)

        );

        const start = (currentPage - 1) * limit;

        const end = Math.min(

            start + limit,

            totalExpenses

        );

        const currentExpenses = allExpenses.slice(

            start,

            end

        );


        // Clear Previous Rows

        output.replaceChildren();

        pagination.replaceChildren();

        output.scrollTop = 0;


        // Create Expense Rows

        currentExpenses.forEach(expense => {

            const row = createExpenseRow(

                expense,

                actionHandlers

            );

            output.appendChild(row);

        });


        // Empty Expense History

        if (totalExpenses === 0) {

            return;

        }


        // Expense Information

        const information = document.createElement('p');

        information.textContent =
            `Showing ${start + 1}-${end} of ${totalExpenses} expenses`;

        pagination.appendChild(information);


        // Hide Unnecessary Pagination

        if (totalPages <= 1) {

            return;

        }


        // First Page

        const firstBtn = createPageButton(

            'First',

            1,

            currentPage === 1

        );


        // Previous Page

        const previousBtn = createPageButton(

            'Previous',

            currentPage - 1,

            currentPage === 1

        );


        // Current Page Information

        const pageInfo = document.createElement('span');

        pageInfo.textContent =
            `Page ${currentPage} of ${totalPages}`;


        // Next Page

        const nextBtn = createPageButton(

            'Next',

            currentPage + 1,

            currentPage === totalPages

        );


        // Last Page

        const lastBtn = createPageButton(

            'Last',

            totalPages,

            currentPage === totalPages

        );


        pagination.append(

            firstBtn,

            previousBtn,

            pageInfo,

            nextBtn,

            lastBtn

        );

    }


    // ==========================================
    // CHANGE PAGE SIZE
    // ==========================================

    pageSize.addEventListener('change', () => {

        currentPage = 1;

        if (actionHandlers) {

            displayExpenses();

        }

    });


    // ==========================================
    // RECEIVE EXPENSE DATA
    // ==========================================

    function renderHistory(expenses, handlers) {

        if (!Array.isArray(expenses)) {

            console.error('Expenses must be an array');

            return;

        }

        if (

            typeof handlers?.edit !== 'function' ||

            typeof handlers?.delete !== 'function'

        ) {

            console.error('Edit and delete handlers are required');

            return;

        }

        allExpenses = expenses;

        actionHandlers = handlers;

        displayExpenses();

    }


    // ==========================================
    // RESET PAGE
    // ==========================================

    function resetPage() {

        currentPage = 1;

        if (actionHandlers) {

            displayExpenses();

        }

    }


    // ==========================================
    // DEFAULT FREE USER
    // ==========================================

    setPremium(false);


    // ==========================================
    // PUBLIC FUNCTIONS
    // ==========================================

    return {

        setPremium,

        renderHistory,

        formatCurrency,

        resetPage

    };

})();