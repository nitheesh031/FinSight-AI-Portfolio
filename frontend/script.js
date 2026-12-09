const API_URL = "http://127.0.0.1:8000";

let financeChart;
let categoryChart;
let monthlyTrendsChart;
let evaluationChart;

let editingId = null;
let sessionEnding = false;

const form = document.getElementById("transaction-form");
const submitButton = form.querySelector("button");

const categoryColors = [
    "#8b5cf6",
    "#38bdf8",
    "#22c55e",
    "#f59e0b",
    "#ef4444",
    "#ec4899",
    "#14b8a6",
    "#6366f1",
    "#f97316",
    "#84cc16"
];


// ==========================================
// JWT AUTHENTICATION
// ==========================================

function endSession() {

    if (sessionEnding) return;

    sessionEnding = true;

    sessionStorage.removeItem("access_token");

    document.body.style.visibility = "hidden";

    window.location.replace("login.html");

}


async function apiFetch(endpoint, options = {}) {

    const token = sessionStorage.getItem("access_token");

    if (sessionEnding || !token) {

        endSession();

        throw new Error("Authentication required.");

    }

    const headers = new Headers(options.headers || {});

    headers.set("Authorization", `Bearer ${token}`);

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            ...options,
            headers,
            cache: "no-store"
        }
    );

    if (response.status === 401) {

        endSession();

        throw new Error(
            "Session expired. Please sign in again."
        );

    }

    return response;

}


// ==========================================
// COMMON HELPER FUNCTIONS
// ==========================================

function setText(id, value) {

    document.getElementById(id).textContent = value;

}


async function fetchData(endpoint) {

    const response = await apiFetch(endpoint);

    if (!response.ok) {

        throw new Error(`Unable to load ${endpoint}`);

    }

    return await response.json();

}


function formatMoney(amount) {

    if (amount === null || amount === undefined) {

        return "N/A";

    }

    return "₹" + Number(amount).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });

}


function formatPercentage(value) {

    if (value === null || value === undefined) {

        return "N/A";

    }

    return Number(value).toFixed(2) + "%";

}


function formatMonth(month, short = false) {

    const [year, monthNumber] =
        month.split("-").map(Number);

    const date = new Date(
        year,
        monthNumber - 1,
        1
    );

    return date.toLocaleDateString("en-IN", {
        month: short ? "short" : "long",
        year: "numeric"
    });

}


function updateProgressBar(id, value) {

    const progressBar = document.getElementById(id);

    const percentage = Math.max(
        0,
        Math.min(100, Number(value) || 0)
    );

    progressBar.style.width = percentage + "%";

}


function appendTableRow(table, values) {

    const row = document.createElement("tr");

    values.forEach(value => {

        const cell = document.createElement("td");

        cell.textContent = value ?? "";

        row.appendChild(cell);

    });

    table.appendChild(row);

    return row;

}


// ==========================================
// FINANCIAL SUMMARY
// ==========================================

async function loadSummary() {

    const data = await fetchData("/summary");

    setText("total-income", formatMoney(data.total_income));

    setText("total-expenses", formatMoney(data.total_expenses));

    setText("balance", formatMoney(data.balance));

    updateChart(data.total_income, data.total_expenses);

}


// ==========================================
// SAMPLE AI EXPENSE PREDICTION
// ==========================================

async function loadPrediction() {

    try {

        const data = await fetchData("/predict");

        setText(
            "predicted-expense",
            formatMoney(data.predicted_expense)
        );

        setText(
            "prediction-algorithm",
            data.algorithm
        );

    } catch (error) {

        if (sessionEnding) return;

        console.error("Sample prediction error:", error);

        setText("predicted-expense", "Prediction unavailable");

        setText("prediction-algorithm", "Unavailable");

    }

}


// ==========================================
// PERSONALISED EXPENSE PREDICTION
// ==========================================

