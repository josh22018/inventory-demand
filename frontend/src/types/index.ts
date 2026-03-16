export interface SalePoint {
  date: string;
  units_sold: number;
}

export interface ProductForecast {
  product_id: string;
  name: string;
  current_stock: number;
  avg_daily_sales_7d: number;
  avg_daily_sales_30d: number;
  forecast_7d: number;
  restock_qty: number;
  reorder_point: number;
  urgency: "Critical" | "Warning" | "OK";
  trend: "up" | "down" | "stable";
  historical_sales: SalePoint[];
}

export interface ForecastResponse {
  products: ProductForecast[];
  ai_summary: string;
  generated_at: string;
}
