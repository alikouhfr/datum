import type { ReactElement } from "react";
import { LedgerHead, LedgerRow, LedgerTable } from "@datum/ui";
import type { ListingLedgerProps } from "./listingLedger.types";

// Shared ledger for home, search, agency and the property page's "more from" needs.
// Rows link to the property page; when a parent passes onHover (search), the row
// reports hover/focus so the map pin can follow.
export const ListingLedger = ({
  listings,
  selectedRef,
  onHover,
}: ListingLedgerProps): ReactElement => (
  <LedgerTable>
    <LedgerHead />
    {listings.map((listing, index) => (
      <LedgerRow
        key={listing.ref}
        rowId={`listing-${listing.ref}`}
        index={String(index + 1).padStart(2, "0")}
        selected={selectedRef === listing.ref}
        href={listing.href}
        title={listing.title}
        sub={listing.sub}
        area={listing.area}
        price={listing.price}
        priceSub={listing.priceSub ?? undefined}
        onHover={onHover ? () => onHover(listing.ref) : undefined}
      />
    ))}
  </LedgerTable>
);
