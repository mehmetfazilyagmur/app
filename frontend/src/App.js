import { useState } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "@/pages/Dashboard";
import CreateQuotation from "@/pages/CreateQuotation";
import EditQuotation from "@/pages/EditQuotation";
import QuotationDetail from "@/pages/QuotationDetail";
import Customers from "@/pages/Customers";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/quotations/new" element={<CreateQuotation />} />
          <Route path="/quotations/:id" element={<QuotationDetail />} />
          <Route path="/quotations/:id/edit" element={<EditQuotation />} />
          <Route path="/customers" element={<Customers />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;