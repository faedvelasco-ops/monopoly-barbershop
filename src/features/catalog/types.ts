export interface Service {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** Minor units (cents) to avoid floating point money. */
  priceCents: number;
  durationMinutes: number;
  active: boolean;
  featured: boolean;
}

export interface Barber {
  id: string;
  slug: string;
  name: string;
  role: string;
  bio: string;
  specialties: string[];
  active: boolean;
}

export interface ContactInfo {
  addressLines: string[];
  mapsQuery: string;
  phone: string;
  whatsapp: string;
  instagram: string;
}
