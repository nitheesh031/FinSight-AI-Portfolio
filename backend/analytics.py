
from sqlalchemy import text
from database import engine


# Individual User Category-wise Expense Analysis
def generate_analytics(user_id: int):

    with engine.connect() as connection:

        result = connection.execute(
            text("""
                SELECT
                    category,
                    SUM(amount) AS total_amount

                FROM transactions

                WHERE user_id = :user_id
                AND transaction_type = 'expense'

                GROUP BY category

                ORDER BY total_amount DESC, category ASC
            """),
            {"user_id": user_id}
        )

        rows = [
            dict(row) for row in result.mappings()
        ]

    # Calculate total expenses
    total_expenses = sum(
        float(row["total_amount"])
        for row in rows
    )

    categories = []

    # Calculate category-wise percentage
    for row in rows:

        amount = float(row["total_amount"])

        percentage = (
            round((amount / total_expenses) * 100, 2)
            if total_expenses > 0
            else 0
        )

        categories.append({
            "category": row["category"],
            "amount": round(amount, 2),
            "percentage": percentage
        })

    # Find highest spending category
    highest_category = (
        categories[0]
        if categories
        else None
    )

    return {
        "total_expenses": round(total_expenses, 2),
        "total_categories": len(categories),
        "categories": categories,
        "highest_spending_category": highest_category,
        "status": "Analysis successful"
    }
