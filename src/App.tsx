import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "@/pages/Home";
import BatchPage from "@/pages/BatchPage";
import History from "@/pages/History";
import Toast from "@/components/Toast";

export default function App() {
  return (
    <Router>
      <Toast />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/batch" element={<BatchPage />} />
        <Route path="/history" element={<History />} />
      </Routes>
    </Router>
  );
}
