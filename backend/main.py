
from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from sqlalchemy import text
from database import engine

from pydantic import BaseModel, Field
from datetime import date
from decimal import Decimal
from typing import Literal

from prediction import predict_expense
from insights import generate_insights
from analytics import generate_analytics
from trends import get_monthly_trends
from dynamic_prediction import generate_dynamic_prediction
from evaluate_model import evaluate_model

from registration import router as registration_router
from login import router as login_router
from security import router as security_router
from security import get_current_user


app = FastAPI(title="FinSight AI")


# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Prevent sensitive input exposure
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError
):

    return JSONResponse(
        status_code=422,
        content={
            "detail": "Invalid input. Please check the submitted fields."
        }
    )


# Authentication Routers
app.include_router(registration_router)
app.include_router(login_router)
app.include_router(security_router)


# Transaction Model
class Transaction(BaseModel):

    amount: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2
    )

    transaction_type: Literal["income", "expense"]

    category: str

    description: str

    transaction_date: date


# Home API
@app.get("/")
def home():

    return {
        "message": "Welcome to FinSight AI!",
        "status": "Backend is running successfully"
    }


# Protected Get Transactions API
@app.get("/transactions")
def get_transactions(
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    with engine.connect() as connection:

        result = connection.execute(
            text("""
                SELECT * FROM transactions

                WHERE user_id = :user_id

                ORDER BY transaction_date DESC,
                         transaction_id DESC
            """),
            {"user_id": user_id}
        )

        transactions = [
            dict(row) for row in result.mappings()
        ]

    return transactions


# Protected Financial Summary API
@app.get("/summary")
def get_summary(
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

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

    summary["balance"] = (
        summary["total_income"] -
        summary["total_expenses"]
    )

    return summary


# Protected Add Transaction API
@app.post("/transactions", status_code=201)
def add_transaction(
    transaction: Transaction,
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    transaction_data = transaction.model_dump()

    transaction_data["user_id"] = user_id

    with engine.begin() as connection:

        result = connection.execute(
            text("""
                INSERT INTO transactions
                (
                    user_id,
                    amount,
                    transaction_type,
                    category,
                    description,
                    transaction_date
                )

                VALUES
                (
                    :user_id,
                    :amount,
                    :transaction_type,
                    :category,
                    :description,
                    :transaction_date
                )
            """),
            transaction_data
        )

        transaction_id = result.lastrowid

    return {
        "message": "Transaction added successfully!",
        "transaction_id": transaction_id
    }


# Protected Delete Transaction API
@app.delete("/transactions/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    with engine.begin() as connection:

        result = connection.execute(
            text("""
                DELETE FROM transactions

                WHERE transaction_id = :transaction_id
                AND user_id = :user_id
            """),
            {
                "transaction_id": transaction_id,
                "user_id": user_id
            }
        )

        if result.rowcount == 0:

            raise HTTPException(
                status_code=404,
                detail="Transaction not found"
            )

    return {
        "message": "Transaction deleted successfully!",
        "transaction_id": transaction_id
    }


# Protected Update Transaction API
@app.put("/transactions/{transaction_id}")
def update_transaction(
    transaction_id: int,
    transaction: Transaction,
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    transaction_data = transaction.model_dump()

    transaction_data["transaction_id"] = transaction_id

    transaction_data["user_id"] = user_id

    with engine.begin() as connection:

        existing_transaction = connection.execute(
            text("""
                SELECT transaction_id

                FROM transactions

                WHERE transaction_id = :transaction_id
                AND user_id = :user_id

                FOR UPDATE
            """),
            {
                "transaction_id": transaction_id,
                "user_id": user_id
            }
        ).first()

        if existing_transaction is None:

            raise HTTPException(
                status_code=404,
                detail="Transaction not found"
            )

        connection.execute(
            text("""
                UPDATE transactions

                SET amount = :amount,
                    transaction_type = :transaction_type,
                    category = :category,
                    description = :description,
                    transaction_date = :transaction_date

                WHERE transaction_id = :transaction_id
                AND user_id = :user_id
            """),
            transaction_data
        )

    return {
        "message": "Transaction updated successfully!",
        "transaction_id": transaction_id
    }


# Protected Sample Dataset AI Prediction API
@app.get("/predict")
def get_prediction(
    current_user: dict = Depends(get_current_user)
):

    predicted_amount = predict_expense(13)

    return {
        "predicted_expense": predicted_amount,
        "algorithm": "Linear Regression",
        "prediction_month": 13,
        "data_source": "Sample dataset",
        "status": "Prediction successful"
    }


# Protected Individual User Financial Insights API
@app.get("/insights")
def get_insights(
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    return generate_insights(user_id)


# Protected Individual User Category Analysis API
@app.get("/analytics")
def get_analytics(
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    return generate_analytics(user_id)


# Protected Individual User Monthly Trends API
@app.get("/trends")
def monthly_trends(
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    return get_monthly_trends(user_id)


# Protected Individual User ML Prediction API
@app.get("/dynamic-predict")
def dynamic_prediction(
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    return generate_dynamic_prediction(user_id)


# Protected Individual User ML Evaluation API
@app.get("/evaluate")
def get_model_evaluation(
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    return evaluate_model(user_id)
