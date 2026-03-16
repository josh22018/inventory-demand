from fastapi import APIRouter, File, UploadFile, HTTPException
from datetime import datetime
from models.schemas import ForecastResponse, ProductForecast, SampleDataResponse
from services.data_processor import process_data
from services.claude_service import analyze_demand

router = APIRouter(prefix="/api", tags=["forecast"])

SAMPLE_SALES_CSV = """date,product_id,product_name,units_sold
2026-01-01,P001,Winter Jacket,45
2026-01-02,P001,Winter Jacket,52
2026-01-03,P001,Winter Jacket,48
2026-01-04,P001,Winter Jacket,61
2026-01-05,P001,Winter Jacket,55
2026-01-06,P001,Winter Jacket,70
2026-01-07,P001,Winter Jacket,65
2026-01-08,P001,Winter Jacket,58
2026-01-09,P001,Winter Jacket,63
2026-01-10,P001,Winter Jacket,72
2026-01-11,P001,Winter Jacket,68
2026-01-12,P001,Winter Jacket,75
2026-01-13,P001,Winter Jacket,80
2026-01-14,P001,Winter Jacket,77
2026-01-01,P002,Snow Boots,30
2026-01-02,P002,Snow Boots,28
2026-01-03,P002,Snow Boots,35
2026-01-04,P002,Snow Boots,32
2026-01-05,P002,Snow Boots,40
2026-01-06,P002,Snow Boots,38
2026-01-07,P002,Snow Boots,42
2026-01-08,P002,Snow Boots,36
2026-01-09,P002,Snow Boots,39
2026-01-10,P002,Snow Boots,45
2026-01-11,P002,Snow Boots,43
2026-01-12,P002,Snow Boots,48
2026-01-13,P002,Snow Boots,50
2026-01-14,P002,Snow Boots,47
2026-01-01,P003,Thermal Gloves,20
2026-01-02,P003,Thermal Gloves,22
2026-01-03,P003,Thermal Gloves,18
2026-01-04,P003,Thermal Gloves,25
2026-01-05,P003,Thermal Gloves,23
2026-01-06,P003,Thermal Gloves,27
2026-01-07,P003,Thermal Gloves,24
2026-01-08,P003,Thermal Gloves,26
2026-01-09,P003,Thermal Gloves,29
2026-01-10,P003,Thermal Gloves,28
2026-01-11,P003,Thermal Gloves,31
2026-01-12,P003,Thermal Gloves,30
2026-01-13,P003,Thermal Gloves,33
2026-01-14,P003,Thermal Gloves,35
2026-01-01,P004,Wool Scarf,15
2026-01-02,P004,Wool Scarf,17
2026-01-03,P004,Wool Scarf,14
2026-01-04,P004,Wool Scarf,18
2026-01-05,P004,Wool Scarf,16
2026-01-06,P004,Wool Scarf,20
2026-01-07,P004,Wool Scarf,19
2026-01-08,P004,Wool Scarf,21
2026-01-09,P004,Wool Scarf,18
2026-01-10,P004,Wool Scarf,22
2026-01-11,P004,Wool Scarf,20
2026-01-12,P004,Wool Scarf,24
2026-01-13,P004,Wool Scarf,23
2026-01-14,P004,Wool Scarf,25
2026-01-01,P005,Ski Goggles,10
2026-01-02,P005,Ski Goggles,12
2026-01-03,P005,Ski Goggles,9
2026-01-04,P005,Ski Goggles,14
2026-01-05,P005,Ski Goggles,11
2026-01-06,P005,Ski Goggles,16
2026-01-07,P005,Ski Goggles,13
2026-01-08,P005,Ski Goggles,15
2026-01-09,P005,Ski Goggles,12
2026-01-10,P005,Ski Goggles,17
2026-01-11,P005,Ski Goggles,14
2026-01-12,P005,Ski Goggles,18
2026-01-13,P005,Ski Goggles,16
2026-01-14,P005,Ski Goggles,20"""

SAMPLE_STOCK_CSV = """product_id,product_name,current_stock,reorder_point
P001,Winter Jacket,120,80
P002,Snow Boots,35,50
P003,Thermal Gloves,180,60
P004,Wool Scarf,45,40
P005,Ski Goggles,8,25"""


@router.get("/sample-data", response_model=SampleDataResponse)
async def get_sample_data():
    return SampleDataResponse(sales_csv=SAMPLE_SALES_CSV, stock_csv=SAMPLE_STOCK_CSV)


@router.post("/upload", response_model=ForecastResponse)
async def upload_and_forecast(
    sales_file: UploadFile = File(...),
    stock_file: UploadFile = File(...),
):
    try:
        sales_content = await sales_file.read()
        stock_content = await stock_file.read()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read uploaded files: {str(e)}")

    try:
        products_data = process_data(sales_content, stock_content)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Failed to process CSV data: {str(e)}")

    try:
        ai_summary = analyze_demand(products_data)
    except Exception as e:
        ai_summary = f"AI analysis unavailable: {str(e)}"

    products = [
        ProductForecast(
            product_id=p["product_id"],
            name=p["name"],
            current_stock=p["current_stock"],
            avg_daily_sales_7d=p["avg_daily_sales_7d"],
            avg_daily_sales_30d=p["avg_daily_sales_30d"],
            forecast_7d=p["forecast_7d"],
            restock_qty=p["restock_qty"],
            reorder_point=p["reorder_point"],
            urgency=p["urgency"],
            trend=p["trend"],
            historical_sales=p["historical_sales"],
        )
        for p in products_data
    ]

    return ForecastResponse(
        products=products,
        ai_summary=ai_summary,
        generated_at=datetime.utcnow(),
    )


@router.post("/sample-forecast", response_model=ForecastResponse)
async def sample_forecast():
    try:
        products_data = process_data(
            SAMPLE_SALES_CSV.encode(), SAMPLE_STOCK_CSV.encode()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process sample data: {str(e)}")

    try:
        ai_summary = analyze_demand(products_data)
    except Exception as e:
        ai_summary = f"AI analysis unavailable: {str(e)}"

    products = [
        ProductForecast(
            product_id=p["product_id"],
            name=p["name"],
            current_stock=p["current_stock"],
            avg_daily_sales_7d=p["avg_daily_sales_7d"],
            avg_daily_sales_30d=p["avg_daily_sales_30d"],
            forecast_7d=p["forecast_7d"],
            restock_qty=p["restock_qty"],
            reorder_point=p["reorder_point"],
            urgency=p["urgency"],
            trend=p["trend"],
            historical_sales=p["historical_sales"],
        )
        for p in products_data
    ]

    return ForecastResponse(
        products=products,
        ai_summary=ai_summary,
        generated_at=datetime.utcnow(),
    )