async function loadDynamicPrediction() {

    const statusElement =
        document.getElementById("dynamic-status");

    try {

        const data = await fetchData("/dynamic-predict");

        setText(
            "dynamic-prediction-month",
            formatMonth(data.prediction_month)
        );

        setText("dynamic-algorithm", data.algorithm);

        setText("dynamic-data-source", data.data_source);

        setText(
            "available-months",
            `${data.available_months} / ${data.required_months} months`
        );

        const progress = data.required_months > 0
            ? (data.available_months / data.required_months) * 100
            : 0;

        updateProgressBar("dynamic-progress", progress);

        statusElement.className = "";

        setText("dynamic-status", data.status);

        setText("dynamic-message", data.message);


        if (
            data.status === "Prediction successful" &&
            data.predicted_expense !== null &&
            data.predicted_expense !== undefined
        ) {

            setText(
                "dynamic-predicted-expense",
                formatMoney(data.predicted_expense)
            );

            statusElement.classList.add("prediction-success");

        } else if (data.status === "Insufficient data") {

            setText(
                "dynamic-predicted-expense",
                "Not enough data"
            );

            statusElement.classList.add("prediction-warning");

        } else {

            setText(
                "dynamic-predicted-expense",
                "Unavailable"
            );

            statusElement.classList.add("prediction-error");

        }

    } catch (error) {

        if (sessionEnding) return;

        console.error("Dynamic prediction error:", error);

        setText("dynamic-prediction-month", "Unavailable");

        setText("dynamic-predicted-expense", "Unavailable");

        setText("dynamic-algorithm", "Unavailable");

        setText("dynamic-data-source", "Unavailable");

        setText("dynamic-status", "Unable to load");

        setText(
            "dynamic-message",
            "Unable to connect to the prediction API."
        );

        setText("available-months", "N/A");

        statusElement.className = "prediction-error";

        updateProgressBar("dynamic-progress", 0);

    }

}


// ==========================================
// MACHINE LEARNING MODEL EVALUATION
// ==========================================

async function loadEvaluation() {

    const table = document.getElementById("evaluation-table");

    try {

        const data = await fetchData("/evaluate");

        table.innerHTML = "";


        if (data.status === "Insufficient data") {

            setText("mae-value", "N/A");

            setText("rmse-value", "N/A");

            setText("evaluation-months", data.available_months);

            setText("tested-months", "0");

            setText("evaluation-method", "Not evaluated");

            setText("forecast-horizon", "N/A");

            setText("evaluation-message", data.message);

            if (evaluationChart) {

                evaluationChart.destroy();

                evaluationChart = null;

            }

            return;

        }


        if (data.status !== "Evaluation successful") {

            throw new Error("Model evaluation unavailable");

        }


        setText("mae-value", formatMoney(data.MAE));

        setText("rmse-value", formatMoney(data.RMSE));

        setText(
            "evaluation-months",
            data.total_historical_months
        );

        setText("tested-months", data.tested_months);

        setText("evaluation-method", data.evaluation_method);

        setText(
            "forecast-horizon",
            `${data.forecast_horizon_months} months`
        );


        data.evaluation_results.forEach(result => {

            appendTableRow(table, [

                formatMonth(result.month),

                formatMoney(result.actual_expense),

                formatMoney(result.predicted_expense),

                formatMoney(result.absolute_error)

            ]);

        });


        if (typeof Chart === "undefined") {

            setText(
                "evaluation-message",
                "Chart library unavailable. Evaluation results are displayed in the table."
            );

        } else {

            setText(
                "evaluation-message",
                `Model evaluated on ${data.tested_months} historical months using walk-forward validation.`
            );

        }

        updateEvaluationChart(data.evaluation_results);

    } catch (error) {

        if (sessionEnding) return;

        console.error("Model evaluation error:", error);

        setText("mae-value", "N/A");

        setText("rmse-value", "N/A");

        setText("evaluation-months", "N/A");

        setText("tested-months", "N/A");

        setText("evaluation-method", "Unavailable");

        setText("forecast-horizon", "N/A");

        setText(
            "evaluation-message",
            "Unable to load model evaluation results."
        );

        table.innerHTML = "";

        if (evaluationChart) {

            evaluationChart.destroy();

            evaluationChart = null;

        }

    }

}


// ==========================================
// COMMON BAR CHART OPTIONS
// ==========================================

