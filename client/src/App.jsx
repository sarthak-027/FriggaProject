import { useAuth } from "./context/AuthContext.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";

export default function App() {
  const { user, loading, logout } = useAuth();

  if (loading) {
    return <main className="loading-screen">Loading your session...</main>;
  }

  if (!user) {
    return <AuthPage />;
  }

  return <DashboardPage user={user} onLogout={logout} />;
}
