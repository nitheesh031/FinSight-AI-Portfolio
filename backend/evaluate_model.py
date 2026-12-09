
import math
from datetime import date

import pandas as pd

from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.metrics import mean_squared_error

from trends import get_monthly_trends
from dynamic_prediction import month_index


MIN_TRAIN_MONTHS = 3
FORECAST_HORIZON = 2
MIN_MONTHS = 6


# Individual User Machine Learning Model Evaluation
def evaluate_model(user_id: int):

    current_month = date.today().strftime("%Y-%m")

    current_index = month_index(current_month)

    # Get individual user historical data
    data = get_monthly_trends(user_id)

    # Exclude current incomplete month
    completed_months = {
        month_index(item["month"]): item
        for item in data["monthly_trends"]
        if item["month"] < current_month
    }

    # Collect consecutive historical months
    history = []

    previous_month = current_index - 1

    while previous_month in completed_months:

        history.append(
            completed_months[previous_month]
        )

        previous_month -= 1

    history.reverse()

    # Minimum data validation
    if len(history) < MIN_MONTHS:

        return {
            "algorithm": "Linear Regression",
            "evaluation_method": "Walk-forward validation",
            "forecast_horizon_months": FORECAST_HORIZON,
            "total_historical_months": len(history),
            "tested_months": 0,
            "MAE": None,
            "RMSE": None,
            "evaluation_results": [],
            "available_months": len(history),
            "required_months": MIN_MONTHS,
            "status": "Insufficient data",
            "message": (
                "At least 6 consecutive completed "
                "historical months are required."
            )
        }

    actual_values = []
    predicted_values = []
    evaluation_results = []

    # Chronological model evaluation
    for target in range(
        MIN_TRAIN_MONTHS + FORECAST_HORIZON - 1,
        len(history)
    ):

        training_data = history[
            :target - FORECAST_HORIZON + 1
        ]

        X_train = pd.DataFrame({
            "month": [
                month_index(item["month"])
                for item in training_data
            ]
        })

        y_train = [
            float(item["expenses"])
            for item in training_data
        ]

        # Train individual user Linear Regression model
        model = LinearRegression()

        model.fit(X_train, y_train)

        # Test using a later historical month
        test_data = history[target]

        X_test = pd.DataFrame({
            "month": [
                month_index(test_data["month"])
            ]
        })

        actual = float(test_data["expenses"])

        predicted = max(
            0,
            float(model.predict(X_test)[0])
        )

        actual_values.append(actual)

        predicted_values.append(predicted)

        evaluation_results.append({
            "month": test_data["month"],
            "actual_expense": round(actual, 2),
            "predicted_expense": round(predicted, 2),
            "absolute_error": round(
                abs(actual - predicted), 2
            )
        })

    # Calculate evaluation metrics
    mae = mean_absolute_error(
        actual_values,
        predicted_values
    )

    rmse = math.sqrt(
        mean_squared_error(
            actual_values,
            predicted_values
        )
    )

    return {
        "algorithm": "Linear Regression",
        "evaluation_method": "Walk-forward validation",
        "forecast_horizon_months": FORECAST_HORIZON,
        "total_historical_months": len(history),
        "tested_months": len(actual_values),
        "MAE": round(float(mae), 2),
        "RMSE": round(float(rmse), 2),
        "evaluation_results": evaluation_results,
        "status": "Evaluation successful"
    }


# Run evaluation directly for local testing
if __name__ == "__main__":

    import json

    user_id = int(input("Enter User ID for testing: "))

    result = evaluate_model(user_id)

    print("\nFinSight AI - ML Model Evaluation\n")

    print(json.dumps(result, indent=4))
