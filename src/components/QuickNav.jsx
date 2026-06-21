import { Link } from 'react-router-dom';

export default function QuickNav({ items }) {
  return (
    <nav className="quick-nav" aria-label="快捷导航">
      {items.map((item) => {
        const className = 'quick-nav-item';
        if (item.onClick) {
          return (
            <button key={item.key || item.label} type="button" className={className} onClick={item.onClick}>
              {item.icon && <span className="quick-nav-icon">{item.icon}</span>}
              {item.label}
            </button>
          );
        }
        return (
          <Link key={item.key || item.to} to={item.to} className={className}>
            {item.icon && <span className="quick-nav-icon">{item.icon}</span>}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
