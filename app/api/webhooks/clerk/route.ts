import { Role } from "@prisma/client";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { prisma } from "@/lib/prisma";
import { clerkRoleToRole } from "@/lib/rbac";

type ClerkEvent = {
  id: string;
  type: string;
  data: Record<string, unknown>;
};

function stringValue(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

export async function POST(request: Request) {
  const secret = process.env.CLERK_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CLERK_WEBHOOK_SECRET is not configured." }, { status: 500 });
  }

  const body = await request.text();
  const headerStore = await headers();
  const svixId = headerStore.get("svix-id");
  const svixTimestamp = headerStore.get("svix-timestamp");
  const svixSignature = headerStore.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: "Missing Svix headers." }, { status: 400 });
  }

  let event: ClerkEvent;
  try {
    event = new Webhook(secret).verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature
    }) as ClerkEvent;
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  await prisma.webhookEvent.upsert({
    where: { externalId: event.id },
    update: { payload: event as object, processedAt: new Date() },
    create: {
      provider: "clerk",
      externalId: event.id,
      eventType: event.type,
      payload: event as object,
      processedAt: new Date()
    }
  });

  if (event.type === "user.created" || event.type === "user.updated") {
    const emailAddresses = Array.isArray(event.data.email_addresses) ? event.data.email_addresses : [];
    const primaryEmailId = stringValue(event.data.primary_email_address_id);
    const primaryEmail = emailAddresses.find((item) => typeof item === "object" && item && "id" in item && item.id === primaryEmailId) as { email_address?: string } | undefined;
    await prisma.user.upsert({
      where: { clerkUserId: String(event.data.id) },
      update: {
        email: primaryEmail?.email_address ?? `${String(event.data.id)}@clerk.local`,
        firstName: stringValue(event.data.first_name),
        lastName: stringValue(event.data.last_name),
        imageUrl: stringValue(event.data.image_url)
      },
      create: {
        clerkUserId: String(event.data.id),
        email: primaryEmail?.email_address ?? `${String(event.data.id)}@clerk.local`,
        firstName: stringValue(event.data.first_name),
        lastName: stringValue(event.data.last_name),
        imageUrl: stringValue(event.data.image_url)
      }
    });
  }

  if (event.type === "organization.created" || event.type === "organization.updated") {
    await prisma.organization.upsert({
      where: { externalId: String(event.data.id) },
      update: {
        name: stringValue(event.data.name) ?? "Organization",
        slug: stringValue(event.data.slug)
      },
      create: {
        externalId: String(event.data.id),
        name: stringValue(event.data.name) ?? "Organization",
        slug: stringValue(event.data.slug),
        settings: { create: {} }
      }
    });
  }

  if (event.type === "organizationMembership.created" || event.type === "organizationMembership.updated") {
    const publicUserData = event.data.public_user_data as { user_id?: string; identifier?: string } | undefined;
    const organizationData = event.data.organization as { id?: string } | undefined;
    const organization = await prisma.organization.findUnique({ where: { externalId: String(organizationData?.id ?? "") } });
    const user = publicUserData?.user_id
      ? await prisma.user.findUnique({ where: { clerkUserId: publicUserData.user_id } })
      : null;

    if (organization && user) {
      await prisma.membership.upsert({
        where: { organizationId_userId: { organizationId: organization.id, userId: user.id } },
        update: {
          role: clerkRoleToRole(stringValue(event.data.role)) as Role,
          status: "ACTIVE"
        },
        create: {
          organizationId: organization.id,
          userId: user.id,
          role: clerkRoleToRole(stringValue(event.data.role)) as Role,
          status: "ACTIVE"
        }
      });
    }
  }

  return NextResponse.json({ received: true });
}
