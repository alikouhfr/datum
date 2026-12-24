import type { ReactElement } from "react";
import { getCore } from "@/shared/lib/core";
import { requirePlatformUser } from "../_lib/platformData";
import { MarketForm } from "./_components/MarketForm";

export const instant = false;

const Page = async (): Promise<ReactElement> => {
  await requirePlatformUser();
  const markets = await getCore().platform.markets();

  return (
    <>
      <p className="label m-0">Platform admin</p>
      <h1 className="d2 mt-1.5">Markets</h1>
      <p className="small mt-2 max-w-[72ch]">
        Each market row drives the client app: currency and minor units format every amount, direction
        and default locale travel with the market, enabled deal types control the search chips, and the
        picker order sets the order of the switcher.
      </p>

      <div className="mt-8 flex flex-col gap-10">
        {markets.map((market) => (
          <MarketForm key={market.id} market={market} />
        ))}
      </div>
    </>
  );
};

export default Page;
