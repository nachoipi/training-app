import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Invitations from './pages/Invitations.jsx';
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
            <Route path="/athlete-signup" element={<Signup />} />
            <Route path="/coach-signup" element={<Signup key="coach" coach />} />
            {/* After athlete login / signup; forwards to the dashboard when there is nothing to answer. */}
            <Route path="/invitations" element={<RequireAuth><Invitations /></RequireAuth>} />
            <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
            <Route path="/" element={<Home />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </>
    );
}
