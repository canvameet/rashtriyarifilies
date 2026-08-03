import Aurora from './Aurora.jsx';
import './AuthLayout.css';

export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <div className="auth-aurora-bg">
        <Aurora colorStops={['#7cff67', '#B497CF', '#5227FF']} blend={0.5} amplitude={1.0} speed={0.5} />
      </div>
      <div className="auth-card">{children}</div>
    </div>
  );
}
