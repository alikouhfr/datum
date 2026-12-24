"use client";

import type { FormEvent, ReactElement } from "react";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { Button, Field, Input } from "@datum/ui";
import { safeTarget } from "@/shared/lib/safeTarget";
import type { LoginFormProps } from "./loginForm.types";

export const LoginForm = ({ callbackUrl }: LoginFormProps): ReactElement => {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [pending, setPending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await signIn("credentials", { email, password, redirect: false });
    if (!result || result.error) {
      setPending(false);
      setError("That email and password do not match an agency account.");
      return;
    }
    window.location.assign(safeTarget(callbackUrl));
  };

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4 border-t border-ink pt-6" noValidate>
      <Field label="Email" htmlFor="login-email">
        <Input
          id="login-email"
          type="email"
          name="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field label="Password" htmlFor="login-password">
        <Input
          id="login-password"
          type="password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      {error ? (
        <p role="alert" className="m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
          {error}
        </p>
      ) : null}
      <Button type="submit" variant="primary" disabled={pending} className="mt-1 w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
};
