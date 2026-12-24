import { redirect } from "next/navigation";
import type { UserRole } from "@datum/contracts";
import { auth } from "@/auth";
import { roleLabel } from "@/shared/lib/listing";

export type PlatformUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export const requirePlatformUser = async (): Promise<PlatformUser> => {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) redirect("/login");
  if (user.role !== "PLATFORM_ADMIN") redirect("/");
  return {
    id: user.id,
    name: user.name ?? "",
    email: user.email ?? "",
    role: user.role,
  };
};

export const platformRoleLabel = roleLabel;
