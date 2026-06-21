import AppHeader from './AppHeader';

export default function PageShell({
  title,
  subtitle,
  homeLink = '/',
  actions,
  heroTitle,
  heroDesc,
  children,
  showFooter = true
}) {
  return (
    <div className="app-page">
      <AppHeader title={title} subtitle={subtitle} homeLink={homeLink} actions={actions} />

      {(heroTitle || heroDesc) && (
        <section className="page-hero">
          <div className="page-hero-inner">
            {heroTitle && <h2 className="page-hero-title">{heroTitle}</h2>}
            {heroDesc && <p className="page-hero-desc">{heroDesc}</p>}
          </div>
        </section>
      )}

      <main className="app-container-narrow page-main">{children}</main>

      {showFooter && (
        <footer className="app-footer app-footer-compact">
          © 2026 天马行空创意团队 · 考试云系统
        </footer>
      )}
    </div>
  );
}
