// The serialisable row shape every ledger on the client draws. Rows are built on the
// server from PropertyCard + the market's money config.
export type ListingSummary = {
  ref: string;
  href: string;
  title: string;
  sub: string;
  area: string;
  price: string;
  priceSub: string | null;
};
