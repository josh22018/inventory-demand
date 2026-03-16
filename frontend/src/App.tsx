import { useState } from "react";
import FileUpload from "./components/FileUpload";
import Dashboard from "./components/Dashboard";
import ProductCatalog from "./components/ProductCatalog";
import ProductDetail from "./components/ProductDetail";
import { ForecastResponse, ProductForecast } from "./types";

export type Page = "dashboard" | "catalog" | "detail";

export default function App() {
  const [result, setResult]               = useState<ForecastResponse | null>(null);
  const [page, setPage]                   = useState<Page>("dashboard");
  const [selectedProduct, setSelectedProduct] = useState<ProductForecast | null>(null);

  if (!result) {
    return <FileUpload onResult={(data) => { setResult(data); setPage("dashboard"); }} />;
  }

  if (page === "detail" && selectedProduct) {
    return (
      <ProductDetail
        product={selectedProduct}
        allProducts={result.products}
        onNavigate={setPage}
        onReset={() => setResult(null)}
      />
    );
  }

  if (page === "catalog") {
    return (
      <ProductCatalog
        data={result}
        onNavigate={setPage}
        onReset={() => setResult(null)}
        onSelectProduct={(p) => { setSelectedProduct(p); setPage("detail"); }}
      />
    );
  }

  return <Dashboard data={result} onNavigate={setPage} onReset={() => setResult(null)} />;
}
