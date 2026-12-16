import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoanDashboard } from './pages/LoanDashboard';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoanDashboard mode="public" />} />
        <Route path="/admin" element={<LoanDashboard mode="admin" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
