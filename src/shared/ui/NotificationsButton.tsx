import React from 'react';
import { Bell } from 'lucide-react';
import { useComingSoon } from './ComingSoon';
import { IconButton } from './IconButton';

/** Bell in page headers. Notifications aren't built yet. */
export const NotificationsButton: React.FC = () => {
  const comingSoon = useComingSoon();
  return <IconButton icon={Bell} label="Notifications" onClick={() => comingSoon('Notifications')} />;
};
