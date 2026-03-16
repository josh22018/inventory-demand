from pydantic import BaseModel
from datetime import datetime
from typing import List, Optional


class ProductForecast(BaseModel):
    product_id: str
    name: str
    current_stock: float
    avg_daily_sales_7d: float
    avg_daily_sales_30d: float
    forecast_7d: float
    restock_qty: int
    reorder_point: float
    urgency: str  # Critical / Warning / OK
    trend: str    # up / down / stable
    historical_sales: List[dict]  # [{date, units_sold}]


class ForecastResponse(BaseModel):
    products: List[ProductForecast]
    ai_summary: str
    generated_at: datetime


class SampleDataResponse(BaseModel):
    sales_csv: str
    stock_csv: str
