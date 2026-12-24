import bcrypt from "bcryptjs";
import { describe, expect, it, vi } from "vitest";
import { createAccountService } from "./account-service";
import type { AccountRepository, AuthUserRecord } from "../ports/account-repository";

const hash = await bcrypt.hash("datum-demo-2025", 4);

const record = (overrides: Partial<AuthUserRecord> = {}): AuthUserRecord => ({
  id: "u-1",
  name: "Nima Daneshvar",
  email: "nima@daneshvar.example",
  role: "AGENCY_ADMIN",
  agencyId: "agency-1",
  agencyName: "Daneshvar Properties",
  passwordHash: hash,
  deletedAt: null,
  ...overrides,
});

const repoWith = (row: AuthUserRecord | null): AccountRepository & { touchLogin: ReturnType<typeof vi.fn> } => ({
  findByEmail: vi.fn(async () => row),
  touchLogin: vi.fn(async () => undefined),
});

describe("account credentials", () => {
  it("returns the user with agency claim on a matching password and records the login", async () => {
    const repository = repoWith(record());
    const service = createAccountService(repository);
    const user = await service.verifyCredentials("  Nima@Daneshvar.example ", "datum-demo-2025");
    expect(user).toEqual({
      id: "u-1",
      name: "Nima Daneshvar",
      email: "nima@daneshvar.example",
      role: "AGENCY_ADMIN",
      agencyId: "agency-1",
      agencyName: "Daneshvar Properties",
    });
    expect(repository.findByEmail).toHaveBeenCalledWith("nima@daneshvar.example");
    expect(repository.touchLogin).toHaveBeenCalledTimes(1);
  });

  it("rejects a wrong password, an unknown email, a deleted user, a client account and a hash-less row", async () => {
    expect(await createAccountService(repoWith(record())).verifyCredentials("nima@daneshvar.example", "nope")).toBeNull();
    expect(await createAccountService(repoWith(null)).verifyCredentials("nima@daneshvar.example", "datum-demo-2025")).toBeNull();
    expect(
      await createAccountService(repoWith(record({ deletedAt: new Date() }))).verifyCredentials("nima@daneshvar.example", "datum-demo-2025"),
    ).toBeNull();
    expect(
      await createAccountService(repoWith(record({ role: "CLIENT", passwordHash: hash }))).verifyCredentials("nima@daneshvar.example", "datum-demo-2025"),
    ).toBeNull();
    expect(
      await createAccountService(repoWith(record({ passwordHash: null }))).verifyCredentials("nima@daneshvar.example", "datum-demo-2025"),
    ).toBeNull();
  });

  it("never touches the login timestamp on a failure", async () => {
    const repository = repoWith(record());
    await createAccountService(repository).verifyCredentials("nima@daneshvar.example", "wrong");
    expect(repository.touchLogin).not.toHaveBeenCalled();
  });
});