function getBarChartOptions() {

    return {

        responsive: true,

        maintainAspectRatio: false,

        interaction: {
            mode: "index",
            intersect: false
        },

        plugins: {

            legend: {

                position: "top",

                labels: {
                    color: "#f1f5f9",
                    padding: 20
                }

            },

            tooltip: {

                callbacks: {

                    label: function(context) {

                        return context.dataset.label +
                            ": " +
                            formatMoney(context.parsed.y);

                    }

                }

            }

        },

        scales: {

            x: {

                ticks: {
                    color: "#94a3b8"
                },

                grid: {
                    display: false
                }

            },

            y: {

                beginAtZero: true,

                ticks: {

                    color: "#94a3b8",

                    callback: function(value) {

                        return formatMoney(value);

                    }

                },

                grid: {
                    color: "#334155"
                }

            }

        }

    };

}


// ==========================================
// ACTUAL VS PREDICTED EXPENSE CHART
// ==========================================

function updateEvaluationChart(results) {

    if (evaluationChart) {

        evaluationChart.destroy();

        evaluationChart = null;

    }

    if (typeof Chart === "undefined") return;

    if (results.length === 0) return;

    const ctx = document.getElementById("evaluation-chart");

    const labels = results.map(
        item => formatMonth(item.month, true)
    );

    const actualData = results.map(
        item => Number(item.actual_expense)
    );

    const predictedData = results.map(
        item => Number(item.predicted_expense)
    );

    evaluationChart = new Chart(ctx, {

        type: "bar",

        data: {

            labels: labels,

            datasets: [

                {
                    label: "Actual Expense",
                    data: actualData,
                    backgroundColor: "#38bdf8",
                    borderRadius: 8,
                    maxBarThickness: 90
                },

                {
                    label: "Predicted Expense",
                    data: predictedData,
                    backgroundColor: "#a78bfa",
                    borderRadius: 8,
                    maxBarThickness: 90
                }

            ]

        },

        options: getBarChartOptions()

    });

}


// ==========================================
// SMART FINANCIAL INSIGHTS
// ==========================================

async function loadInsights() {

    const statusElement =
        document.getElementById("financial-status");

    try {

        const data = await fetchData("/insights");

        setText(
            "savings-rate",
            formatPercentage(data.savings_rate)
        );

        setText(
            "expense-ratio",
            formatPercentage(data.expense_ratio)
        );

        updateProgressBar(
            "savings-progress",
            data.savings_rate
        );

        updateProgressBar(
            "expense-progress",
            data.expense_ratio
        );

        setText(
            "financial-status",
            data.financial_status
        );

        const statusClasses = {

            "Excellent": "status-excellent",

            "Good": "status-good",

            "Needs Improvement": "status-warning",

            "Overspending": "status-danger"

        };

        statusElement.className =
            statusClasses[data.financial_status]
            || "status-neutral";

        setText(
            "financial-recommendation",
            data.recommendation
        );

    } catch (error) {

        if (sessionEnding) return;

        console.error("Insights error:", error);

        setText("savings-rate", "N/A");

        setText("expense-ratio", "N/A");

        setText("financial-status", "Unavailable");

        statusElement.className = "status-neutral";

        setText(
            "financial-recommendation",
            "Unable to load financial insights."
        );

        updateProgressBar("savings-progress", 0);

        updateProgressBar("expense-progress", 0);

    }

}


// ==========================================
// CATEGORY-WISE EXPENSE ANALYSIS
// ==========================================

async function loadAnalytics() {

    const categoryList =
        document.getElementById("category-list");

    try {

        const data = await fetchData("/analytics");

        setText(
            "analytics-total-expenses",
            formatMoney(data.total_expenses)
        );

        setText("total-categories", data.total_categories);

        categoryList.innerHTML = "";


        data.categories.forEach((category, index) => {

            const color =
                categoryColors[index % categoryColors.length];

            const item = document.createElement("div");

            item.className = "category-item";

            const colorBox = document.createElement("div");

            colorBox.className = "category-color";

            colorBox.style.backgroundColor = color;

            const info = document.createElement("div");

            info.className = "category-info";

            const name = document.createElement("div");

            name.className = "category-name";

            name.textContent = category.category;

            const amount = document.createElement("div");

            amount.className = "category-amount";

            amount.textContent = formatMoney(category.amount);

            const percentage = document.createElement("div");

            percentage.className = "category-percentage";

            percentage.textContent =
                formatPercentage(category.percentage);

            info.append(name, amount);

            item.append(colorBox, info, percentage);

            categoryList.appendChild(item);

        });


        if (data.categories.length === 0) {

            categoryList.textContent =
                "No expense transactions available.";

        }


        const highest = data.highest_spending_category;

        if (highest) {

            setText("highest-category", highest.category);

            setText(
                "highest-category-amount",
                formatMoney(highest.amount) +
                " — " +
                formatPercentage(highest.percentage)
            );

            updateProgressBar(
                "highest-category-progress",
                highest.percentage
            );

        } else {

            setText("highest-category", "No expenses");

            setText("highest-category-amount", "₹0");

            updateProgressBar("highest-category-progress", 0);

        }

        updateCategoryChart(
            data.categories,
            data.total_expenses
        );

    } catch (error) {

        if (sessionEnding) return;

        console.error("Analytics error:", error);

        setText("analytics-total-expenses", "N/A");

        setText("total-categories", "N/A");

        categoryList.textContent =
            "Unable to load category analysis.";

        setText("highest-category", "Unavailable");

        setText("highest-category-amount", "N/A");

        updateProgressBar("highest-category-progress", 0);

        if (categoryChart) {

            categoryChart.destroy();

            categoryChart = null;

        }

    }

}


