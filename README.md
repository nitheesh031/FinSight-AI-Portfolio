# FinSight AI

### Intelligent Personal Finance Management and Expense Prediction System

FinSight AI is a full-stack personal finance management
application that helps users track income, manage expenses,
analyse spending patterns, and predict future expenses
using machine learning.

The application combines a responsive financial dashboard,
REST APIs, MySQL database integration, JWT authentication,
and Linear Regression-based expense forecasting.

## Key Features

- User registration and login
- JWT-based authentication
- Argon2id password hashing
- User-specific financial data
- Add, view, edit, and delete transactions
- Income, expense, and balance tracking
- Category-wise expense analytics
- Monthly income and expense trends
- Sample expense prediction
- Personalised expense forecasting
- Machine learning model evaluation
- MAE and RMSE performance metrics
- Financial insights and savings analysis
- Responsive dashboard design
- Session management and logout

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Python, FastAPI |
| Database | MySQL |
| Database Integration | SQLAlchemy, PyMySQL |
| Data Analysis | Pandas, NumPy |
| Machine Learning | Scikit-learn |
| Algorithm | Linear Regression |
| Model Serialization | Joblib |
| Data Visualization | Chart.js |
| Authentication | JWT, PyJWT |
| Password Security | Argon2id |
| Environment Configuration | python-dotenv |
| Version Control | Git, GitHub |
| Development Tools | VS Code, MySQL Workbench |

## System Architecture

```mermaid
flowchart TD
    A[User] --> B[Frontend Dashboard]
    B --> C[FastAPI REST API]
    C --> D[JWT Authentication]
    D --> E[MySQL Database]
    D --> F[Machine Learning Engine]
    E --> F
    E --> G[Financial Analytics]
    F --> B
    G --> B
```

## Project Structure

```text
FinSight-AI/
|
|-- backend/
|   |-- .env.example
|   |-- main.py
|   |-- database.py
|   |-- auth.py
|   |-- login.py
|   |-- registration.py
|   |-- security.py
|   |-- reset_password.py
|   |-- analytics.py
|   |-- trends.py
|   |-- insights.py
|   |-- prediction.py
|   |-- dynamic_prediction.py
|   |-- evaluate_model.py
|
|-- datasets/
|   |-- expenses.csv
|
|-- frontend/
|   |-- index.html
|   |-- style.css
|   |-- script.js
|   |-- login.html
|   |-- register.html
|   |-- auth.css
|   |-- auth.js
|
|-- ml_models/
|   |-- train_model.py
|   |-- expense_model.pkl (generated)
|
|-- .gitignore
|-- requirements.txt
|-- schema.sql
|-- README.md
```

## Database Design

The application uses three MySQL tables:

- users
- categories
- transactions

Each transaction and category belongs to a user.

```mermaid
erDiagram
    USERS ||--o{ TRANSACTIONS : owns
    USERS ||--o{ CATEGORIES : owns

    USERS {
        int user_id PK
        varchar full_name
        varchar email UK
        varchar password
        timestamp created_at
    }

    CATEGORIES {
        int category_id PK
        int user_id FK
        varchar category_name
        enum category_type
    }

    TRANSACTIONS {
        int transaction_id PK
        int user_id FK
        decimal amount
        enum transaction_type
        varchar category
        varchar description
        date transaction_date
        timestamp created_at
    }
```

## Machine Learning

FinSight AI uses Linear Regression to estimate future
expenses based on historical spending patterns.

### Sample Expense Prediction

The demonstration model is trained using 12 monthly
expense records from the bundled sample dataset.

| Parameter | Details |
|---|---|
| Algorithm | Linear Regression |
| Training Records | 12 |
| Input Feature | Month |
| Target Variable | Expense |
| Sample Forecast | INR 12,081.82 |
| Model Storage | Joblib |

The sample prediction is a demonstration result and
does not represent guaranteed real-world accuracy.

### Personalised Expense Prediction

The personalised prediction module uses the authenticated
user's historical transaction data.

It requires at least six consecutive completed months
of financial history.

The current incomplete month is excluded from training.

If sufficient data is unavailable, the application
displays an insufficient-data message.

### Model Evaluation

The application evaluates personalised forecasts using
walk-forward validation and the following metrics:

- Mean Absolute Error (MAE)
- Root Mean Squared Error (RMSE)

Actual and predicted expenses are displayed through
comparison charts.

