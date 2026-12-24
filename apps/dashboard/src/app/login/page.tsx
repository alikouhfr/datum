import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Brand } from "@datum/ui";
import { pickSearchParam } from "@/shared/lib/searchParams";
import { LoginForm } from "./_components/LoginForm";

export const instant = false;

export const metadata: Metadata = { title: "Sign in" };

const Page = async ({ searchParams }: PageProps<"/login">): Promise<ReactElement> => {
  const params = await searchParams;
  const callbackUrl = pickSearchParam(params, "callbackUrl") ?? pickSearchParam(params, "from") ?? "/";

  return (
    <main className="grid min-h-svh place-items-center px-4 py-12">
      <div className="w-full max-w-[400px]">
        <Brand href="/" />
        <p className="label mt-10">Agency dashboard</p>
        <h1 className="d2 mt-1.5">Sign in</h1>
        <p className="small mt-2 max-w-[40ch]">
          Sign in with the account your office issued. Listings, models and inquiries stay inside
          your agency.
        </p>
        <LoginForm callbackUrl={callbackUrl} />
      </div>
    </main>
  );
};

export default Page;
