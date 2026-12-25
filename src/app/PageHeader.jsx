export const PageHeader = ({ title, subtitle, icon: Icon, isMobile }) => (
  <header className={`page-header${isMobile ? " page-header--mobile" : ""}`}>
    {Icon && (
      <div
        className={`page-header__icon${isMobile ? " page-header__icon--mobile" : ""}`}
        aria-hidden="true"
      >
        <Icon size={isMobile ? 15 : 18} />
      </div>
    )}
    <div className="min-w-0">
      <h1
        className={`page-header__title${isMobile ? " page-header__title--mobile" : ""}`}
      >
        {title}
      </h1>
      {subtitle && !isMobile && (
        <p className="page-header__subtitle">{subtitle}</p>
      )}
    </div>
  </header>
);