// ==========================================
// CATEGORY DOUGHNUT CHART
// ==========================================

function updateCategoryChart(categories, totalExpenses) {

    if (categoryChart) {

        categoryChart.destroy();

        categoryChart = null;

    }

    if (typeof Chart === "undefined") return;

    if (categories.length === 0) return;

    const ctx = document.getElementById("category-chart");

    const labels = categories.map(
        category => category.category
    );

    const amounts = categories.map(
        category => Number(category.amount)
    );

    const colors = categories.map(
        (_, index) =>
            categoryColors[index % categoryColors.length]
    );


    const centerText = {

        id: "centerText",

        afterDraw(chart) {

            const { ctx, chartArea } = chart;

            if (!chartArea) return;

            const x =
                (chartArea.left + chartArea.right) / 2;

            const y =
                (chartArea.top + chartArea.bottom) / 2;

            ctx.save();

            ctx.textAlign = "center";

            ctx.textBaseline = "middle";

            ctx.fillStyle = "#94a3b8";

            ctx.font = "13px Segoe UI";

            ctx.fillText("Total Expenses", x, y - 15);

            ctx.fillStyle = "#f1f5f9";

            ctx.font = "bold 22px Segoe UI";

            ctx.fillText(
                formatMoney(totalExpenses),
                x,
                y + 12
            );

            ctx.restore();

        }

    };


    categoryChart = new Chart(ctx, {

        type: "doughnut",

        data: {

            labels: labels,

            datasets: [{

                data: amounts,

                backgroundColor: colors,

                borderWidth: 3,

                borderColor: "#0f172a",

                hoverOffset: 8

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: "70%",

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    callbacks: {

                        label: function(context) {

                            const category =
                                categories[context.dataIndex];

                            return category.category +
                                ": " +
                                formatMoney(category.amount) +
                                " (" +
                                formatPercentage(category.percentage) +
                                ")";

                        }

                    }

                }

            }

        },

        plugins: [centerText]

    });

}


// ==========================================
// MONTHLY FINANCIAL TRENDS
// ==========================================

async function loadTrends() {

    try {

        const data = await fetchData("/trends");

        const monthlyData = data.monthly_trends;

        setText("total-months", data.total_months);


        if (monthlyData.length === 0) {

            setText("latest-month", "No data");

            setText("monthly-income", "₹0");

            setText("monthly-expenses", "₹0");

            setText("monthly-balance", "₹0");

            setText(
                "trends-message",
                "Add transactions to view monthly trends."
            );

            if (monthlyTrendsChart) {

                monthlyTrendsChart.destroy();

                monthlyTrendsChart = null;

            }

            return;

        }


        const latest = monthlyData[monthlyData.length - 1];

        setText("latest-month", formatMonth(latest.month));

        setText("monthly-income", formatMoney(latest.income));

        setText("monthly-expenses", formatMoney(latest.expenses));

        setText("monthly-balance", formatMoney(latest.balance));


        if (typeof Chart === "undefined") {

            setText(
                "trends-message",
                "Chart library unavailable. Monthly totals are displayed above."
            );

        } else {

            setText(
                "trends-message",

                monthlyData.length === 1

                    ? "Showing 1 recorded month. Add transactions from other months to compare trends."

                    : `Comparing income and expenses across ${monthlyData.length} recorded months.`
            );

        }

        updateMonthlyTrendsChart(monthlyData);

    } catch (error) {

        if (sessionEnding) return;

        console.error("Monthly trends error:", error);

        setText("latest-month", "Unavailable");

        setText("monthly-income", "N/A");

        setText("monthly-expenses", "N/A");

        setText("monthly-balance", "N/A");

        setText("total-months", "N/A");

        setText(
            "trends-message",
            "Unable to load monthly financial trends."
        );

        if (monthlyTrendsChart) {

            monthlyTrendsChart.destroy();

            monthlyTrendsChart = null;

        }

    }

}


