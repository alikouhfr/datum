import type { PropsWithChildren, ReactElement } from "react";
import { PlatformNav } from "./_components/PlatformNav";
import { platformRoleLabel, requirePlatformUser } from "./_lib/platformData";

const PlatformLayout = async ({ children }: PropsWithChildren): Promise<ReactElement> => {
  const user = await requirePlatformUser();
  return (
    <div className="min-h-svh">
      <PlatformNav userName={user.name} roleLabel={platformRoleLabel(user.role)} />
      <main className="mx-auto max-w-[1280px] px-6 pt-8 pb-16 max-[720px]:px-4">{children}</main>
    </div>
  );
};

export default PlatformLayout;
