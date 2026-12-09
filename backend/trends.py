
from sqlalchemy import text
from database import engine


# Individual User Monthly Financial Trends
def get_monthly_trends(user_id: int):

    query = text("""
        SELECT
            DATE_FORMAT(transaction_date, '%Y-%m') AS month,

            SUM(
                CASE
                    WHEN transaction_type = 'income'
                    THEN amount
                    ELSE 0
                END
            ) AS income,

            SUM(
                CASE
                    WHEN transaction_type = 'expense'
                    THEN amount
                    ELSE 0
                END
            ) AS expenses

        FROM transactions

        WHERE user_id = :user_id

        GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')

        ORDER BY month
    """)

    with engine.connect() as connection:

        results = connection.execute(
            query,
            {"user_id": user_id}
        ).mappings().all()

    monthly_data = []

    for row in results:

        income = float(row["income"] or 0)

        expenses = float(row["expenses"] or 0)

        monthly_data.append({
            "month": row["month"],
            "income": income,
            "expenses": expenses,
            "balance": round(income - expenses, 2)
        })

    return {
        "total_months": len(monthly_data),
        "monthly_trends": monthly_data,
        "status": "Analysis successful"
    }