Forecast reliability depends on the quality, quantity,
and consistency of the historical data.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Backend health check |
| POST | /register | Register a new user |
| POST | /login | User authentication |
| GET | /me | Authenticated user profile |
| GET | /transactions | View transactions |
| POST | /transactions | Add a transaction |
| PUT | /transactions/{id} | Update a transaction |
| DELETE | /transactions/{id} | Delete a transaction |
| GET | /summary | Financial summary |
| GET | /analytics | Expense analytics |
| GET | /trends | Monthly financial trends |
| GET | /insights | Financial insights |
| GET | /predict | Sample expense prediction |
| GET | /dynamic-predict | Personalised prediction |
| GET | /evaluate | Model evaluation |

Financial endpoints require a valid JWT access token.

## Security Features

- Argon2id password hashing
- JWT access tokens with 30-minute expiration
- Protected financial API endpoints
- User-specific transaction access
- Parameterized SQL queries
- Duplicate email prevention
- Password validation
- Environment-based credential management
- Unauthorized access rejection
- Client-side session cleanup during logout
- Safe rendering of user-provided text

Sensitive configuration files and virtual environments
are excluded from version control.

This project is designed for local portfolio demonstration
and has not undergone a production security audit.

## Installation and Setup

### Prerequisites

- Python 3.13 (developed using Python 3.13.15)
- MySQL 8.0 or later
- Git
- A modern web browser

### 1. Download the Project

Clone or download the repository from GitHub and open
the FinSight-AI folder in VS Code.

### 2. Create a Virtual Environment

From the project root, run:

```powershell
python -m venv venv
```

### 3. Install Dependencies

```powershell
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

### 4. Configure MySQL

Open MySQL Workbench and execute the provided schema.sql
file to create the database and required tables.

Use a dedicated MySQL account with the necessary
database permissions where possible.

### 5. Configure Environment Variables

For a fresh installation, copy the example file:

```powershell
Copy-Item backend/.env.example backend/.env
```

Update backend/.env with your own MySQL credentials.

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=finsight_ai
JWT_SECRET_KEY=
```

Generate a unique JWT secret and save it directly
to the environment file:

```powershell
.\venv\Scripts\python.exe -c "from dotenv import set_key; import secrets; set_key('backend/.env', 'JWT_SECRET_KEY', secrets.token_hex(32))"
```

Never commit the actual .env file to GitHub.

### 6. Train the Machine Learning Model

From the project root:

```powershell
.\venv\Scripts\python.exe ml_models/train_model.py
```

This generates the expense_model.pkl file locally.

Only load trusted model files. Joblib model files
from unknown sources can be unsafe.

### 7. Start the Backend

```powershell
cd backend
..\venv\Scripts\python.exe -m uvicorn main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

Swagger API Documentation:

```text
http://127.0.0.1:8000/docs
```

### 8. Start the Frontend

Open another terminal in the project root.

```powershell
.\venv\Scripts\python.exe -m http.server 5500 --bind 127.0.0.1 --directory frontend
```

Open the application:

```text
http://127.0.0.1:5500/login.html
```

### 9. Use the Application

1. Create a new user account.
2. Sign in using your credentials.
3. Add income and expense transactions.
4. Explore financial analytics and monthly trends.
5. View expense predictions and financial insights.

## Testing

The following functionality has been manually tested:

- User registration and login
- Duplicate email rejection
- Password length validation
- Password confirmation validation
- Password hashing and verification
- Missing and invalid JWT rejection
- Transaction creation, editing, and deletion
- Cross-user transaction access prevention
- User-specific financial data isolation
- Logout and dashboard session protection
- Database connectivity
- Machine learning model training and reproduction

## Current Limitations

- The sample ML dataset contains only 12 records.
- Forecast accuracy depends on historical data.
- Personalised predictions require sufficient monthly history.
- Authentication tokens are stored in sessionStorage.
- Logout removes the browser token but does not
  immediately revoke the token on the server.
- The application is configured for local development.

## Future Enhancements

- Budget planning and spending limits
- Automated financial reports
- Transaction CSV import and export
- Advanced forecasting algorithms
- Savings goals and spending alerts
- Improved automated testing
- HTTPS and API rate limiting
- Improved token storage and server-side revocation
- Cloud deployment

## Learning Outcomes

This project demonstrates practical experience in:

- Full-stack web application development
- REST API design and integration
- Relational database design
- SQL queries and database operations
- Authentication and authorization
- Secure password management
- Data analysis and visualization
- Machine learning model development
- Time-series forecasting and evaluation
- Git version control
- Software testing and debugging

## Project Status

Functional full-stack portfolio project developed and
manually tested in a local development environment.

FinSight AI is intended for educational and portfolio
purposes, not professional financial advice.

---

**FinSight AI — Track. Analyse. Predict.**