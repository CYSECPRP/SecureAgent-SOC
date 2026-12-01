import { useEffect, useState } from 'react';
import { loadSnapshot, type Snapshot } from '../api/demo';

/** The recorded demo data (public/demo/snapshot.json); null while it loads or if it is missing. */
export function useSnapshot() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);

  useEffect(() => {
    let active = true;
    loadSnapshot()
      .then((data) => {
        if (active) setSnapshot(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return snapshot;
}
