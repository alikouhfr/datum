"use client";

import type { ReactElement } from "react";
import { useState } from "react";
import { MapView } from "@datum/maps";
import { ListingLedger } from "@/features/listings";
import type { SearchExplorerProps } from "./searchExplorer.types";

// The list and the map are one surface: hovering or focusing a row marks its pin,
// clicking a pin selects its row and scrolls it into view.
export const SearchExplorer = ({ listings, pins, marketName }: SearchExplorerProps): ReactElement => {
  const [selectedRef, setSelectedRef] = useState<string | null>(() => listings[0]?.ref ?? null);

  const selectFromPin = (ref: string): void => {
    setSelectedRef(ref);
    document.getElementById(`listing-${ref}`)?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="grid gap-8 pt-6 min-[961px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="order-2 min-[961px]:order-1">
        <ListingLedger listings={listings} selectedRef={selectedRef} onHover={setSelectedRef} />
      </div>
      <aside
        aria-label="Map"
        className="order-1 flex flex-col gap-2 min-[961px]:sticky min-[961px]:top-[80px] min-[961px]:order-2 min-[961px]:self-start"
      >
        <div className="h-[320px] min-[961px]:h-[560px]">
          <MapView
            pins={pins}
            selectedRef={selectedRef}
            onSelectPin={selectFromPin}
            ariaLabel={`Map of ${pins.length} listings in ${marketName}`}
          />
        </div>
        <p className="small m-0">Hover a row or a pin; the list and the map stay paired.</p>
      </aside>
    </div>
  );
};
