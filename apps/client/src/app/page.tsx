import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCore } from "@/shared/lib/core";

// `/` resolves the market (remember cookie, edge country header, Accept-Language,
// then position order) and redirects to that market's home.
export const instant = false;

const Page = async () => {
  const cookieStore = await cookies();
  const headerList = await headers();
  const market = await getCore().country.resolveMarket({
    cookieCode: cookieStore.get("datum_market")?.value,
    headerCountry:
      headerList.get("x-vercel-ip-country") ?? headerList.get("cf-ipcountry"),
    acceptLanguage: headerList.get("accept-language"),
  });
  redirect(`/${market?.code ?? "ir"}`);
};

export default Page;
