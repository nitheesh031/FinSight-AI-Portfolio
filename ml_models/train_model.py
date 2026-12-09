
import pandas as pd
from sklearn.linear_model import LinearRegression
import joblib
from pathlib import Path


# Project folder path
BASE_DIR = Path(__file__).resolve().parent.parent


# Load dataset
dataset_path = BASE_DIR / "datasets" / "expenses.csv"

data = pd.read_csv(dataset_path)

print("Dataset loaded successfully!")
print(data)


# Input and output
X = data[["month"]]
y = data["expense"]


# Create Machine Learning model
model = LinearRegression()


# Train the model
model.fit(X, y)

print("\nModel trained successfully!")


# Predict next month expense
next_month = pd.DataFrame({"month": [13]})

prediction = model.predict(next_month)

print(f"\nPredicted next month expense: Rs. {prediction[0]:.2f}")


# Save trained model
model_path = BASE_DIR / "ml_models" / "expense_model.pkl"

joblib.dump(model, model_path)

print("\nModel saved successfully!")
