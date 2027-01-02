import {
  LayoutDashboard,
  ShieldAlert,
  Gavel,
  ScanSearch,
  ListChecks,
  Bell,
  X,
  ArrowUpCircle,
  BarChart3,
  ChartLine,
  ChevronLeft,
  Settings as SettingsIcon,
  LogOut,
  Boxes,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';

import { compileAlertSearch, compileDecisionSearch } from '../../../shared/search';
import { useAuth } from '../contexts/AuthContext';
import { useBranding } from '../contexts/useBranding';
import { useNotificationUnreadCount } from '../contexts/useNotificationUnreadCount';
import { useRefresh } from '../contexts/useRefresh';
import { getAlertInstance, isAlertsPathname, setAlertInstance } from '../lib/alertLocation';
import { fetchConfig } from '../lib/api';
import { apiUrl } from '../lib/basePath';
import { useI18n } from '../lib/i18n';
import { readInstanceScope, saveInstanceScope } from '../lib/instanceScope';
import { userRoleLabelKey } from '../lib/roles';
import { sessionFetch } from '../lib/sessionFetch';
import type { InstanceSummary, UpdateCheckResponse } from '../types';
import { AppLogo } from './AppLogo';
import { AppVersion } from './AppVersion';
import { InstanceIcon } from './InstanceIcon';
import { Badge } from './ui/Badge';
import { DropdownSelect } from './ui/DropdownSelect';

const METRICS_SIDEBAR_PREFERENCE_EVENT = 'metrics-sidebar-preference-changed';
const ALLOWLISTS_SIDEBAR_PREFERENCE_EVENT = 'allowlists-sidebar-preference-changed';
const STATISTICS_SIDEBAR_PREFERENCE_EVENT = 'statistics-sidebar-preference-changed';
// Custom names wrap instead of being cut off; long ones use a smaller font.
const LONG_APP_NAME_LENGTH = 24;

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onToggle: () => void;
  /** The open drawer is backed by a history entry that navigations should replace. */
  replaceOnNavigate?: boolean;
}

function normalizeUpdateStatus(status: UpdateCheckResponse): UpdateCheckResponse {
  if (!status.update_available || !status.remote_version) {
    return status;
  }

  const currentVersion = import.meta.env.VITE_VERSION?.replace(/^v/i, '').trim();
  const remoteVersion = status.remote_version.replace(/^v/i, '').trim();
  if (!currentVersion || compareReleaseVersions(remoteVersion, currentVersion) > 0) {
    return status;
  }

  return {
    ...status,
    update_available: false,
  };
}

function compareReleaseVersions(left: string, right: string): number {
  const leftParts = left.split('.').map((part) => Number(part));
  const rightParts = right.split('.').map((part) => Number(part));
  const canCompareNumerically =
    leftParts.every(Number.isFinite) && rightParts.every(Number.isFinite);

  if (!canCompareNumerically) {
    return left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' });
  }

  const maxLength = Math.max(leftParts.length, rightParts.length);
  for (let index = 0; index < maxLength; index += 1) {
    const leftPart = leftParts[index] || 0;
    const rightPart = rightParts[index] || 0;
    if (leftPart !== rightPart) {
      return leftPart > rightPart ? 1 : -1;
    }
  }

  return 0;
}

