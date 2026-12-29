import { formatLocalDateTime } from '../common/datetime.js';
import { notFound } from '../common/exceptions.js';

export const EVENT_INCLUDE = {
  event_speakers: { orderBy: { speaker_id: 'asc' } },
  event_hosts: {
    orderBy: { user_id: 'asc' },
    include: {
      users: {
        include: { profiles: true },
      },
    },
  },
} as const;

export interface EventSpeakerResponse {
  speakerId: number;
  name: string;
  designation: string | null;
  organisation: string | null;
  imageUrl: string | null;
}

export interface HostProfileResponse {
  user_id: string;
  host_name: string | null;
  img_url: string | null;
}

export interface EventResponse {
  walkIn: boolean;
  eventId: number;
  title: string;
  description: string | null;
  venue: string;
  hostedBy: HostProfileResponse[];
  hostDescription: string | null;
  startAt: string;
  endAt: string;
  registrationDeadline: string;
  registrationOverride: boolean;
  capacity: number | null;
  total_registered: number;
  bannerUrl: string | null;
  status: string;
  createdBy: string;
  speakers: EventSpeakerResponse[];
  createdAt: string;
  updatedAt: string;
}

interface EventRow {
  walk_in?: boolean;
  event_id: bigint;
  title: string;
  description: string | null;
  venue: string;
  host_description: string | null;
  start_at: Date;
  end_at: Date;
  registration_deadline: Date;
  registration_override?: boolean;
  capacity: number | null;
  banner_url: string | null;
  status: string;
  created_by: string;
  created_at: Date;
  updated_at: Date;
  event_speakers: Array<{
    speaker_id: bigint;
    name: string;
    designation: string | null;
    organisation: string | null;
    image_url: string | null;
  }>;
  event_hosts: Array<{
    user_id: string;
    users: {
      profiles: { full_name: string; avatar_url: string | null } | null;
    };
  }>;
}

export function toEventResponse(
  event: EventRow,
  totalRegistered: number,
): EventResponse {
  const hostedBy = event.event_hosts.map((host) => {
    const profile = host.users.profiles;
    return {
      user_id: host.user_id,
      host_name: profile?.full_name ?? null,
      img_url: profile?.avatar_url ?? null,
    };
  });
  return {
    eventId: Number(event.event_id),
    walkIn: event.walk_in === true,
    title: event.title,
    description: event.description,
    venue: event.venue,
    hostedBy,
    hostDescription: event.host_description,
    startAt: formatLocalDateTime(event.start_at),
    endAt: formatLocalDateTime(event.end_at),
    registrationDeadline: formatLocalDateTime(event.registration_deadline),
    registrationOverride: event.registration_override === true,
    capacity: event.capacity,
    total_registered: totalRegistered,
    bannerUrl: event.banner_url,
    status: event.status,
    createdBy: event.created_by,
    speakers: event.event_speakers.map((speaker) => ({
      speakerId: Number(speaker.speaker_id),
      name: speaker.name,
      designation: speaker.designation,
      organisation: speaker.organisation,
      imageUrl: speaker.image_url,
    })),
    createdAt: formatLocalDateTime(event.created_at),
    updatedAt: formatLocalDateTime(event.updated_at),
  };
}

export function toSpeakerResponse(speaker: {
  speaker_id: bigint;
  name: string;
  designation: string | null;
  organisation: string | null;
  image_url: string | null;
}): EventSpeakerResponse {
  return {
    speakerId: Number(speaker.speaker_id),
    name: speaker.name,
    designation: speaker.designation,
    organisation: speaker.organisation,
    imageUrl: speaker.image_url,
  };
}

export function assertEventExists<T>(value: T | null, eventId: number): T {
  if (!value) {
    throw notFound('EVENT_NOT_FOUND', `Event not found: ${eventId}`);
  }
  return value;
}
