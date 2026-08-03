import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.google?.accounts?.id?.disableAutoSelect();
    navigate('/login');
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
      <h1>Welcome{user ? `, ${user.name}` : ''} 👋</h1>
      <p>You are logged in as {user?.email}</p>
      <button onClick={handleLogout} style={{ padding: '0.6rem 1.2rem', borderRadius: 8, border: 'none', background: '#5227FF', color: '#fff', cursor: 'pointer' }}>
        Log out
      </button>
    </div>
  );
}
