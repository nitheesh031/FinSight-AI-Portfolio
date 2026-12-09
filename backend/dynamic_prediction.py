
from datetime import date
import pandas as pd
from sklearn.linear_model import LinearRegression
from trends import get_monthly_trends


# Minimum required historical months
MIN_MONTHS = 6


# Convert month into continuous numerical value
def month_index(month):

    year, month_number = map(int, month.split("-"))

    return year * 12 + month_number - 1


# Individual User Dynamic Expense Prediction
def generate_dynamic_prediction(user_id: int):

    today = date.today()

    current_month = today.strftime("%Y-%m")

    current_index = month_index(current_month)

    # Next calendar month
    next_index = current_index + 1

    next_year, next_month = divmod(next_index, 12)

    prediction_month = f"{next_year}-{next_month + 1:02d}"

    # Get individual user monthly data from MySQL
    data = get_monthly_trends(user_id)

    monthly_data = data["monthly_trends"]

    # Exclude current incomplete month
    completed_months = {
        month_index(item["month"]): item
        for item in monthly_data
        if item["month"] < current_month
    }

    # Collect recent consecutive recorded months
    history = []

    previous_month = current_index - 1

    while previous_month in completed_months:

        history.append(
            completed_months[previous_month]
        )

        previous_month -= 1

    history.reverse()

    # Check whether sufficient data is available
    if len(history) < MIN_MONTHS:

        return {
            "predicted_expense": None,
            "algorithm": "Linear Regression",
            "prediction_month": prediction_month,
            "data_source": "MySQL Database",
            "available_months": len(history),
            "required_months": MIN_MONTHS,
            "status": "Insufficient data",
            "message": (
                "At least 6 consecutive completed months "
                "of recorded transactions are required."
            )
        }

    # Prepare individual user training dataset
    X = pd.DataFrame({
        "month": [
            month_index(item["month"])
            for item in history
        ]
    })

    y = [
        float(item["expenses"])
        for item in history
    ]

    # Create and train individual user model
    model = LinearRegression()

    model.fit(X, y)

    # Predict next month expense
    future_data = pd.DataFrame({
        "month": [next_index]
    })

    prediction = model.predict(future_data)

    # Prevent negative expense prediction
    predicted_amount = max(
        0,
        round(float(prediction[0]), 2)
    )

    return {
        "predicted_expense": predicted_amount,
        "algorithm": "Linear Regression",
        "prediction_month": prediction_month,
        "data_source": "MySQL Database",
        "available_months": len(history),
        "required_months": MIN_MONTHS,
        "status": "Prediction successful",
        "message": (
            "Expense estimated using recorded "
            "historical monthly transactions."
        )
    }
