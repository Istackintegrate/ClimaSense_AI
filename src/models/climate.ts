/** One calendar month of a place's typical weather, averaged over the past ten years. */
export interface ClimateMonth {
  month: number; // 1-12
  tempMean: number; // °C
  tempMin: number;
  tempMax: number;
  rain: number; // mm in the month
  et0: number; // mm crops would use in the month
  frostDays: number; // days below 0 °C
  hotDays: number; // days at 35 °C or more
  /** Warm enough to grow crops (mean 10 °C or more). */
  growing: boolean;
  /** Growing, but rain covers less than half of what crops use: plan to water. */
  needsWater: boolean;
  frost: boolean;
  heat: boolean;
  /** Among the place's wettest months. */
  wet: boolean;
  /** Warm and wet: mosquito season in places where malaria or dengue occur. */
  mosquito: boolean;
  cold: boolean;
}

export interface ClimateReport {
  lat: number;
  lon: number;
  years: string; // e.g. "2016-2025"
  months: ClimateMonth[];
}