export function Sidebar({ isOpen, onClose, onToggle, replaceOnNavigate = false }: SidebarProps) {
  const { authEnabled, logout, user } = useAuth();
  const { refreshSignal, ipInspectorEnabled } = useRefresh();
  const { unreadCount } = useNotificationUnreadCount();
  const { t } = useI18n();
  const { appName, theme } = useBranding();
  const appNameSize = appName.length > LONG_APP_NAME_LENGTH ? 'text-sm' : 'text-[15px]';
  const [darkTheme, setDarkTheme] = useState(() =>
    document.documentElement.classList.contains('dark'),
  );
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setDarkTheme(root.classList.contains('dark'));
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  const brandedSidebar = theme[darkTheme ? 'dark' : 'light'].sidebar !== null;
  const [updateStatus, setUpdateStatus] = useState<UpdateCheckResponse | null>(null);
  const [showMetricsNav, setShowMetricsNav] = useState(false);
  const [showAllowlistsNav, setShowAllowlistsNav] = useState(true);
  const [showStatisticsNav, setShowStatisticsNav] = useState(true);
  const [loadTestProfile, setLoadTestProfile] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [instances, setInstances] = useState<InstanceSummary[]>([]);
  const requestedInstance = new URLSearchParams(location.search).get('instance');
  const currentInstance =
    requestedInstance || (instances.length > 1 ? 'all' : instances[0]?.id || 'all');

  const scopedLink = (path: string) => {
    if (location.pathname === path) {
      return `${location.pathname}${location.search}${location.hash}`;
    }
    if (
      ![
        '/',
        '/alerts',
        '/decisions',
        '/ip-inspector',
        '/allowlists',
        '/metrics',
        '/statistics',
      ].includes(path)
    )
      return path;

    const params = new URLSearchParams();
    if (instances.length > 1) {
      params.set('instance', currentInstance);
    }

    const currentQuery = new URLSearchParams(location.search).get('q');
    const searchPages = ['/', '/alerts', '/decisions'];
    const switchingSearchPage =
      searchPages.includes(location.pathname) && searchPages.includes(path);
    const destinationSupportsQuery =
      currentQuery &&
      (path === '/'
        ? compileAlertSearch(currentQuery, { machineEnabled: true, originEnabled: true }).ok &&
          compileDecisionSearch(currentQuery, { machineEnabled: true, originEnabled: true }).ok
        : path === '/alerts'
          ? compileAlertSearch(currentQuery, { machineEnabled: true, originEnabled: true }).ok
          : compileDecisionSearch(currentQuery, { machineEnabled: true, originEnabled: true }).ok);
    if (currentQuery && switchingSearchPage && destinationSupportsQuery) {
      params.set('q', currentQuery);
    }

    return params.size > 0 ? `${path}?${params.toString()}` : path;
  };

  const changeInstance = (instanceId: string) => {
    saveInstanceScope(instanceId);
    const params = new URLSearchParams(location.search);
    // A linked alert belongs to one instance: keep it when the new scope includes
    // that instance and drop it when another one is selected.
    const alertInstance =
      params.has('alert_id') || params.has('id') ? getAlertInstance(params) : null;
    if (alertInstance && (instanceId === 'all' || instanceId === alertInstance)) {
      setAlertInstance(params, alertInstance, instanceId);
    } else {
      if (alertInstance) {
        params.delete('alert_id');
        params.delete('id');
      }
      params.delete('alert_instance');
      params.set('instance', instanceId);
    }
    // Keep the drawer's history entry so Back still closes it
    navigate(
      `${location.pathname}?${params.toString()}`,
      replaceOnNavigate ? { replace: true, state: location.state } : undefined,
    );
  };

  useEffect(() => {
    // An alert link without an instance needs an explicit choice: a saved list
    // preference could identify a different alert with the same upstream ID.
    if (
      instances.length <= 1 ||
      requestedInstance ||
      (isAlertsPathname(location.pathname) && new URLSearchParams(location.search).has('id'))
    )
      return;
    const params = new URLSearchParams(location.search);
    params.set('instance', readInstanceScope(instances.map((instance) => instance.id)));
    navigate(`${location.pathname}?${params.toString()}${location.hash}`, { replace: true });
  }, [instances, location.hash, location.pathname, location.search, navigate, requestedInstance]);

  const links = [
    { to: '/', label: 'components.sidebar.nav.dashboard', icon: LayoutDashboard },
    { to: '/alerts', label: 'components.sidebar.nav.alerts', icon: ShieldAlert },
    { to: '/decisions', label: 'components.sidebar.nav.decisions', icon: Gavel },
    ...(ipInspectorEnabled
      ? [{ to: '/ip-inspector', label: 'pages.ipInspector.title', icon: ScanSearch }]
      : []),
    ...(showAllowlistsNav
      ? [{ to: '/allowlists', label: 'components.sidebar.nav.allowlists', icon: ListChecks }]
      : []),
    ...(showStatisticsNav
      ? [{ to: '/statistics', label: 'pages.statistics.title', icon: ChartLine }]
      : []),
    ...(showMetricsNav
      ? [{ to: '/metrics', label: 'components.sidebar.nav.metrics', icon: BarChart3 }]
      : []),
    { to: '/notifications', label: 'components.sidebar.nav.notifications', icon: Bell },
    { to: '/settings', label: 'components.sidebar.nav.settings', icon: SettingsIcon },
  ];

  useEffect(() => {
    let cancelled = false;

    const checkUpdates = async () => {
      try {
        const params = new URLSearchParams();
        if (import.meta.env.VITE_VERSION) params.set('version', import.meta.env.VITE_VERSION);
        if (import.meta.env.VITE_BRANCH) params.set('branch', import.meta.env.VITE_BRANCH);
        if (import.meta.env.VITE_COMMIT_HASH)
          params.set('commit_hash', import.meta.env.VITE_COMMIT_HASH);
        const response = await sessionFetch(
          apiUrl(`/api/update-check${params.size ? `?${params.toString()}` : ''}`),
          { cache: 'no-store' },
        );
        if (!response.ok || cancelled) {
          return;
        }

        const status: UpdateCheckResponse = await response.json();
        if (!cancelled) {
          setUpdateStatus(normalizeUpdateStatus(status));
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to check for updates', error);
        }
      }
    };

    void checkUpdates();
    // Check on mount and when refresh signal triggers
    return () => {
      cancelled = true;
    };
  }, [refreshSignal]);

  useEffect(() => {
    let cancelled = false;

    const loadSidebarConfig = async () => {
      try {
        const config = await fetchConfig();
        if (!cancelled) {
          setShowMetricsNav(config.metrics_sidebar_visible !== false);
          setShowAllowlistsNav(config.allowlists_sidebar_visible !== false);
          setShowStatisticsNav(config.statistics_sidebar_visible !== false);
          setLoadTestProfile(
            config.deployment_mode === 'load-test' ? config.load_test_profile || 'default' : null,
          );
          setInstances(config.instances || []);
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to check metrics availability', error);
        }
      }
    };

    void loadSidebarConfig();
    window.addEventListener(METRICS_SIDEBAR_PREFERENCE_EVENT, loadSidebarConfig);
    window.addEventListener(ALLOWLISTS_SIDEBAR_PREFERENCE_EVENT, loadSidebarConfig);
    window.addEventListener(STATISTICS_SIDEBAR_PREFERENCE_EVENT, loadSidebarConfig);

    return () => {
      cancelled = true;
      window.removeEventListener(METRICS_SIDEBAR_PREFERENCE_EVENT, loadSidebarConfig);
      window.removeEventListener(ALLOWLISTS_SIDEBAR_PREFERENCE_EVENT, loadSidebarConfig);
      window.removeEventListener(STATISTICS_SIDEBAR_PREFERENCE_EVENT, loadSidebarConfig);
    };
  }, []);

  const toggleLabel = t(
    isOpen ? 'components.sidebar.aria.collapseMenu' : 'components.sidebar.aria.expandMenu',
  );
  const logo = <AppLogo alt={t('components.sidebar.logoAlt', { appName })} className="size-8" />;

  const renderUnreadBadge = (compact = false) => {
    if (unreadCount <= 0) {
      return null;
    }

    return (
      <Badge
        aria-label={t('components.sidebar.unreadNotifications', { count: unreadCount })}
        className={
          compact
            ? 'bg-primary-500 dark:bg-primary-500 absolute top-1.5 right-1.5 min-h-5 min-w-5 justify-center rounded-full px-1.5 text-white dark:text-white'
            : 'bg-primary-500 dark:bg-primary-500 ml-auto min-w-6 justify-center rounded-full text-white dark:text-white'
        }
      >
        {unreadCount}
      </Badge>
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-label={toggleLabel}
        title={toggleLabel}
        className={`group fixed top-[33px] z-[10000] hidden size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center transition-[left] duration-300 ease-in-out lg:flex ${isOpen ? 'left-[360px] lg:max-2xl:left-[272px]' : 'left-16'}`}
      >
        <span className="group-hover:border-primary-400 group-hover:text-primary-600 dark:group-hover:text-primary-300 grid size-7 place-items-center rounded-full border border-gray-300 bg-white text-gray-600 shadow-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200">
          <ChevronLeft size={16} className={isOpen ? '' : 'rotate-180'} />
        </span>
      </button>
      {/* Full Sidebar */}
      <aside
        inert={!isOpen}
        className={`${brandedSidebar ? 'border-sidebar-edge bg-sidebar text-sidebar-foreground' : 'acrylic'} fixed top-0 left-0 z-[9999] flex h-[100dvh] w-[360px] max-w-full flex-col overflow-y-auto border-r transition-transform duration-300 ease-in-out lg:max-2xl:w-[272px] ${isOpen ? 'translate-x-0' : '-translate-x-full'} `}
      >
        <div
          className={`flex min-h-[67px] shrink-0 items-center justify-between gap-1 border-b px-4 py-3 ${brandedSidebar ? 'border-sidebar-border' : 'border-gray-200 dark:border-gray-700'}`}
        >
          <div className="flex min-w-0 items-center gap-2">
            {isOpen ? logo : null}
            <h1
              className={`min-w-0 [overflow-wrap:anywhere] break-words ${appNameSize} from-primary-600 to-primary-400 bg-gradient-to-r bg-clip-text leading-tight font-bold tracking-tight text-transparent`}
              title={appName}
            >
              {appName}
            </h1>
          </div>
          {/* Close button on mobile */}
          <button
            onClick={onClose}
            className={`-mr-2 flex-shrink-0 rounded-md p-2 lg:hidden ${brandedSidebar ? 'text-sidebar-subtle hover:bg-sidebar-surface hover:text-sidebar-foreground' : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'}`}
            aria-label={t('components.sidebar.aria.closeMenu')}
          >
            <X size={20} />
          </button>
        </div>
        {instances.length > 1 && (
          <div className="px-3 pt-4">
            <label className="sr-only" htmlFor="crowdsec-instance-selector">
              {t('components.sidebar.instance')}
            </label>
            <DropdownSelect
              id="crowdsec-instance-selector"
              variant="sidebar"
              label={t('components.sidebar.instance')}
              value={currentInstance}
              onChange={changeInstance}
              options={[
                {
                  value: 'all',
                  label: t('components.sidebar.allInstances'),
                  icon: (
                    <Boxes
                      className={`h-4 w-4 shrink-0 ${brandedSidebar ? 'text-sidebar-subtle' : 'text-gray-500 dark:text-gray-400'}`}
                      aria-hidden="true"
                    />
                  ),
                },
                ...instances.map((instance, index) => ({
                  value: instance.id,
                  label: instance.name,
                  icon: <InstanceIcon icon={instance.icon} colorIndex={index} />,
                })),
              ]}
            />
          </div>
        )}
        <nav className="flex-1 space-y-1 p-3 pt-5">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={scopedLink(link.to)}
              // Replacing the drawer's history entry also closes the drawer
              replace={replaceOnNavigate || undefined}
              onClick={() => {
                if (window.innerWidth < 1024 && !replaceOnNavigate) {
                  if (onClose) {
                    onClose();
                  }
                }
              }}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  brandedSidebar
                    ? isActive
                      ? 'bg-sidebar-highlight/15 text-sidebar-foreground [&_svg]:text-sidebar-accent'
                      : 'text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-foreground'
                    : isActive
                      ? 'bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700/50 dark:hover:text-gray-200'
                }`
              }
            >
              <div className="flex min-w-0 items-center gap-3">
                <link.icon className="size-5 shrink-0 stroke-[1.5]" />
                <span className="min-w-0 font-medium break-words">{t(link.label)}</span>
              </div>
              {link.to === '/notifications' ? renderUnreadBadge() : null}
            </NavLink>
          ))}
        </nav>
        <div
          className={`flex flex-col gap-4 border-t p-4 ${brandedSidebar ? 'border-sidebar-border' : 'border-gray-200 dark:border-gray-700'}`}
        >
          {/* Update Notification */}
          {updateStatus?.update_available && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs dark:border-blue-800 dark:bg-blue-900/20">
              <ArrowUpCircle className="size-4 shrink-0" />
              <div className="flex min-w-0 flex-wrap gap-x-2">
                <p className="font-medium text-blue-800 dark:text-blue-200">
                  {t('components.sidebar.updateAvailable')}
                </p>
                <p className="text-blue-600 dark:text-blue-400">
                  {updateStatus.release_url ? (
                    <a
                      href={updateStatus.release_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-blue-800 dark:hover:text-blue-200"
                    >
                      v{updateStatus.remote_version}
                    </a>
                  ) : updateStatus.remote_version ? (
                    <>
                      {t('components.sidebar.newVersion')}:{' '}
                      <span className="rounded bg-blue-100 px-1 font-mono dark:bg-blue-800">
                        dev-{updateStatus.remote_version}
                      </span>
                    </>
                  ) : (
                    <>
                      {t('components.sidebar.newVersionAvailableForTag')}{' '}
                      <span className="rounded bg-blue-100 px-1 font-mono dark:bg-blue-800">
                        {updateStatus.tag}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>
          )}

          {authEnabled && user && (
            <div
              className={`flex items-center justify-between gap-3 rounded-lg p-3 ${brandedSidebar ? 'bg-sidebar-surface' : 'bg-gray-50 dark:bg-gray-900/50'}`}
            >
              <div className="min-w-0">
                <p
                  className={`truncate text-sm font-semibold ${brandedSidebar ? 'text-sidebar-foreground' : 'text-gray-700 dark:text-gray-200'}`}
                >
                  {user.username}
                </p>
                <p
                  className={`text-xs ${
                    user.role === 'read-only'
                      ? brandedSidebar
                        ? 'text-sidebar-warning'
                        : 'text-amber-600 dark:text-amber-400'
                      : brandedSidebar
                        ? 'text-sidebar-subtle'
                        : 'text-gray-500'
                  }`}
                >
                  {t(userRoleLabelKey(user.role))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className={`shrink-0 rounded-md p-1.5 transition-colors ${brandedSidebar ? 'text-sidebar-subtle hover:bg-sidebar-surface-strong hover:text-sidebar-foreground' : 'text-gray-500 hover:bg-gray-200 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white'}`}
                aria-label={t('pages.passwordChange.signOut')}
                title={t('pages.passwordChange.signOut')}
              >
                <LogOut size={18} />
              </button>
            </div>
          )}

          <p
            className={`flex flex-wrap items-center gap-1 text-[11px] ${brandedSidebar ? 'text-sidebar-subtle' : 'text-gray-400 dark:text-gray-500'} ${!loadTestProfile && import.meta.env.VITE_VERSION ? 'justify-center' : 'justify-between'}`}
          >
            {loadTestProfile ? (
              <span>
                {t('components.sidebar.loadTest')}:{' '}
                <span className="font-mono">{loadTestProfile}</span>
              </span>
            ) : import.meta.env.VITE_VERSION ? (
              <AppVersion />
            ) : (
              <>
                <span>{t('components.sidebar.development')}</span>
                {import.meta.env.VITE_COMMIT_HASH && (
                  <a
                    href={`${import.meta.env.VITE_REPO_URL}/commit/${import.meta.env.VITE_COMMIT_HASH}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary-500 font-mono transition-colors"
                  >
                    ({import.meta.env.VITE_COMMIT_HASH})
                  </a>
                )}
              </>
            )}
          </p>
        </div>
      </aside>

      {/* Collapsed sidebar desktop and tablet */}
      <aside
        inert={isOpen}
        className={`${brandedSidebar ? 'border-sidebar-edge bg-sidebar text-sidebar-foreground' : 'acrylic'} fixed top-0 left-0 z-[9998] hidden h-[100dvh] w-16 flex-col overflow-y-auto border-r transition-transform duration-300 ease-in-out lg:flex ${isOpen ? '-translate-x-full' : 'translate-x-0'} `}
      >
        <div
          className={`mb-4 flex min-h-[67px] shrink-0 items-center justify-center border-b ${brandedSidebar ? 'border-sidebar-border' : 'border-gray-200 dark:border-gray-700'}`}
        >
          {!isOpen ? logo : null}
        </div>
        {/* Nav icons */}
        <nav className="flex-1 space-y-2 px-2">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={scopedLink(link.to)}
              className={({ isActive }) =>
                `group relative flex items-center justify-center rounded-lg p-3 transition-all duration-200 ${
                  brandedSidebar
                    ? isActive
                      ? 'bg-sidebar-highlight/15 text-sidebar-foreground [&_svg]:text-sidebar-accent'
                      : 'text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-foreground'
                    : isActive
                      ? 'bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700/50 dark:hover:text-gray-200'
                }`
              }
              title={t(link.label)}
            >
              <link.icon className="h-5 w-5" />
              {link.to === '/notifications' ? renderUnreadBadge(true) : null}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
