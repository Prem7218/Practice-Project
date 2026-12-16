
const host = window.location.origin;
const end_point = 'expense/data';
let id = null;

const cashfree = Cashfree({
    mode: "sandbox"
});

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
const reportSection = document.getElementById('reportSection');
const reportCount = document.getElementById('reportCount');

const ai_category = document.getElementById('ai-suggest-category');

expenseTableBody.addEventListener('click', async (e) => {

    const link = e.target.closest('.report-link');

    if(!link) return;

    const filename = link.id;

    await axios.get(`file/expense-report.html/filename=${encodeURIComponent(filename)}`, {
        headers: {
            Authorization: `Bearer ${sessionStorage.getItem('user')}`
        }
    });
});

function stopThink() {

    clearTimeout(debounceId);
    clearInterval(typingId);
    clearTimeout(resetId);

    requestId++;
    ai_category.innerText = 'AI Response';
}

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

description.addEventListener('input', async (e) => {

    const ask = e.target.value.trim();

    stopThink();

    const currentRequest = requestId;

    if(!ask) {
        return ;
    }

    let dots = 0;

    ai_category.innerText = 'thinking';

    typingId = setInterval(() => {

        dots = (dots + 1) % 4;
        ai_category.innerText = 'thinking' + '.'.repeat(dots);

    }, 400);

    debounceId = setTimeout(async () => {

        try {
            const resp = await fetch('/ai', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ ask: ask + `With Budget of ${expense.value || 0}` })
            });

            if(!resp.ok) {
                throw new Error('AI request failed');
            }

            const data = await resp.json();

            if(currentRequest !== requestId) return;

            clearInterval(typingId);

            ai_category.innerText = data.data?.answer || 'Other';

            resetId = setTimeout(() => {

                if(currentRequest !== requestId) return;

                stopThink();

            },10000);

        } catch(error) {
            if(currentRequest !== requestId) return;
            
            stopThink();
        }

    }, 1000);
});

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
           window.location.href = host;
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
        ul.innerHTML = '<li>No expenses found!</li>';
    }

    currentExpenses.forEach(item => {

        const {
            category,
            expense,
            expenseId,
            expense_disc
        } = item;

        const li = createList();

        li.innerHTML = `
            <p id="${expenseId}">
                <span class="${category}">${category}</span> -
                <span>${expense_disc}</span> -
                <span>₹${expense}</span>
            </p>
        `;

        li.append(
            addBtn('delete-bookmark'),
            addBtn('edit-bookmark')
        );

        ul.append(li);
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
        ul.innerHTML = '';
        usersList.innerHTML = '';

        const token = sessionStorage.getItem('user');

        if (!token) {
           window.location.href = '/';
           return;
        }

        const resp = await axios.get(`${host}/${end_point}`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const response = await axios.get(`${host}/auth/users`);
        const users = response.data?.data;

        for(let user of users) {

            const li = createList();
            li.classList.add('user-item');

            const {
                name,
                totalExpense
            } = user;

            const avatar = document.createElement('div');
            avatar.classList.add('user-avatar');
            avatar.textContent = name.charAt(0).toUpperCase();

            const details = document.createElement('div');
            details.classList.add('user-details');

            const username = document.createElement('p');
            username.classList.add('user-name');
            username.textContent = name;

            const total = document.createElement('p');
            total.classList.add('user-total');
            total.textContent =
                `Total: ₹${Number(totalExpense).toLocaleString('en-IN')}`;

            details.append(name, total);

            li.append(avatar, details);
            usersList.append(li);
        }

        // Store all expenses received from backend
        const { expenses: expense, premium_user } = resp.data?.data;
        premium_Id = premium_user;
        expenses = expense || [];

        if(!premium_user) {
            downloadBtn.style.display = 'none';
            reportSection.style.display = 'none';
            premium.style.display = 'block';
        }
        else {
            downloadBtn.style.display = 'block';
            reportSection.style.display = 'block';
            premium.style.display = 'none';
        }

        // Render current page
        displayExpenses(getRecordsPerPage());

    } catch(error) {
        console.log(error);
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
        if(event.target.classList.contains('edit-bookmark')) {
            let parentId = event.target.parentElement.querySelector('p').id;
            const token = sessionStorage.getItem('user');

            if(!token || !parentId) {
                alert('Please Sign In then try...');
                window.location.href = '/';
                return ;
            }

            const isEdit = document.getElementsByClassName('edit-bookmark');

            const resp = await axios.get(`${host}/expense/${parentId}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            for(let edit of isEdit) {
                edit.disabled = true;
            }

            const {
                category: categoree,
                expense: expens,
                expenseId,
                expense_disc,
            } = resp.data.data;

            expense.value = expens;
            description.value = expense_disc;
            category.value = categoree;

            id = expenseId;

            submit.textContent= 'Update';

            await loadContent();
        }

        if(event.target.classList.contains('delete-bookmark')) {
            let parentId = event.target.parentElement.querySelector('p').id;
            const token = sessionStorage.getItem('user');

            if(!token || !parentId) {
                alert('Please Sign In then try...');
                window.location.href = '/';
                return ;
            }

            await axios.delete(`${host}/expense/${parentId}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            await loadContent();
        }

    } catch(error) {
        console.log('error comes: ');
    }
});
