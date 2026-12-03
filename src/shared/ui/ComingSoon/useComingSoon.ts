import { createContext, useContext } from 'react';

/** Opens the "Coming soon" dialog for the named feature. */
export type ShowComingSoon = (feature: string) => void;

export const ComingSoonContext = createContext<ShowComingSoon>(() => {});

/** For controls whose feature isn't built: `onClick={() => comingSoon('Voice input')}`. */
export const useComingSoon = () => useContext(ComingSoonContext);
