
import pandas as pd
import joblib
from pathlib import Path


# Project folder path
BASE_DIR = Path(__file__).resolve().parent.parent


# Trained model path
MODEL_PATH = BASE_DIR / "ml_models" / "expense_model.pkl"


# Load trained ML model
model = joblib.load(MODEL_PATH)


# Expense prediction function
def predict_expense(month: int = 13):

    input_data = pd.DataFrame({
        "month": [month]
    })

    prediction = model.predict(input_data)

    return round(float(prediction[0]), 2)
