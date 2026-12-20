
const host = window.location.origin;
const end_point = 'expense/data';
let id = null;

const cashfree = Cashfree({
    mode: "sandbox"
});

let abortController = null;
let debounceId = null;
let resetId = null;
let typingId = null;

let premium_Id = false;
let requestId = 0;

let currentPage = 1;
let expenses = [];
let totalDownloads = [];

const pageSize = document.getElementById('pageSize');
const form = document.getElementById('form');
const ul = document.getElementById('output');
const usersList = document.getElementById('users');

const expense = document.getElementById('expense');
const description = document.getElementById('description');
const category = document.getElementById('category');
const pagination = document.getElementById('pagination');

const submit = document.getElementById('submitBtn');
const output = document.getElementById('message');
const logout = document.getElementById('logoutBtn');

const downloadBtn = document.getElementById("downloadReport");
const premium = document.getElementById('premium');

const expenseTableBody = document.getElementById("expenseTableBody");
const ai_category = document.getElementById('ai-suggest-category');
const reportSection = document.getElementById('reportSection');
const reportCount = document.getElementById('reportCount');
const leftSide = document.querySelector('.left-side');

expenseTableBody.addEventListener('click', async (e) => {

    const link = e.target.closest('.report-link');

    if(!link) return;

    const filename = link.id;

    window.location.href =
        `/file/expense-report.html?filename=${encodeURIComponent(filename)}`;
});

premium.addEventListener('click',async () => {

    try {
        const resp = await axios.post(`${host}/payroute/pay`);
        const userId = sessionStorage.getItem('user');

        const { paymentSessionId, orderId } = resp.data.message;

        await cashfree.checkout({
            paymentSessionId,
            redirectTarget: "_modal"
        });

        const statusResponse = await axios.get(
            `${host}/payroute/payment-status/${orderId}/${paymentSessionId}`, {
                headers: {
                    Authorization: `Bearer ${userId}`
                }
            }
        );

        if (statusResponse.data.data.paymentStatus === "SUCCESS") {

            const pay_resp = await axios.put(`/premium-status/${userId}`);

            if(pay_resp.data.data.premium_status) {
                await loadContent();
                debounceId = setTimeout(() => {
                    alert("Premium activated successfully!");
                    clearTimeout(debounceId);
                });
            }
        }
        else if (statusResponse.data.data.paymentStatus === "PENDING") {
            alert("Payment is still processing.");
        }
        else {
            alert("Payment failed.");
        }

    } catch (error) {

        console.error(
            "Payment initialization failed:",
            error.response?.data || error.message
        );
    }
});

description.addEventListener('input', (e) => {

    const ask = e.target.value.trim();

    stopThink();

    const currentRequest = requestId;
    if (!ask) return;

    let dots = 0;
    ai_category.innerText = 'thinking';

    typingId = setInterval(() => {
        dots = (dots + 1) % 4;
        ai_category.innerText = 'thinking' + '.'.repeat(dots);
    }, 300);

    // 300ms debounce instead of 1000ms
    debounceId = setTimeout(async () => {
        abortController = new AbortController();
        
        try {
            const resp = await fetch('/ai', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: abortController.signal,
                body: JSON.stringify({ ask: `${ask} (Budget: ${expense.value || 0})` })
            });

            if (!resp.ok) throw new Error('AI request failed');
            const data = await resp.json();

            if (currentRequest !== requestId) return;
            clearInterval(typingId);
            ai_category.innerText = data.data?.answer || 'Other';

            resetId = setTimeout(() => {
                if (currentRequest !== requestId) return;
                stopThink();
            }, 10000);

        } catch (error) {
            if (error.name === 'AbortError' || currentRequest !== requestId) return;
            stopThink();
        }
    }, 300);
});

function stopThink() {

    clearTimeout(debounceId);
    clearInterval(typingId);
    clearTimeout(resetId);

    if (abortController) {
        abortController.abort();
        abortController = null;
    }
    requestId++;
    ai_category.innerText = 'AI Response';
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'short',
        timeStyle: 'short'
    });
}

function createRow(filename, fileURL, date) {

    const tr = document.createElement('tr');

    const link = document.createElement('p');

    link.id = filename;
    link.className = 'report-link';
    link.dataset.fileurl = fileURL;
    link.textContent = fileURL;

    link.tabIndex = 0;
    link.setAttribute('role', 'button');
    link.title = 'Click to view expense report';

    for(let i = 0; i < 3; i++) {

        const td = document.createElement('td');

        switch(i) {

            case 0:
                td.textContent = filename;
                break;

            case 1:
                td.textContent = formatDate(date);
                break;

            default:
                td.appendChild(link);
                break;
        }

        tr.appendChild(td);
    }

    return tr;
}