// ==========================================
// MONTHLY TRENDS CHART
// ==========================================

function updateMonthlyTrendsChart(monthlyData) {

    if (monthlyTrendsChart) {

        monthlyTrendsChart.destroy();

        monthlyTrendsChart = null;

    }

    if (typeof Chart === "undefined") return;

    const ctx =
        document.getElementById("monthly-trends-chart");

    monthlyTrendsChart = new Chart(ctx, {

        type: "bar",

        data: {

            labels: monthlyData.map(
                item => formatMonth(item.month, true)
            ),

            datasets: [

                {

                    label: "Income",

                    data: monthlyData.map(
                        item => Number(item.income)
                    ),

                    backgroundColor: "#22c55e",

                    borderRadius: 8,

                    maxBarThickness: 90

                },

                {

                    label: "Expenses",

                    data: monthlyData.map(
                        item => Number(item.expenses)
                    ),

                    backgroundColor: "#ef4444",

                    borderRadius: 8,

                    maxBarThickness: 90

                }

            ]

        },

        options: getBarChartOptions()

    });

}


// ==========================================
// FINANCIAL OVERVIEW CHART
// ==========================================

function updateChart(income, expenses) {

    if (typeof Chart === "undefined") return;

    const ctx = document.getElementById("finance-chart");

    if (financeChart) {

        financeChart.destroy();

        financeChart = null;

    }

    financeChart = new Chart(ctx, {

        type: "doughnut",

        data: {

            labels: ["Income", "Expenses"],

            datasets: [{

                data: [Number(income), Number(expenses)],

                backgroundColor: ["#22c55e", "#ef4444"],

                borderWidth: 0

            }]

        },

        options: {

            responsive: true,

            plugins: {

                legend: {

                    labels: {
                        color: "#f1f5f9"
                    }

                }

            }

        }

    });

}


// ==========================================
// LOAD TRANSACTION HISTORY
// ==========================================

async function loadTransactions() {

    const transactions = await fetchData("/transactions");

    const table = document.getElementById("transaction-table");

    table.innerHTML = "";


    if (transactions.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 7;

        cell.textContent =
            "No transactions yet. Add your first transaction.";

        row.appendChild(cell);

        table.appendChild(row);

        return;

    }


    transactions.forEach(transaction => {

        const row = appendTableRow(table, [

            transaction.transaction_id,

            formatMoney(transaction.amount),

            transaction.transaction_type,

            transaction.category,

            transaction.description,

            transaction.transaction_date

        ]);

        const actions = document.createElement("td");

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";

        editButton.className = "edit-btn";

        editButton.onclick = () =>
            editTransaction(transaction);


        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.className = "delete-btn";

        deleteButton.onclick = () =>
            deleteTransaction(transaction.transaction_id);


        actions.append(editButton, deleteButton);

        row.appendChild(actions);

    });

}


// ==========================================
// ADD OR UPDATE TRANSACTION
// ==========================================

form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const transaction = {

        amount: Number(
            document.getElementById("amount").value
        ),

        transaction_type:
            document.getElementById("transaction-type").value,

        category:
            document.getElementById("category").value.trim(),

        description:
            document.getElementById("description").value.trim(),

        transaction_date:
            document.getElementById("transaction-date").value

    };


    if (!transaction.category) {

        alert("Please enter a valid category.");

        return;

    }


    const isEditing = editingId !== null;

    const url = isEditing

        ? `/transactions/${editingId}`

        : "/transactions";


    try {

        submitButton.disabled = true;

        const response = await apiFetch(url, {

            method: isEditing ? "PUT" : "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(transaction)

        });


        if (!response.ok) {

            throw new Error("Transaction failed");

        }


        alert(

            isEditing

                ? "Transaction updated successfully!"

                : "Transaction added successfully!"

        );


        form.reset();

        editingId = null;

        submitButton.textContent = "Add Transaction";

        await loadDashboard();

    } catch (error) {

        if (!sessionEnding) {

            alert(error.message);

        }

    } finally {

        submitButton.disabled = false;

    }

});


