import { memo, useMemo, useState } from "react";
import {
  ChevronDown,
  LogOut,
  Settings,
  Stethoscope,
  User,
  UserCog,
} from "lucide-react";
import { APP_NAME, APP_TAGLINE, NAV_ITEMS } from "./navigation.js";
import { Avatar } from "../components/ui/Avatar.jsx";
import { CabinetLogo } from "../components/ui/CabinetLogo.jsx";
import { DropdownMenu } from "../components/ui/DropdownMenu.jsx";

const SidebarNavItem = memo(
  ({ item, isActive, isCollapsed, onClick, badgeCount }) => {
    const [survol, setSurvol] = useState(false);
    const Icon = item.icon;
    const contenu = (
      <button
        type="button"
        onClick={onClick}
        aria-current={isActive ? "page" : undefined}
        aria-label={isCollapsed ? item.label : undefined}
        className={[
          "nav-item",
          isCollapsed ? "nav-item--collapsed" : "nav-item--expanded",
          isActive ? "nav-item--active" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <span
          className={`flex flex-shrink-0 ${isActive ? "opacity-100" : "opacity-70"}`}
          aria-hidden="true"
        >
          <Icon size={16} strokeWidth={2} />
        </span>
        {!isCollapsed && (
          <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
            {item.label}
          </span>
        )}
        {!!badgeCount && (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minWidth: 20,
              height: 20,
              borderRadius: "var(--radius-full)",
              background: "var(--color-warn)",
              color: "var(--color-white)",
              fontSize: 11,
              fontWeight: 800,
              padding: "0 6px",
              flexShrink: 0,
            }}
          >
            {badgeCount > 99 ? "99+" : badgeCount}
          </span>
        )}
      </button>
    );
    return isCollapsed ? (
      <div
        className="relative w-full"
        onMouseEnter={() => setSurvol(true)}
        onMouseLeave={() => setSurvol(false)}
      >
        {contenu}
        {survol && (
          <div className="sidebar-tooltip__bubble" role="tooltip">
            {item.label}
            <span className="sidebar-tooltip__arrow" aria-hidden="true" />
          </div>
        )}
      </div>
    ) : (
      contenu
    );
  },
);

SidebarNavItem.displayName = "SidebarNavItem";

