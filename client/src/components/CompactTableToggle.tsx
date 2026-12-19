import { Rows3 } from 'lucide-react';

import { useI18n } from '../lib/i18n';

export function CompactTableToggle({
  compact,
  onChange,
}: {
  compact: boolean;
  onChange: (value: boolean) => void;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={() => onChange(!compact)}
      aria-pressed={compact}
      aria-label={t('common.compactView')}
      title={t('common.compactView')}
      className="aria-pressed:border-primary-300 aria-pressed:bg-primary-50 aria-pressed:text-primary-700 dark:aria-pressed:bg-primary-900/40 dark:aria-pressed:text-primary-300 mr-auto rounded-md border border-gray-300 p-2 dark:border-gray-600"
    >
      <Rows3 size={18} />
    </button>
  );
}
