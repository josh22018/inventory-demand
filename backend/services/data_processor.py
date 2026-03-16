import pandas as pd
import io
from typing import Dict, Any


def parse_sales_csv(content: bytes) -> pd.DataFrame:
    df = pd.read_csv(io.BytesIO(content))
    df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values("date")
    return df


def parse_stock_csv(content: bytes) -> pd.DataFrame:
    df = pd.read_csv(io.BytesIO(content))
    df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")
    return df


def exponential_smoothing_forecast(series: pd.Series, periods: int = 7, alpha: float = 0.3) -> float:
    if len(series) == 0:
        return 0.0
    smoothed = float(series.iloc[0])
    for value in series.iloc[1:]:
        smoothed = alpha * float(value) + (1 - alpha) * smoothed
    return round(smoothed * periods, 2)


def compute_trend(series: pd.Series) -> str:
    if len(series) < 2:
        return "stable"
    first_half = series.iloc[: len(series) // 2].mean()
    second_half = series.iloc[len(series) // 2 :].mean()
    if first_half == 0:
        return "stable"
    change = (second_half - first_half) / first_half
    if change > 0.05:
        return "up"
    elif change < -0.05:
        return "down"
    return "stable"


def process_data(sales_content: bytes, stock_content: bytes) -> Dict[str, Any]:
    sales_df = parse_sales_csv(sales_content)
    stock_df = parse_stock_csv(stock_content)

    results = []

    for _, stock_row in stock_df.iterrows():
        product_id = str(stock_row["product_id"])
        product_name = str(stock_row["product_name"])
        current_stock = float(stock_row["current_stock"])
        reorder_point = float(stock_row["reorder_point"])

        product_sales = sales_df[sales_df["product_id"].astype(str) == product_id].copy()
        product_sales = product_sales.sort_values("date")

        daily_sales = (
            product_sales.groupby("date")["units_sold"].sum().reset_index()
            if not product_sales.empty
            else pd.DataFrame(columns=["date", "units_sold"])
        )

        units_series = daily_sales["units_sold"] if not daily_sales.empty else pd.Series([0])

        avg_7d = float(units_series.tail(7).mean()) if len(units_series) >= 7 else float(units_series.mean())
        avg_30d = float(units_series.tail(30).mean()) if len(units_series) >= 30 else float(units_series.mean())
        forecast_7d = exponential_smoothing_forecast(units_series.tail(30))
        trend = compute_trend(units_series)

        days_of_stock = current_stock / avg_7d if avg_7d > 0 else float("inf")
        if days_of_stock <= 7 or current_stock <= reorder_point:
            urgency = "Critical"
            restock_qty = max(int(forecast_7d * 2 - current_stock), int(reorder_point * 2))
        elif days_of_stock <= 14:
            urgency = "Warning"
            restock_qty = max(int(forecast_7d - current_stock + reorder_point), 0)
        else:
            urgency = "OK"
            restock_qty = 0

        historical = [
            {"date": row["date"].strftime("%Y-%m-%d"), "units_sold": int(row["units_sold"])}
            for _, row in daily_sales.iterrows()
        ]

        results.append(
            {
                "product_id": product_id,
                "name": product_name,
                "current_stock": current_stock,
                "avg_daily_sales_7d": round(avg_7d, 2),
                "avg_daily_sales_30d": round(avg_30d, 2),
                "forecast_7d": forecast_7d,
                "restock_qty": restock_qty,
                "urgency": urgency,
                "trend": trend,
                "historical_sales": historical,
                "reorder_point": reorder_point,
            }
        )

    return results
