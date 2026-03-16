import json
import os
from typing import List, Dict, Any
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


def analyze_demand(products: List[Dict[str, Any]]) -> str:
    product_summary = []
    for p in products:
        product_summary.append(
            {
                "product_id": p["product_id"],
                "name": p["name"],
                "current_stock": p["current_stock"],
                "reorder_point": p.get("reorder_point", 0),
                "avg_daily_sales_7d": p["avg_daily_sales_7d"],
                "avg_daily_sales_30d": p["avg_daily_sales_30d"],
                "forecast_7d_total": p["forecast_7d"],
                "trend": p["trend"],
                "urgency": p["urgency"],
                "restock_qty": p["restock_qty"],
            }
        )

    prompt = f"""You are a retail inventory analyst. Analyze the following product inventory and sales forecast data, then provide actionable insights.

Product Data:
{json.dumps(product_summary, indent=2)}

Provide a concise analysis covering:
1. The top 3 highest-risk products and why they need immediate attention
2. Overall demand trends and any seasonal patterns you can infer
3. Specific restock recommendations with reasoning
4. Any strategic inventory observations

Format your response as clear, business-friendly prose. Be specific about product names and numbers. Keep it under 400 words."""

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        max_tokens=1024,
        messages=[{"role": "user", "content": prompt}],
    )

    return response.choices[0].message.content
