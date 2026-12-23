import React from 'react';
import { Calendar, Edit2, Mail, Medal } from 'lucide-react';
import type { User } from '@/features/auth';
import { GlassCard, useComingSoon } from '@/shared/ui';
import { getInitials } from '@/shared/lib/format';

/** Avatar, name, rank and contact details across the top of the profile. */
export const ProfileSummaryCard: React.FC<{ user?: User }> = ({ user }) => {
  const comingSoon = useComingSoon();
  const joinedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '—';

  return (
    <GlassCard className="flex flex-col sm:flex-row items-center gap-5 sm:gap-8 p-5 md:p-6 text-center sm:text-left">
      <div className="relative">
        <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full overflow-hidden border-2 border-gray-700 bg-emerald-800 flex items-center justify-center">
          <span className="text-3xl sm:text-4xl font-bold text-white">{getInitials(user?.full_name)}</span>
        </div>
        <button
          type="button"
          onClick={() => comingSoon('Profile photos')}
          aria-label="Change profile photo"
          className="absolute bottom-0 right-0 w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-[#1e293b] hover:bg-emerald-400 transition-colors"
        >
          <Edit2 className="w-4 h-4 text-white" />
        </button>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-4 mb-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-emerald-400 tracking-tight">{user?.full_name ?? '—'}</h2>
          <span className="bg-amber-500 text-black text-xs font-bold px-3 py-1 rounded-full">Pro Member</span>
        </div>

        <div className="flex items-center justify-center sm:justify-start gap-2 text-gray-300 mb-4">
          <span className="text-sm font-medium">Rank</span>
          <Medal className="w-4 h-4 text-gray-400 ml-1" />
          <span className="text-sm">Star Pilot</span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-6 text-sm text-gray-400">
          <div className="flex items-center gap-2 min-w-0 break-all">
            <Mail className="w-4 h-4" />
            {user?.email ?? '—'}
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Joined {joinedDate}
          </div>
        </div>
      </div>
    </GlassCard>
  );
};
