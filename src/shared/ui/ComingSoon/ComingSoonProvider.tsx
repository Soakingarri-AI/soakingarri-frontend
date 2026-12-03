import React, { useEffect, useRef, useState } from 'react';
import { Button } from '../Button';
import { ComingSoonPanel } from './ComingSoonPanel';
import { ComingSoonContext } from './useComingSoon';

/** Holds the one "Coming soon" dialog that any screen can open. */
export const ComingSoonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [feature, setFeature] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (feature && dialog && !dialog.open) dialog.showModal();
  }, [feature]);

  const close = () => dialogRef.current?.close();

  return (
    <ComingSoonContext.Provider value={setFeature}>
      {children}
      {feature && (
        <dialog
          ref={dialogRef}
          aria-label={`${feature}: coming soon`}
          onClose={() => setFeature(null)}
          // The panel fills the dialog, so a click on the dialog itself is on the backdrop.
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          className="coming-soon-dialog m-auto w-[min(640px,92vw)] max-w-none rounded-3xl overflow-hidden border border-gold/40 bg-ink p-0"
        >
          <ComingSoonPanel
            feature={feature}
            actions={
              <Button variant="gold" onClick={close}>
                Got it
              </Button>
            }
          />
        </dialog>
      )}
    </ComingSoonContext.Provider>
  );
};
