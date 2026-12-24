import type { Metadata } from "next";
import type { ReactElement } from "react";
import Link from "next/link";
import { MarketFooter } from "../_components/MarketFooter";
import { MarketHeader } from "../_components/MarketHeader";
import { getClientSession } from "@/shared/lib/clientSession";
import { getCore } from "@/shared/lib/core";
import { loadSearchData } from "../search/_lib/searchData";
import { removeFavoriteAction, removeSavedSearchAction, signOutClientAction } from "./_lib/accountActions";
import { LocalSaved } from "./_components/LocalSaved";
import { MergeSaved } from "./_components/MergeSaved";
import { OtpRequestForm } from "./_components/OtpRequestForm";
import { OtpVerifyForm } from "./_components/OtpVerifyForm";

export const instant = false;

export const metadata: Metadata = {
  title: "Your account",
  description: "Saved listings, saved searches and inquiry history on Datum.",
  robots: { index: false, follow: false },
};

const first = (value: string | string[] | undefined): string => (Array.isArray(value) ? (value[0] ?? "") : (value ?? ""));

const statusText = (status: string): string =>
  status === "NEW" ? "New" : status === "OPENED" ? "Opened" : status === "REPLIED" ? "Replied" : status === "CLOSED" ? "Closed" : "Spam";

const dayText = (date: Date): string =>
  new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric" }).format(date);

const Page = async ({ params, searchParams }: PageProps<"/[country]/account">): Promise<ReactElement> => {
  const [{ country }, query] = await Promise.all([params, searchParams]);
  const { market, markets, counts } = await loadSearchData(country, {});
  const core = getCore();
  const session = await getClientSession();

  const savedRefs = session ? await core.clientAccount.favorites(session.id, market.id) : [];
  const savedCards = session
    ? (await Promise.all(savedRefs.map((ref) => core.property.getByRef(market.id, ref)))).filter((card) => card != null)
    : [];
  const searches = session ? await core.clientAccount.savedSearches(session.id) : [];
  const history = session?.phone ? await core.clientAccount.inquiryHistory(session.phone) : [];

  const phone = first(query.phone);
  const sent = first(query.sent) === "1";

  return (
    <>
      <MarketHeader market={market} markets={markets} active="search" />
      <main className="page flex-1">
        <section className="pt-14 pb-6">
          <p className="label">Account · {market.name}</p>
          <h1 className="d2 mt-2">Your saved listings and searches.</h1>
          <p className="lead mt-3 max-w-[64ch]">
            {session
              ? `Signed in as ${session.name} · ${session.phone}.`
              : "Sign in with your phone number to keep saved listings, saved searches and your inquiry history in one place."}
          </p>
        </section>

        {session ? (
          <div className="flex flex-col gap-10 border-t border-ink pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <MergeSaved country={country} />
              <form action={signOutClientAction}>
                <input type="hidden" name="country" value={country} />
                <button type="submit" className="h-9 rounded-field border border-line-strong bg-raise px-3 text-[13px] text-ink-2 hover:border-ink hover:text-ink">
                  Sign out
                </button>
              </form>
            </div>

            <section>
              <h2 className="d3 m-0">Saved listings</h2>
              {savedCards.length === 0 ? (
                <p className="small mt-2 max-w-[64ch]">
                  Nothing saved yet. Use “Save listing” on a property page; signed-out saves in this browser
                  are merged here after you sign in.
                </p>
              ) : (
                <ul className="m-0 mt-3 list-none divide-y divide-line border-y border-line p-0">
                  {savedCards.map((card) => (
                    <li key={card.ref} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <Link href={`/${country}/property/${card.ref}`} className="text-[14.5px] [font-weight:520] text-ink underline underline-offset-[3px]">
                          {card.streetAddress}
                        </Link>
                        <p className="small m-0 mt-0.5">
                          <span className="data">{card.ref}</span> · {card.neighborhood ?? card.districtName} · {card.areaM2} m² ·{" "}
                          {card.dealType === "SALE" ? "Sale" : card.dealType === "RENT" ? "Rent" : card.dealType === "PRE_SALE" ? "Pre-sale" : "Exchange"}
                        </p>
                      </div>
                      <form action={removeFavoriteAction}>
                        <input type="hidden" name="country" value={country} />
                        <input type="hidden" name="ref" value={card.ref} />
                        <button type="submit" className="text-[13px] text-ink-2 underline underline-offset-[3px] hover:text-danger">
                          Remove
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h2 className="d3 m-0">Saved searches</h2>
              {searches.length === 0 ? (
                <p className="small mt-2 max-w-[64ch]">No saved searches yet. Save a search from the search page while signed in.</p>
              ) : (
                <ul className="m-0 mt-3 list-none divide-y divide-line border-y border-line p-0">
                  {searches.map((search) => (
                    <li key={search.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <Link href={`/${country}/search${search.query ? `?${search.query}` : ""}`} className="text-[14.5px] [font-weight:520] text-ink underline underline-offset-[3px]">
                          {search.label}
                        </Link>
                        <p className="small m-0 mt-0.5 data">{search.query ? `?${search.query}` : "all listings"}</p>
                      </div>
                      <form action={removeSavedSearchAction}>
                        <input type="hidden" name="country" value={country} />
                        <input type="hidden" name="id" value={search.id} />
                        <button type="submit" className="text-[13px] text-ink-2 underline underline-offset-[3px] hover:text-danger">
                          Remove
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h2 className="d3 m-0">Inquiry history</h2>
              {history.length === 0 ? (
                <p className="small mt-2 max-w-[64ch]">No inquiries from this phone yet.</p>
              ) : (
                <ul className="m-0 mt-3 list-none divide-y divide-line border-y border-line p-0">
                  {history.map((item) => (
                    <li key={item.id} className="py-3">
                      <p className="m-0 text-[14px]">
                        <Link href={`/${country}/property/${item.propertyRef}`} className="text-ink underline underline-offset-[3px]">
                          {item.streetAddress}
                        </Link>{" "}
                        <span className="small data">· {item.propertyRef} · {statusText(item.status)} · {dayText(item.createdAt)}</span>
                      </p>
                      {item.replyNote ? <p className="small m-0 mt-1">Reply note: {item.replyNote}</p> : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : (
          <div className="border-t border-ink pt-6">
            {sent && phone ? <OtpVerifyForm country={country} phone={phone} /> : <OtpRequestForm country={country} />}
            <LocalSaved country={country} />
          </div>
        )}
      </main>
      <MarketFooter market={market} counts={counts} />
    </>
  );
};

export default Page;
