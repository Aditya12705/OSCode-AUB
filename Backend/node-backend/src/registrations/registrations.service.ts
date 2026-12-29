import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { nowLocal, formatLocalDateTime } from '../common/datetime.js';
import {
  eventNotFound,
  eventRegistrationConflict,
  eventRegistrationNotFound,
  userNotFound,
} from '../common/exceptions.js';

export interface EventRegistrationResponse {
  registrationId: number;
  eventId: number;
  eventTitle: string;
  eventStartAt: string;
  registeredAt: string;
  status: string;
}

function toResponse(
  registration: {
    registration_id: bigint;
    event_id: bigint;
    registered_at: Date;
    status: string;
  },
  event: { title: string; start_at: Date },
): EventRegistrationResponse {
  return {
    registrationId: Number(registration.registration_id),
    eventId: Number(registration.event_id),
    eventTitle: event.title,
    eventStartAt: formatLocalDateTime(event.start_at),
    registeredAt: formatLocalDateTime(registration.registered_at),
    status: registration.status,
  };
}

@Injectable()
export class RegistrationsService {
  constructor(private readonly prisma: PrismaService) {}

  async register(
    eventId: number,
    userId: string,
  ): Promise<EventRegistrationResponse> {
    const user = await this.prisma.public_users.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw userNotFound();
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT event_id FROM public.events WHERE event_id = ${BigInt(eventId)} FOR UPDATE`;
      const event = await tx.events.findUnique({
        where: { event_id: BigInt(eventId) },
      });
      if (!event) {
        throw eventNotFound(eventId);
      }
      if (event.status !== 'PUBLISHED') {
        throw eventRegistrationConflict('This event is not open for registration');
      }
      if (
        !event.registration_override &&
        event.registration_deadline !== null &&
        nowLocal().getTime() > event.registration_deadline.getTime()
      ) {
        throw eventRegistrationConflict('The registration deadline has passed');
      }
      const existing = await tx.event_registrations.findUnique({
        where: {
          event_id_user_id: { event_id: BigInt(eventId), user_id: userId },
        },
      });
      if (existing) {
        throw eventRegistrationConflict(
          'You are already registered for this event',
        );
      }
      if (event.capacity !== null) {
        const count = await tx.event_registrations.count({
          where: { event_id: BigInt(eventId) },
        });
        if (count >= event.capacity) {
          throw eventRegistrationConflict(
            'This event has reached its registration capacity',
          );
        }
      }
      const now = nowLocal();
      const registration = await tx.event_registrations.create({
        data: {
          event_id: BigInt(eventId),
          user_id: userId,
          status: 'CONFIRMED',
          registered_at: now,
          created_at: now,
          updated_at: now,
          version: 0,
        },
      });
      return toResponse(registration, event);
    });
  }

  async getMyRegistration(
    eventId: number,
    userId: string,
  ): Promise<EventRegistrationResponse> {
    const registration = await this.prisma.event_registrations.findUnique({
      where: { event_id_user_id: { event_id: BigInt(eventId), user_id: userId } },
      include: { events: true },
    });
    if (!registration) {
      throw eventRegistrationNotFound();
    }
    return toResponse(registration, registration.events);
  }

  async cancelMyRegistration(eventId: number, userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT event_id FROM public.events WHERE event_id = ${BigInt(eventId)} FOR UPDATE`;
      const event = await tx.events.findUnique({
        where: { event_id: BigInt(eventId) },
      });
      if (!event) {
        throw eventNotFound(eventId);
      }
      if (
        !event.registration_override &&
        event.registration_deadline.getTime() < nowLocal().getTime()
      ) {
        throw new Error('Registration deadline has expired');
      }
      const registration = await tx.event_registrations.findUnique({
        where: {
          event_id_user_id: { event_id: BigInt(eventId), user_id: userId },
        },
      });
      if (!registration) {
        throw eventRegistrationNotFound();
      }
      await tx.event_registrations.delete({
        where: { registration_id: registration.registration_id },
      });
    });
  }
}
