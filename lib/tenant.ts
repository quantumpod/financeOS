import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { isLocalAuthMode } from "@/lib/auth-mode";
import { prisma } from "@/lib/prisma";
import { clerkRoleToRole } from "@/lib/rbac";

export async function getTenant() {
  if (isLocalAuthMode()) {
    const user = await prisma.user.upsert({
      where: { clerkUserId: "local-dev-user" },
      update: {
        email: "local@financeos.ai",
        firstName: "Local",
        lastName: "User"
      },
      create: {
        clerkUserId: "local-dev-user",
        email: "local@financeos.ai",
        firstName: "Local",
        lastName: "User",
        settings: {
          create: {}
        }
      }
    });

    const organization = await prisma.organization.upsert({
      where: { externalId: "local-dev-organization" },
      update: { name: "Local Workspace", slug: "local-workspace" },
      create: {
        externalId: "local-dev-organization",
        name: "Local Workspace",
        slug: "local-workspace",
        settings: {
          create: {}
        }
      }
    });

    const membership = await prisma.membership.upsert({
      where: {
        organizationId_userId: {
          organizationId: organization.id,
          userId: user.id
        }
      },
      update: { role: "OWNER" },
      create: {
        organizationId: organization.id,
        userId: user.id,
        role: "OWNER"
      }
    });

    return {
      user,
      organization,
      membership,
      userId: user.id,
      organizationId: organization.id,
      role: membership.role
    };
  }

  const session = await auth();

  if (!session.userId) {
    redirect("/sign-in");
  }

  const clerkUser = await currentUser();
  const email = clerkUser?.emailAddresses.find((item) => item.id === clerkUser.primaryEmailAddressId)?.emailAddress;
  const organizationExternalId = session.orgId ?? `personal_${session.userId}`;
  const organizationName = session.orgSlug ?? clerkUser?.fullName ?? "Personal Workspace";

  const user = await prisma.user.upsert({
    where: { clerkUserId: session.userId },
    update: {
      email: email ?? `${session.userId}@clerk.local`,
      firstName: clerkUser?.firstName,
      lastName: clerkUser?.lastName,
      imageUrl: clerkUser?.imageUrl
    },
    create: {
      clerkUserId: session.userId,
      email: email ?? `${session.userId}@clerk.local`,
      firstName: clerkUser?.firstName,
      lastName: clerkUser?.lastName,
      imageUrl: clerkUser?.imageUrl
    }
  });

  const organization = await prisma.organization.upsert({
    where: { externalId: organizationExternalId },
    update: { name: organizationName },
    create: {
      externalId: organizationExternalId,
      name: organizationName,
      settings: {
        create: {}
      }
    }
  });

  const membership = await prisma.membership.upsert({
    where: {
      organizationId_userId: {
        organizationId: organization.id,
        userId: user.id
      }
    },
    update: {
      role: session.orgId ? clerkRoleToRole(session.orgRole) : "OWNER"
    },
    create: {
      organizationId: organization.id,
      userId: user.id,
      role: session.orgId ? clerkRoleToRole(session.orgRole) : "OWNER"
    }
  });

  return {
    user,
    organization,
    membership,
    userId: user.id,
    organizationId: organization.id,
    role: membership.role
  };
}