function updateReportVisibility() {

    const totalReports =
        expenseTableBody.querySelectorAll('tr').length;

    reportSection.classList.toggle('show', totalReports > 0);

    reportCount.textContent =
        `${totalReports} ${totalReports === 1 ? 'Report' : 'Reports'}`;
}

downloadBtn.addEventListener("click", async () => {

    const token = sessionStorage.getItem('user');

    try {

        if (!token) {
           window.location.href = '/';
           return;
        }

        const resp = await axios.get(`${host}/file/download`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const { fileURL, filename, date } = resp.data.data;
        const tr = createRow(filename, fileURL, date);
        expenseTableBody.appendChild(tr);

        updateReportVisibility();

    } catch(error) {
        console.log('Download Error: ', error);
    }
});

function getRecordsPerPage() {
    return Number(pageSize.value);
}

logout.addEventListener('click', () => {
    sessionStorage.removeItem('user');
    window.location.href = host;
});

pageSize.addEventListener('change', () => {
    currentPage = 1;
    displayExpenses(getRecordsPerPage());
});

function displayExpenses(recordsPerPage) {

    recordsPerPage = Number(recordsPerPage);

    const totalPages = Math.max(
        1,
        Math.ceil(expenses.length / recordsPerPage)
    );

    currentPage = Math.min(currentPage, totalPages);

    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = startIndex + recordsPerPage;

    const currentExpenses = expenses.slice(
        startIndex,
        endIndex
    );

    ul.innerHTML = '';

    if (expenses.length === 0) {
        ul.innerHTML = `<li style="list-style: none; text-align: center; color: #6c757d; padding: 16px; font-style: italic;"> No expenses found! </li>`;
    }

    currentExpenses.forEach(item => {

        const {
            category,
            expense,
            expenseId,
            expense_disc
        } = item;


        // Create Expense Row

        const li = createList();

        li.dataset.expenseId = expenseId;


        // ==========================================
        // COLUMN 1 - CATEGORY
        // ==========================================

        const categoryElement = document.createElement('span');

        const categoryName = String(category || 'other')
            .trim()
            .toLowerCase();

        categoryElement.className =
            'category-badge category-' +
            categoryName.replace(/[^a-z]/g, '');

        categoryElement.textContent =
            categoryName === 'transport'
                ? 'Transportation'
                : categoryName.charAt(0).toUpperCase()
                    + categoryName.slice(1);


        // ==========================================
        // COLUMN 2 - DESCRIPTION
        // ==========================================

        const descriptionElement = document.createElement('p');

        descriptionElement.className = 'expense-description';

        descriptionElement.textContent =
            expense_disc || 'No description';


        // ==========================================
        // COLUMN 3 - AMOUNT
        // ==========================================

        const amountElement = document.createElement('span');

        amountElement.className = 'expense-amount';

        amountElement.textContent =
            ExpenseUI.formatCurrency(expense);


        // ==========================================
        // COLUMN 4 - ACTIONS
        // ==========================================

        const actions = document.createElement('div');

        actions.className = 'expense-actions';


        // Use Your Existing addBtn Function

        const editBtn = addBtn('edit-bookmark');

        const deleteBtn = addBtn('delete-bookmark');

        editBtn.textContent = 'Edit';

        deleteBtn.textContent = 'Delete';


        // Append Both Buttons Inside One Column

        actions.append(editBtn, deleteBtn);


        // ==========================================
        // APPEND ALL FOUR COLUMNS
        // ==========================================

        li.append(

            categoryElement,

            descriptionElement,

            amountElement,

            actions

        );

        ul.appendChild(li);

    });

    const showingFrom = expenses.length === 0
        ? 0
        : startIndex + 1;

    const showingTo = Math.min(
        endIndex,
        expenses.length
    );

    // Create pagination buttons
    pagination.innerHTML = `
        <p>
            Showing ${showingFrom}-${showingTo}
            of ${expenses.length} expenses
        </p>

        <button data-page="first"
            ${currentPage === 1 ? 'disabled' : ''}>
            First
        </button>

        <button data-page="previous"
            ${currentPage === 1 ? 'disabled' : ''}>
            Previous
        </button>

        <span>Page ${currentPage} of ${totalPages}</span>

        <button data-page="next"
            ${currentPage === totalPages ? 'disabled' : ''}>
            Next
        </button>

        <button data-page="last"
            ${currentPage === totalPages ? 'disabled' : ''}>
            Last
        </button>
    `;
}

// Handle pagination clicks
pagination.addEventListener('click', (event) => {

    const action = event.target.dataset.page;
    const totalPages = Math.max(
        1,
        Math.ceil(expenses.length / getRecordsPerPage())
    );

    switch (action) {

        case 'first':
            currentPage = 1;
            break;

        case 'previous':
            currentPage--;
            break;

        case 'next':
            currentPage++;
            break;

        case 'last':
            currentPage = totalPages;
            break;

        default:
            return;
    }

    displayExpenses(getRecordsPerPage());
});

function createList() {
    const li = document.createElement('li');

    li.classList.add('web-link');

    return li;
}

function addBtn(check) {
    const btn = document.createElement('button');

    btn.classList.add(check);

    btn.type = 'button';

    btn.textContent = check === 'delete-bookmark'
        ? 'DELETE'
        : 'EDIT';

    return btn;
}

async function loadContent() {

    try {

        // Clear previous data

        ul.replaceChildren();
        usersList.replaceChildren();

        // Reset premium UI

        ExpenseUI.setPremium(false);

        downloadBtn.hidden = true;

        reportSection.classList.remove('show');


        // Get JWT Token

        const token = sessionStorage.getItem('user');

        if (!token) {

            window.location.href = '/';

            return;

        }


        // Authorization Headers

        const config = {

            headers: {

                Authorization: `Bearer ${token}`

            }

        };


        // Fetch Current User Expenses

        const resp = await axios.get(

            `${host}/${end_point}`,

            config

        );


        // Extract User Data

        const {

            expenses: expense = [],

            premium_user = false

        } = resp.data?.data || {};


        // Check Premium Membership

        const isPremium =

            premium_user === true ||

            premium_user === 1;


        // Store Data

        premium_Id = isPremium;

        expenses = Array.isArray(expense) ? expense : [];


        // Update Premium UI

        ExpenseUI.setPremium(isPremium);


        // Download Button Visibility

        downloadBtn.hidden = !isPremium;


        // Report History Visibility

        reportSection.classList.toggle(

            'show',

            isPremium

        );


        // Render Expenses

        displayExpenses(getRecordsPerPage());


        // Fetch Leaderboard Only For Premium Users

        if (isPremium) {

            await loadLeaderboard(config);

        }

    } catch (error) {

        console.error(

            'Failed to load dashboard:',

            error.message

        );


        // Invalid or Expired Token

        if (error.response?.status === 401) {

            sessionStorage.removeItem('user');

            window.location.href = '/';

            return;

        }


        // Display Error Message

        const message = document.getElementById('message');

        message.textContent =

            'Unable to load expenses. Please try again.';

        message.className = 'error';

    }

}

async function loadLeaderboard(config) {

    try {

        usersList.replaceChildren();


        // Fetch Users

        const response = await axios.get(

            `${host}/auth/users`,

            config

        );


        const users = response.data?.data;


        // Validate Response

        if (!Array.isArray(users) || users.length === 0) {

            const emptyMessage = document.createElement('li');

            emptyMessage.className = 'leaderboard-empty';

            emptyMessage.textContent =

                'No spending data available.';

            usersList.appendChild(emptyMessage);

            return;

        }


        // Sort Users By Highest Expense

        const sortedUsers = [...users].sort(

            (a, b) =>

                Number(b.totalExpense || 0) -

                Number(a.totalExpense || 0)

        );


        // Document Fragment

        const fragment = document.createDocumentFragment();


        // Create Leaderboard

        for (const user of sortedUsers) {

            const {

                name,

                totalExpense

            } = user;


            const displayName = name?.trim() || 'Unknown User';


            // User List Item

            const li = document.createElement('li');

            li.className = 'user-item';


            // User Avatar

            const avatar = document.createElement('div');

            avatar.className = 'user-avatar';

            avatar.textContent = displayName

                .split(/\s+/)

                .slice(0, 2)

                .map(word => word.charAt(0).toUpperCase())

                .join('');


            // User Details

            const details = document.createElement('div');

            details.className = 'user-details';


            // Username

            const username = document.createElement('p');

            username.className = 'user-name';

            username.textContent = displayName;


            // Total Expense

            const total = document.createElement('p');

            total.className = 'user-total';

            total.textContent = ExpenseUI.formatCurrency(

                totalExpense || 0

            );


            // Append Elements

            details.append(username, total);

            li.append(avatar, details);

            fragment.appendChild(li);

        }


        usersList.appendChild(fragment);


    } catch (error) {

        console.error(

            'Failed to load leaderboard:',

            error.message

        );

        usersList.replaceChildren();


        if (error.response?.status === 403) {

            ExpenseUI.setPremium(false);

            premium_Id = false;

            downloadBtn.hidden = true;

            reportSection.classList.remove('show');

            return;

        }


        const errorMessage = document.createElement('li');

        errorMessage.className = 'leaderboard-error';

        errorMessage.textContent =

            'Unable to load the leaderboard.';

        usersList.appendChild(errorMessage);

    }

}

window.addEventListener('DOMContentLoaded', async () => {
    await loadContent();

    const token = sessionStorage.getItem('user');

    if(!token) {
        window.location.href = '/';
        return ;
    }

    expenseTableBody.innerHTML = '';

    const allDownloadFilesResp = await axios.get(`${host}/file/data/download`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    totalDownloads = allDownloadFilesResp.data?.data || [];

    for (let download of totalDownloads) {
        const { filename, fileURL, date } = download;

        const tr = createRow(filename, fileURL, date);
        expenseTableBody.appendChild(tr);
    }

    updateReportVisibility();
});

form.addEventListener('submit',async (e) => {
    e.preventDefault();

    stopThink();

    try {
        submit.disabled = true;
        output.innerText = '';

        let resp = null;

        const token = sessionStorage.getItem('user');

        if(!token) {

            output.innerText = 'Please login first!';
            alert('Please login first!');
            window.location.href = '/';

            return ;
        }

        const newExpense = {
            expense: Number(expense.value),
            expense_disc: description.value.trim(),
            category: category.value.trim()
        }

        if (id) {

            resp = await axios.put(
                `${host}/expense/${id}`,
                newExpense,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

        } else {

            resp = await axios.post(
                `${host}/${end_point}`,
                newExpense,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
        }

        output.innerText = resp.data.message;

        id = null;

        form.reset();

        stopThink();

        submit.textContent = 'Add Expense';

    } catch(error) {
        // Display backend error message
        output.innerText =
            error.response?.data?.message ||
            error.message ||
            'Something went wrong!';
    }
    finally {
        submit.disabled = false;
        submit.textContent= 'Add Expense';
        isSubmitted = true;

        if (!id) {
            currentPage = 1;
        }

        await loadContent();

        setTimeout(() => {
            output.innerText = '';
        }, 5000);
    }
});

ul.addEventListener('click', async (event) => {

    try {

        const button = event.target.closest(
            '.edit-bookmark, .delete-bookmark'
        );

        if (!button) return;


        // Get Expense ID

        const parentId = button
            .closest('.web-link')
            ?.dataset.expenseId;


        // Get JWT Token

        const token = sessionStorage.getItem('user');

        if (!token) {

            window.location.href = '/';

            return;

        }

        if (!parentId) {

            console.error('Expense ID not found');

            return;

        }


        const config = {

            headers: {

                Authorization: `Bearer ${token}`

            }

        };


        // ==========================================
        // EDIT EXPENSE
        // ==========================================

        if (button.classList.contains('edit-bookmark')) {

            const resp = await axios.get(

                `${host}/expense/${parentId}`,

                config

            );


            const {

                category: categoree,

                expense: expens,

                expenseId,

                expense_disc

            } = resp.data.data;


            // Fill Expense Form

            expense.value = expens;

            description.value = expense_disc;

            category.value = categoree;

            id = expenseId;


            // Update Submit Button

            submit.textContent = 'Update Expense';


            // Automatically Scroll To Form

            form.scrollIntoView({

                behavior: 'smooth',

                block: 'center'

            });

            expense.focus({

                preventScroll: true

            });

        }


        // ==========================================
        // DELETE EXPENSE
        // ==========================================

        if (button.classList.contains('delete-bookmark')) {

            await axios.delete(

                `${host}/expense/${parentId}`,

                config

            );


            // Reset Form If Editing Deleted Expense

            if (String(id) === String(parentId)) {

                id = null;

                form.reset();

                stopThink();

                submit.textContent = 'Add Expense';

            }


            await loadContent();

        }

    } catch (error) {

        console.error(

            'Expense action failed:',

            error.response?.data || error.message

        );

        output.textContent =

            error.response?.data?.message ||

            'Unable to perform this action.';

        output.className = 'error';

    }

});