export const Sidebar = ({
  currentNav,
  onNavigate,
  isCollapsed,
  session,
  onLogout,
}) => {
  const texte = `${session.prenom} ${session.nom}`;
  const libelleRole =
    session.role === "proprietaire"
      ? "Propriétaire"
      : session.role === "medecin"
        ? "Médecin"
        : "Assistant";
  const utilisateurId = session.utilisateurId;
  const sections = useMemo(() => {
    const items = [
      {
        id: "profile",
        label: "Mon espace",
        icon: <User size={14} aria-hidden="true" />,
        onClick: () =>
          onNavigate({
            route: "MonEspace",
          }),
      },
    ];
    if (session.estProprietaire) {
      items.push(
        {
          id: "utilisateurs",
          label: "Utilisateurs",
          icon: <UserCog size={14} aria-hidden="true" />,
          onClick: () =>
            onNavigate({
              route: "Utilisateurs",
            }),
        },
        {
          id: "settings",
          label: "Paramètres",
          icon: <Settings size={14} aria-hidden="true" />,
          onClick: () =>
            onNavigate({
              route: "Parametres",
            }),
        },
      );
    }
    return [
      {
        items,
      },
      {
        items: [
          {
            id: "logout",
            label: "Déconnexion",
            icon: <LogOut size={14} aria-hidden="true" />,
            danger: true,
            onClick: onLogout,
          },
        ],
      },
    ];
  }, [onLogout, onNavigate, session.estProprietaire]);
  const renderCarteUtilisateur = (valeur) => (
    <div className="flex items-center gap-2.5 px-3 py-3">
      <Avatar
        seed={utilisateurId}
        name={texte}
        src={session.photo_profil}
        size={valeur}
        alt={`Photo de ${texte}`}
      />
      <div className="min-w-0">
        <div
          style={{
            fontSize: "var(--text-base)",
            fontWeight: 700,
            color: "var(--color-text)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {texte}
        </div>
        <div
          style={{
            fontSize: "var(--text-xs)",
            color: "var(--color-text-muted)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            marginTop: 1,
          }}
        >
          {session.email}
        </div>
        <div
          style={{
            fontSize: "var(--text-xs)",
            color: "var(--color-primary)",
            fontWeight: 600,
            marginTop: 2,
          }}
        >
          {libelleRole}
        </div>
      </div>
    </div>
  );
  return (
    <aside
      className={`sidebar${isCollapsed ? " sidebar--collapsed" : " sidebar--expanded"}`}
      aria-label="Navigation principale"
    >
      <div
        className={`sidebar__brand${isCollapsed ? " sidebar__brand--collapsed" : " sidebar__brand--expanded"}`}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <CabinetLogo
            size={32}
            fallback={
              <div className="sidebar__brand-icon" aria-hidden="true">
                <Stethoscope size={18} />
              </div>
            }
          />
          {!isCollapsed && (
            <div className="overflow-hidden">
              <div className="sidebar__brand-name">{APP_NAME}</div>
              <div className="sidebar__brand-tagline">{APP_TAGLINE}</div>
            </div>
          )}
        </div>
      </div>
      <div className="sidebar__scroll-zone">
        <nav
          className={
            isCollapsed
              ? "sidebar__nav sidebar__nav--collapsed"
              : "sidebar__nav"
          }
          aria-label="Menu de navigation"
        >
          {!isCollapsed && <div className="sidebar__nav-label">Navigation</div>}
          {NAV_ITEMS.filter(
            (item) =>
              (!item.ownerOnly || session.estProprietaire) &&
              (!item.perm ||
                session.permissions.has("*") ||
                session.permissions.has(item.perm)),
          ).map((item) => (
            <SidebarNavItem
              key={item.id}
              item={item}
              isActive={
                item.routeName === currentNav.route ||
                (item.routeName === "Patients" &&
                  (currentNav.route === "Dossier" ||
                    currentNav.route === "Visite"))
              }
              isCollapsed={isCollapsed}
              onClick={() =>
                onNavigate({
                  route: item.routeName,
                })
              }
            />
          ))}
        </nav>
      </div>
      <div
        className={`sidebar__footer${isCollapsed ? " sidebar__footer--collapsed" : " sidebar__footer--expanded"}`}
      >
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-2 w-full">
            <DropdownMenu
              align="left"
              width={240}
              title={texte}
              header={renderCarteUtilisateur(36)}
              sections={sections}
              trigger={
                <div
                  className="relative inline-flex cursor-pointer"
                  aria-label={`Menu utilisateur : ${texte}`}
                >
                  <Avatar
                    seed={utilisateurId}
                    name={texte}
                    src={session.photo_profil}
                    size={32}
                    alt={`Photo de ${texte}`}
                  />
                  <span
                    className="presence-dot presence-dot--sm presence-dot--sidebar"
                    aria-label="En ligne"
                  />
                </div>
              }
            />
          </div>
        ) : (
          <div className="flex flex-col gap-0 w-full">
            <DropdownMenu
              align="left"
              width={260}
              title={texte}
              header={renderCarteUtilisateur(40)}
              sections={sections}
              trigger={
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-2)",
                    minWidth: 0,
                    cursor: "pointer",
                    flex: 1,
                  }}
                  aria-label={`Menu utilisateur : ${texte}`}
                >
                  <div
                    style={{
                      position: "relative",
                      flexShrink: 0,
                    }}
                  >
                    <Avatar
                      seed={utilisateurId}
                      name={texte}
                      src={session.photo_profil}
                      size={34}
                      alt={`Photo de ${texte}`}
                    />
                    <span
                      className="presence-dot presence-dot--sm presence-dot--sidebar"
                      aria-label="En ligne"
                    />
                  </div>
                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        fontSize: "var(--text-base)",
                        fontWeight: 700,
                        color: "var(--color-sidebar-text)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        lineHeight: 1.25,
                      }}
                    >
                      {texte}
                    </div>
                    <div
                      style={{
                        fontSize: "var(--text-xs)",
                        color: "var(--color-sidebar-text-muted)",
                        marginTop: 2,
                        lineHeight: 1.3,
                      }}
                    >
                      {libelleRole}
                    </div>
                  </div>
                  <ChevronDown
                    size={12}
                    style={{
                      flexShrink: 0,
                      color: "var(--color-sidebar-text-faint)",
                    }}
                    aria-hidden="true"
                  />
                </div>
              }
            />
          </div>
        )}
      </div>
    </aside>
  );
};
