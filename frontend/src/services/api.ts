import axios from "axios";
import { ForecastResponse } from "../types";

const BASE = "/api";

export async function uploadCSVs(
  salesFile: File,
  stockFile: File
): Promise<ForecastResponse> {
  const form = new FormData();
  form.append("sales_file", salesFile);
  form.append("stock_file", stockFile);
  const { data } = await axios.post<ForecastResponse>(`${BASE}/upload`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function useSampleData(): Promise<ForecastResponse> {
  const { data } = await axios.post<ForecastResponse>(`${BASE}/sample-forecast`);
  return data;
}
