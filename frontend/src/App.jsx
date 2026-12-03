import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLogin from './pages/AdminLogin.jsx';
import AdminPanel from './pages/AdminPanel.jsx';
import Invitation from './pages/Invitation.jsx';
import BrindisInvitation from './pages/BrindisInvitation.jsx';
import { getToken } from './api/client.js';

function RutaProtegida({ children }) {
  return getToken() ? children : <Navigate to="/admin/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <RutaProtegida>
            <AdminPanel />
          </RutaProtegida>
        }
      />
      <Route path="/i/:token" element={<Invitation />} />
      <Route path="/brindis" element={<BrindisInvitation />} />
      <Route path="*" element={<Navigate to="/admin/login" replace />} />
    </Routes>
  );
}
