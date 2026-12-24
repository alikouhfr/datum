"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { otpRequestSchema, otpVerifySchema, savedSearchInputSchema } from "@datum/contracts";
import { getCore } from "@/shared/lib/core";
import {
  CLIENT_SESSION_COOKIE,
  createSessionToken,
  getClientSession,
  sessionCookieOptions,
} from "@/shared/lib/clientSession";
import type { AccountFormState, MergeFavoritesResult } from "./accountAction.types";

const countryCode = (value: FormDataEntryValue | null): string => {
  const text = String(value ?? "");
  return /^[a-z]{2}$/.test(text) ? text : "ir";
};

const accountPath = (code: string): string => `/${code}/account`;

export const requestOtpAction = async (_previous: AccountFormState, formData: FormData): Promise<AccountFormState> => {
  const code = countryCode(formData.get("country"));
  const parsed = otpRequestSchema.safeParse({ phone: formData.get("phone") ?? "" });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Enter a valid phone number." };
  }
  await getCore().clientAccount.requestOtp(parsed.data.phone);
  redirect(`${accountPath(code)}?phone=${encodeURIComponent(parsed.data.phone)}&sent=1`);
};

export const verifyOtpAction = async (_previous: AccountFormState, formData: FormData): Promise<AccountFormState> => {
  const code = countryCode(formData.get("country"));
  const parsed = otpVerifySchema.safeParse({
    phone: formData.get("phone") ?? "",
    code: formData.get("code") ?? "",
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Enter the 6-digit code." };
  }
  const user = await getCore().clientAccount.verifyOtp(parsed.data.phone, parsed.data.code);
  if (!user) {
    return { status: "error", message: "That code is wrong or has expired. Request a new code and try again." };
  }
  const jar = await cookies();
  jar.set(
    CLIENT_SESSION_COOKIE,
    createSessionToken({ id: user.id, name: user.name, email: user.email, phone: user.phone ?? "" }),
    sessionCookieOptions(),
  );
  redirect(accountPath(code));
};

export const signOutClientAction = async (formData: FormData): Promise<void> => {
  const code = countryCode(formData.get("country"));
  const jar = await cookies();
  jar.delete(CLIENT_SESSION_COOKIE);
  redirect(accountPath(code));
};

// Called from the account page's client merge component with the anonymous localStorage refs.
export const mergeFavoritesAction = async (country: string, refs: string[]): Promise<MergeFavoritesResult> => {
  const code = /^[a-z]{2}$/.test(country) ? country : "ir";
  const session = await getClientSession();
  if (!session) return { refs: [] };
  const core = getCore();
  const market = await core.country.getMarket(code);
  if (!market) return { refs: [] };
  const cleaned = refs
    .map((ref) => ref.trim().toUpperCase())
    .filter((ref) => /^[A-Z]{1,3}-\d{1,6}$/.test(ref))
    .slice(0, 50);
  const merged = await core.clientAccount.mergeFavorites(session.id, market.id, cleaned);
  revalidatePath(accountPath(code));
  return { refs: merged };
};

export const removeFavoriteAction = async (formData: FormData): Promise<void> => {
  const code = countryCode(formData.get("country"));
  const ref = String(formData.get("ref") ?? "").toUpperCase();
  const session = await getClientSession();
  if (!session) redirect(accountPath(code));
  const core = getCore();
  const market = await core.country.getMarket(code);
  if (market && ref) await core.clientAccount.removeFavorite(session.id, market.id, ref);
  revalidatePath(accountPath(code));
  redirect(accountPath(code));
};

export const saveSearchAction = async (_previous: AccountFormState, formData: FormData): Promise<AccountFormState> => {
  const session = await getClientSession();
  if (!session) return { status: "error", message: "Sign in with your phone to save searches." };
  const parsed = savedSearchInputSchema.safeParse({
    label: formData.get("label") ?? "",
    query: formData.get("query") ?? "",
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the search name." };
  }
  const core = getCore();
  await core.clientAccount.addSavedSearch(session.id, parsed.data.label, parsed.data.query);
  const code = countryCode(formData.get("country"));
  revalidatePath(accountPath(code));
  return { status: "success", message: "Search saved to your account." };
};

export const removeSavedSearchAction = async (formData: FormData): Promise<void> => {
  const code = countryCode(formData.get("country"));
  const id = String(formData.get("id") ?? "");
  const session = await getClientSession();
  if (!session) redirect(accountPath(code));
  if (id) await getCore().clientAccount.removeSavedSearch(session.id, id);
  revalidatePath(accountPath(code));
  redirect(accountPath(code));
};
