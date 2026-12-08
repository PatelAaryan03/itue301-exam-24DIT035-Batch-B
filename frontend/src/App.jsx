import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import Loading from './components/Loading';
import { AuthProvider } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';

const AgentPanel = lazy(() => import('./pages/AgentPanel'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));

function AppRoutes() {
  return (
    <BrowserRouter>
      <NavBar />
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route element={<ProtectedRoute role="customer" />}>
          <Route path="/book" element={<BookParcelPage />} />
          <Route path="/my-parcels" element={<MyParcelsPage />} />
        </Route>
        <Route element={<ProtectedRoute role="agent" />}>
          <Route
            path="/agent"
            element={
              <Suspense fallback={<Loading>Loading agent tools…</Loading>}>
                <AgentPanel />
              </Suspense>
            }
          />
        </Route>
        <Route element={<ProtectedRoute role="admin" />}>
          <Route
            path="/admin"
            element={
              <Suspense fallback={<Loading>Loading admin tools…</Loading>}>
                <AdminPanel />
              </Suspense>
            }
          />
        </Route>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>;
}
