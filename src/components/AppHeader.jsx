import { Link } from 'react-router-dom';

export default function AppHeader({ title, subtitle, actions, homeLink = '/' }) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <div className="app-brand">
          <Link to={homeLink}>
            <img src="/logo.png" alt="天马行空创意团队" className="app-brand-logo" />
          </Link>
          <div className="app-brand-text">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="app-header-actions">{actions}</div>}
      </div>
    </header>
  );
}
