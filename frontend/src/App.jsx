import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import InviteSignup from './pages/InviteSignup.jsx';
import Signup from './pages/Signup.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { isAuthenticated } from './services/authService.js';
import EnvBanner from './components/EnvBanner/index.jsx';

function RequireAuth({ children }) {
    return isAuthenticated() ? children : <Navigate to="/login" replace />;
}

export default function App() {
    return (
        <>
        <EnvBanner />
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/invite/:token" element={<InviteSignup />} />
            <Route path="/athlete-signup" element={<Signup />} />
            {/* Needs the registration code the admin hands out. */}
            <Route path="/coach-signup" element={<Signup key="coach" coach />} />
            <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
            <Route path="/" element={<Home />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </>
    );
}
