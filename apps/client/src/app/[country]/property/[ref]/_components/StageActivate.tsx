"use client";

import type { ReactElement } from "react";
import { useEffect, useRef, useState } from "react";
import { StagedViewer } from "./StagedViewer";
import type { StageActivateProps } from "./stageActivate.types";

// Mounts the dynamic viewer (a separate client-only chunk) once the stage approaches the
// viewport (rootMargin 200px).

export const StageActivate = ({ model, interactive = true }: StageActivateProps): ReactElement => {
  const rootRef = useRef<HTMLDivElement>(null);
  // Always false on the server and the first client render: a server-true initial state
  // renders the dynamic(ssr:false) suspense placeholder in the HTML, which the client
  // would then replace with an empty div and trip hydration.
  const [active, setActive] = useState<boolean>(false);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || active) return;
    if (typeof window.IntersectionObserver === "undefined") {
      const timer = window.setTimeout(() => setActive(true), 0);
      return () => window.clearTimeout(timer);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActive(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [active]);

  return (
    <div ref={rootRef} className="absolute inset-0" data-stage-mount>
      {active ? <StagedViewer model={model} interactive={interactive} /> : null}
    </div>
  );
};
