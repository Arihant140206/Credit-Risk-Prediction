from flask import Flask, render_template, request, jsonify
import joblib
import pandas as pd

app = Flask(__name__)

model = joblib.load("models/credit_risk_model.pkl")
scaler = joblib.load("models/scaler.pkl")


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/predict", methods=["POST"])
def predict():

    data = request.get_json()

    features = [[
        data["credit_utilization"],
        data["age"],
        data["late30"],
        data["debt_ratio"],
        data["monthly_income"],
        data["open_loans"],
        data["late90"],
        data["real_estate"],
        data["late60"],
        data["dependents"]
    ]]

    df = pd.DataFrame(features)

    scaled = scaler.transform(df)

    prediction = int(model.predict(scaled)[0])

    probability = float(model.predict_proba(scaled)[0][1])

    return jsonify({
        "prediction": prediction,
        "probability": round(probability * 100, 2)
    })


if __name__ == "__main__":
    app.run(debug=True)