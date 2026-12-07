import type { Characteristics } from "./types";

export interface WfrpCareerSecondary {
  attacks: number;
  wounds: number;
  mag: number;
}

export interface WfrpCareerData {
  type: "basic" | "advanced";
  role: string;
  advances: Characteristics;
  secondary: WfrpCareerSecondary;
  entries: string[];
  exits: string[];
}

import CAREER_DATA_BASIC_RAW from "./careers-data-basic.json";
import CAREER_DATA_ADVANCED_RAW from "./careers-data-advanced.json";

// Les littéraux JSON sont élargis en `string` par TypeScript : on retype une
// seule fois ici plutôt que de dupliquer les unions dans chaque fichier de données.
const CAREER_DATA_BASIC =
  CAREER_DATA_BASIC_RAW as unknown as Record<string, WfrpCareerData>;
const CAREER_DATA_ADVANCED =
  CAREER_DATA_ADVANCED_RAW as unknown as Record<string, WfrpCareerData>;

export const CAREER_DATA: Record<string, WfrpCareerData> = {
  ...CAREER_DATA_BASIC,
  ...CAREER_DATA_ADVANCED,
};

export function getCareerData(name: string): WfrpCareerData | undefined {
  return CAREER_DATA[name];
}

export function getAllCareerNames(): string[] {
  return Object.keys(CAREER_DATA).sort();
}

export function getBasicCareerNames(): string[] {
  return Object.keys(CAREER_DATA_BASIC_RAW).sort();
}
