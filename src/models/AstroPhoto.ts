export interface AstroPhoto {
  id: number;
  object: string;
  date: string;
  fileName: string;
  telescope: string;
  camera: string;
  filters: string;
  exposure: string;
  frames: number;
  totalExposure: string;
  processing?: string;
  description?: string;
}

export const thumbnailUrl = (photo: AstroPhoto) =>
  `${import.meta.env.BASE_URL}images/thumbnails/${photo.fileName}`;

export const originalUrl = (photo: AstroPhoto) =>
  `${import.meta.env.BASE_URL}images/originals/${photo.fileName}`;
