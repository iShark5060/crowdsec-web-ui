import {
  scenarioExternalLinkRecord,
  useResolvedExternalLinks,
  type ExternalLinkRecord,
} from '../lib/externalLinks';
import { useI18n } from '../lib/i18n';
import { ExternalLinksMenu } from './ExternalLinksMenu';
import { Badge } from './ui/Badge';

interface ScenarioNameProps {
  name?: string | null;
  reason?: string | null;
  /** Shows the external links offered on scenarios. The page loads them. */
  showLink?: boolean;
  /** What the scenario belongs to, for links that use more than its name. */
  linkRecord?: ExternalLinkRecord;
  showReason?: boolean;
  className?: string;
  simulated?: boolean;
  size?: 'sm' | 'lg';
}

export function ScenarioName({
  name,
  reason,
  showLink = false,
  linkRecord,
  showReason = false,
  className = '',
  simulated = false,
  size = 'sm',
}: ScenarioNameProps) {
  const { t } = useI18n();
  const links = useResolvedExternalLinks(
    'scenario',
    showLink && name ? scenarioExternalLinkRecord(name, linkRecord) : null,
  );

  if (!name) return null;

  // Split by first slash
  const firstSlashIndex = name.indexOf('/');
  let namespace = '';
  let shortName = name;

  if (firstSlashIndex !== -1) {
    namespace = name.substring(0, firstSlashIndex); // exclude the slash
    shortName = name.substring(firstSlashIndex + 1);
  }

  return (
    <div className={`flex min-w-0 flex-col items-start leading-tight ${className}`}>
      {namespace && (
        <span
          className={`${size === 'lg' ? 'text-sm' : 'text-xs'} max-w-full truncate leading-none font-normal text-gray-500 dark:text-gray-400`}
          title={namespace}
        >
          {namespace}
        </span>
      )}
      <div className="flex w-full min-w-0 items-center gap-1">
        <span
          className={`truncate font-medium text-gray-900 dark:text-gray-100 ${size === 'lg' ? 'text-lg leading-snug' : 'text-sm leading-tight'} min-w-0`}
          title={shortName}
        >
          {shortName}
        </span>
        <ExternalLinksMenu links={links} variant="subtle" iconSize={size === 'lg' ? 16 : 14} />
      </div>
      {simulated && (
        <Badge variant="warning" className="mt-1">
          {t('pages.dashboard.simulation')}
        </Badge>
      )}
      {showReason && reason && reason !== name && (
        <span
          className={`${size === 'lg' ? 'text-sm' : 'text-xs'} mt-0.5 max-w-full truncate text-gray-500 dark:text-gray-400`}
          title={reason}
        >
          {reason}
        </span>
      )}
    </div>
  );
}
