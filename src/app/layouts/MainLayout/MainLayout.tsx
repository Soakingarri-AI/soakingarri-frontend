import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { BrandMark } from '@/shared/ui';
import { useIsMobile } from '@/shared/lib/useMediaQuery';
import { Sidebar } from './Sidebar';
import { useSidebarCollapsed } from './useSidebarCollapsed';

/**
 * Layout route for the signed-in app. The sidebar stays mounted while the
 * page area (Outlet) swaps between routes.
 *
 * On phones the sidebar is a drawer, opened from a slim top bar and closed by
 * picking a page, tapping outside it, or pressing Escape.
 */
export const MainLayout: React.FC = () => {
  const { collapsed, toggle } = useSidebarCollapsed();
  const isMobile = useIsMobile();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();

  // A page was picked, or the window grew past the phone layout.
  useEffect(() => setDrawerOpen(false), [pathname, isMobile]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  return (
    <div className="flex h-dvh overflow-hidden" style={{ background: '#010000' }}>
      {isMobile && drawerOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar
        collapsed={!isMobile && collapsed}
        onToggle={isMobile ? () => setDrawerOpen(false) : toggle}
        mobile={isMobile}
        open={drawerOpen}
      />

      <div className="flex-1 min-w-0 relative flex flex-col h-full overflow-hidden">
        {isMobile && (
          <div
            className="relative z-20 h-14 shrink-0 flex items-center gap-3 px-3 border-b border-white/5"
            style={{ background: 'linear-gradient(90deg, #0F172A 0%, #010000 100%)' }}
          >
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              aria-expanded={drawerOpen}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[#DBFCFF] hover:bg-white/5"
            >
              <Menu className="w-5 h-5" />
            </button>
            <BrandMark size="sm" />
          </div>
        )}
        <Outlet />
      </div>
    </div>
  );
};
