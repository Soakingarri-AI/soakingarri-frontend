import { useEffect, useState } from 'react';

/** Matches Tailwind's `md` breakpoint: below it, the app uses its phone layout. */
export const MOBILE_QUERY = '(max-width: 767px)';

/** Whether a CSS media query matches, kept in sync as the window resizes. */
export const useMediaQuery = (query: string) => {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);

  return matches;
};

export const useIsMobile = () => useMediaQuery(MOBILE_QUERY);
