export type EventStatus = "DRAFT" | "UPCOMING" | "PUBLISHED" | "CANCELLED" | "COMPLETED";

export type EventSpeaker = {
  speakerId: number;
  name: string;
  designation: string | null;
  organisation: string | null;
  imageUrl: string | null;
};

export type EventHost = {
  host_name: string;
  img_url: string | null;
};

export type OsCodeEvent = {
  walkIn?: boolean;
  eventId: number;
  title: string;
  description: string | null;
  venue: string;
  hostedBy: EventHost[];
  hostDescription: string | null;
  startAt: string;
  endAt: string;
  registrationDeadline: string;
  registrationOverride?: boolean;
  capacity: number | null;
  total_registered?: number | null;
  bannerUrl: string | null;
  /** Additional event gallery images. Optional until the backend exposes multi-image fields. */
  images?: string[] | null;
  status: EventStatus;
  createdBy: string;
  speakers: EventSpeaker[];
  createdAt: string;
  updatedAt: string;
};

export type EventPage = {
  content: OsCodeEvent[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type EventInput = {
  title: string;
  description: string | null;
  venue: string;
  hostedBy: string[];
  hostDescription: string | null;
  startAt: string;
  endAt: string;
  registrationDeadline: string;
  registrationOverride?: boolean;
  capacity: number | null;
  status: EventStatus;
};

export type EventCreateInput = Omit<EventInput, "status"> & {
  status: "DRAFT" | "UPCOMING";
};

export type EventSpeakerInput = {
  name: string;
  designation: string | null;
  organisation: string | null;
};