// ==========================================
// EDIT TRANSACTION
// ==========================================

function editTransaction(transaction) {

    editingId = transaction.transaction_id;

    document.getElementById("amount").value =
        transaction.amount;

    document.getElementById("transaction-type").value =
        transaction.transaction_type;

    document.getElementById("category").value =
        transaction.category;

    document.getElementById("description").value =
        transaction.description ?? "";

    document.getElementById("transaction-date").value =
        transaction.transaction_date;

    submitButton.textContent = "Update Transaction";

    form.scrollIntoView({
        behavior: "smooth"
    });

}


// ==========================================
// DELETE TRANSACTION
// ==========================================

async function deleteTransaction(id) {

    if (!confirm(
        "Are you sure you want to delete this transaction?"
    )) {

        return;

    }


    try {

        const response = await apiFetch(
            `/transactions/${id}`,
            {
                method: "DELETE"
            }
        );


        if (!response.ok) {

            throw new Error("Delete failed");

        }


        if (editingId === id) {

            editingId = null;

            form.reset();

            submitButton.textContent = "Add Transaction";

        }

        alert("Transaction deleted successfully!");

        await loadDashboard();

    } catch (error) {

        if (!sessionEnding) {

            alert(error.message);

        }

    }

}


// ==========================================
// LOAD COMPLETE DASHBOARD
// ==========================================

async function loadDashboard() {

    try {

        await Promise.all([

            loadSummary(),

            loadTransactions(),

            loadPrediction(),

            loadDynamicPrediction(),

            loadEvaluation(),

            loadInsights(),

            loadAnalytics(),

            loadTrends()

        ]);

    } catch (error) {

        if (sessionEnding) return;

        console.error("Dashboard error:", error);

        alert(
            "Unable to load dashboard. Check backend and browser console."
        );

    }

}


// ==========================================
// VERIFY USER AND DISPLAY USER PROFILE
// ==========================================

async function startDashboard() {

    document.body.style.visibility = "hidden";

    const token = sessionStorage.getItem("access_token");

    if (!token) {

        endSession();

        return;

    }


    try {

        // VERIFY CURRENT USER

        const user = await fetchData("/me");

        if (sessionEnding) return;


        // GET LOGGED-IN USER NAME

        const fullName =
            String(user.full_name || "User").trim()
            || "User";


        // DISPLAY PROFILE NAME

        setText("profile-name", fullName);


        // DISPLAY WELCOME MESSAGE

        setText("welcome-name", fullName);


        // GENERATE PROFILE AVATAR INITIALS

        const initials = fullName

            .split(/\s+/)

            .filter(Boolean)

            .slice(0, 2)

            .map(name =>
                Array.from(name)[0].toUpperCase()
            )

            .join("");


        setText(
            "profile-avatar",
            initials || "U"
        );


        // LOGOUT BUTTON FUNCTIONALITY

        const logoutButton =
            document.getElementById("logout-button");

        logoutButton.addEventListener("click", () => {

            const confirmed = confirm(
                "Are you sure you want to logout?"
            );

            if (confirmed) {

                endSession();

            }

        });


        // LOAD USER-SPECIFIC FINANCIAL DATA

        await loadDashboard();


        // DISPLAY DASHBOARD

        if (!sessionEnding) {

            document.body.style.visibility = "";

        }

    } catch (error) {

        if (sessionEnding) return;

        console.error("Session verification error:", error);

        alert(
            "Unable to verify your session. Check the backend and sign in again."
        );

        endSession();

    }

}


// ==========================================
// PREVENT STALE DASHBOARD RESTORATION
// ==========================================

window.addEventListener("pageshow", event => {

    if (event.persisted) {

        document.body.style.visibility = "hidden";

        window.location.reload();

    }

});


// ==========================================
// START FINSIGHT AI DASHBOARD
// ==========================================

startDashboard();