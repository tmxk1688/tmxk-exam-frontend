export default function PageActions({ children, align = 'center', className = '' }) {
  return (
    <div className={`page-actions page-actions-${align} ${className}`.trim()}>
      {children}
    </div>
  );
}
