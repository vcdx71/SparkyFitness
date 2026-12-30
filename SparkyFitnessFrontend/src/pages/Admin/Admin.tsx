import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/PageHeader';
import AuthenticationSettings from './AuthenticationSettings';
import BackupSettings from './BackupSettings';
import OidcSettings from './OidcSettings';
import UserManagement from './UserManagement';
import GlobalAISettings from './GlobalAISettings';
import GlobalProviderSettings from './GlobalProviderSettings';
import { CustomFoodSourceSettings } from '@/components/Admin/CustomFoodSourceSettings';
import { ChallengesSettings } from './ChallengesSettings';
import { AchievementsSettings } from './AchievementsSettings';
import { SocialSettings } from './SocialSettings';
import { ChildAccountsSettings } from './ChildAccountsSettings';

const AdminPage = () => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col space-y-6">
      <PageHeader
        eyebrow={t('pageHeader.eyebrows.admin', 'Server Administration')}
        title={t('nav.admin', 'Admin')}
        description={t(
          'pageHeader.subtitles.admin',
          'Configure authentication, providers, global features, and backups.'
        )}
      />
      <div className="flex flex-col space-y-4">
        <AuthenticationSettings />
        <OidcSettings />
        <GlobalAISettings />
        <GlobalProviderSettings />
        <CustomFoodSourceSettings />
        <ChallengesSettings />
        <AchievementsSettings />
        <SocialSettings />
        <ChildAccountsSettings />
        <BackupSettings />
        <UserManagement />
      </div>
    </div>
  );
};

export default AdminPage;
