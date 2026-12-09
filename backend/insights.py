
from sqlalchemy import text
from database import engine


# Generate Individual User Financial Insights
def generate_insights(user_id: int):

    with engine.connect() as connection:

        result = connection.execute(
            text("""
                SELECT
                    COALESCE(SUM(CASE
                        WHEN transaction_type = 'income'
                        THEN amount ELSE 0
                    END), 0) AS total_income,

                    COALESCE(SUM(CASE
                        WHEN transaction_type = 'expense'
                        THEN amount ELSE 0
                    END), 0) AS total_expenses

                FROM transactions
                WHERE user_id = :user_id
            """),
            {"user_id": user_id}
        )

        summary = dict(result.mappings().one())

    income = float(summary["total_income"])

    expenses = float(summary["total_expenses"])

    balance = income - expenses

    # Calculate financial ratios
    if income > 0:

        savings_rate = round(
            (balance / income) * 100, 2
        )

        expense_ratio = round(
            (expenses / income) * 100, 2
        )

    else:

        savings_rate = None

        expense_ratio = None

    # Generate financial recommendations
    if income == 0 and expenses == 0:

        status = "No Data"

        recommendation = (
            "Add income and expense transactions "
            "to receive financial insights."
        )

    elif income == 0:

        status = "No Income Recorded"

        recommendation = (
            "Track your income to calculate "
            "your savings rate."
        )

    elif expenses > income:

        status = "Overspending"

        recommendation = (
            "Your expenses exceed your income. "
            "Review unnecessary expenses and create a budget."
        )

    elif savings_rate >= 50:

        status = "Excellent"

        recommendation = (
            "Your recorded savings rate is high. "
            "Consider maintaining an emergency fund."
        )

    elif savings_rate >= 20:

        status = "Good"

        recommendation = (
            "Your recorded savings rate is good. "
            "Continue tracking your expenses."
        )

    else:

        status = "Needs Improvement"

        recommendation = (
            "Review your spending habits and "
            "try to improve your savings rate."
        )

    return {
        "total_income": income,
        "total_expenses": expenses,
        "balance": balance,
        "savings_rate": savings_rate,
        "expense_ratio": expense_ratio,
        "financial_status": status,
        "recommendation": recommendation
    }
