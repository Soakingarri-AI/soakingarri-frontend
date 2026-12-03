import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/shared/config/routes';
import { Button } from '../Button';
import { ComingSoonPanel } from './ComingSoonPanel';

/** Stands in for a whole page that hasn't been built yet. */
export const ComingSoonPage: React.FC<{ feature: string; description?: string }> = (props) => {
  const navigate = useNavigate();

  return (
    <ComingSoonPanel
      {...props}
      className="h-full overflow-y-auto"
      actions={
        <>
          <Button variant="gold" onClick={() => navigate(ROUTES.chat)}>
            Start a chat
          </Button>
          <Button variant="outline" onClick={() => navigate(ROUTES.dashboard)}>
            Back to dashboard
          </Button>
        </>
      }
    />
  );
};
