import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { serializeUser, userWithCountsSelect } from "@/lib/serializers";
import { getLocale } from "@/lib/i18n-server";
import { translate } from "@/lib/i18n";
import AppShell from "@/components/AppShell";
import UsersClient from "@/components/admin/UsersClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: translate(locale, "meta.users") };
}

export default async function AdminUsersPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");

  const users = await prisma.user.findMany({
    select: userWithCountsSelect,
    orderBy: { createdAt: "asc" },
  });

  return (
    <AppShell user={user}>
      <UsersClient initialUsers={users.map(serializeUser)} currentUserId={user.id} />
    </AppShell>
  );
}
