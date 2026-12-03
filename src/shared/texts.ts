type RuleIdKey =
  | "R-VIS"
  | "R-CEIL"
  | "R-CEIL-ALT"
  | "R-WIND"
  | "R-GUST"
  | "R-GUST-SPREAD"
  | "R-TS"
  | "R-ICE"
  | "R-FZRA"
  | "R-DAYLIGHT";

function formatKmDecimal(km: number): string {
  return (Math.floor(km * 10) / 10).toFixed(1).replace(".", ",");
}

const unknownParam: Record<RuleIdKey, string> = {
  "R-VIS": "widzialność",
  "R-CEIL": "pułap chmur",
  "R-CEIL-ALT": "separacja od chmur",
  "R-WIND": "wiatr średni",
  "R-GUST": "porywy",
  "R-GUST-SPREAD": "porywy − wiatr",
  "R-TS": "burza",
  "R-ICE": "oblodzenie",
  "R-FZRA": "opad marznący",
  "R-DAYLIGHT": "pora dnia",
};

export const texts = {
  app: {
    name: "HeliRoute",
    tagline: "Pogoda na trasie VFR",
    pageTitle: "HeliRoute · Planer",
    logoLink: "HeliRoute — strona główna",
  },

  timeFormat: {
    groupLabel: "Format czasu",
    local: "Czas lokalny",
    utc: "UTC (Z)",
  },

  safetyBanner: {
    lead: "Narzędzie poglądowe.",
    body: "Nie zastępuje oficjalnego briefingu meteorologicznego ani decyzji pilota dowódcy.",
    thresholdsMark: "Progi: wartości demonstracyjne",
  },

  planner: {
    formLabel: "Formularz trasy",
    heading: "Nowa trasa",
    intro:
      "Lot w linii prostej z A do B. Pogodę oceniamy dla momentu, w którym będziesz nad każdym punktem trasy.",
    routeLegend: "Trasa",
    pointStart: "Punkt startu",
    pointEnd: "Punkt lądowania",
    swapPoints: "Zamień A i B",
    useMapA: "Wskaż punkt A na mapie",
    useMapB: "Wskaż punkt B na mapie",
    useMap: "Użyj mapy",
    flightLegend: "Parametry lotu",
    departureLegend: "Czas odlotu",
    departureNow: "Teraz",
    departureScheduled: "Wybrany termin",
    departureHint(maxAheadH: number): string {
      return `Od teraz do +${maxAheadH} h`;
    },
    cruiseSpeed: "Prędkość przelotowa",
    cruiseSpeedUnit: "kt",
    cruiseSpeedHint(minKt: number, maxKt: number): string {
      return `Zakres ${minKt}–${maxKt} kt`;
    },
    cruiseAltitude: "Wysokość przelotu",
    cruiseAltitudeUnit: "ft AGL",
    cruiseAltitudeHint(minFt: number, maxFt: number): string {
      return `Zakres ${minFt}–${maxFt} ft AGL`;
    },
    profile: "Profil minimów",
    profileHint: "Progi dema — nie ustawienia operacyjne.",
    submit: "Sprawdź trasę",
    submitHint(
      pointCount: number,
      stepKm: number,
      stationRadiusKm: number,
    ): string {
      return `Pobierzemy prognozę godzinową dla ${pointCount} punktów oraz METAR/TAF lotnisk w promieniu ${stationRadiusKm} km od A i B.`;
    },
    summaryDistance: "Dystans",
    summaryCourse: "Kurs rzeczywisty",
    summaryFlightTime: "Czas lotu",
    summaryPoints: "Punkty próbkowania",
    summaryCourseDetail: "stały, bez wiatru",
    summaryPointsDetail(stepKm: number, segmentCount: number): string {
      const rules = new Intl.PluralRules("pl-PL");
      const label =
        rules.select(segmentCount) === "one" ? "odcinek" : "odcinków";
      return `co ${stepKm} km, ${segmentCount} ${label}`;
    },
    mapDragHint:
      "Przeciągnij marker A lub B, aby zmienić trasę. Zmiana unieważnia poprzedni wynik.",
    mapEmptyTitle: "Kliknij na mapie punkt startu",
    mapEmptyBody: "albo wyszukaj miejscowość lub kod ICAO w panelu",
    mapLegend: "Podgląd",
    mapLegendRoute: "Trasa przed oceną",
    mapLegendSample: "Punkt próbkowania",
    mapZoomIn: "Przybliż mapę",
    mapZoomOut: "Oddal mapę",
    loadingTitle(pointCount: number): string {
      return `Pobieram pogodę dla ${pointCount} punktów…`;
    },
    loadingStepRoute(distanceKm: number, pointCount: number): string {
      return `Wyznaczono trasę: ${Math.round(distanceKm)} km, ${pointCount} punktów`;
    },
    loadingStepModel: "Prognoza modelowa (Open-Meteo)",
    loadingStepMetar: "METAR/TAF dla A i B",
    errorTitle: "Nie udało się pobrać pogody",
    errorBody:
      "Źródło główne i zapasowe nie odpowiadają. Twoja trasa i parametry zostały zachowane.",
    errorRetry: "Spróbuj ponownie",
    errorBackToForm: "Wróć do formularza",
  },

  profiles: {
    standardVfr: "Standardowy VFR",
    conservative: "Konserwatywny",
  },

  status: {
    GO: "Można lecieć",
    MARGINAL: "Warunki graniczne",
    NO_GO: "Nie lecieć",
    UNKNOWN: "Brak danych",
    incompleteData: "Niepełne dane",
  },

  sourceBadge: {
    MODEL: "Model",
    METAR: "METAR",
    TAF: "TAF",
    ESTIMATED: "Szacowane",
    NONE: "Brak",
  },

  result: {
    panelLabel: "Wynik oceny trasy",
    editRoute: "Edytuj trasę",
    verdictTitle: "Werdykt dla trasy",
    distance: "Dystans",
    flightTime: "Czas lotu",
    flightTimeDetail(speedKt: number): string {
      return `bez wiatru, ${speedKt} kt`;
    },
    trueCourse: "Kurs rzeczywisty",
    trueCourseDetail: "ortodroma",
    landingEta: "Lądowanie (ETA B)",
    segmentsTitle: "Odcinki trasy",
    segmentsRange(totalKm: number): string {
      return `A 0 km → B ${totalKm} km`;
    },
    heading(fromLabel: string, toLabel: string): string {
      return `${fromLabel} → ${toLabel}`;
    },
  subline(
    fromIcao: string | undefined,
    toIcao: string | undefined,
    departureLine: string,
    speedKt: number,
    altitudeFt: number,
  ): string {
    const codes =
      fromIcao && toIcao
        ? `${fromIcao} → ${toIcao}`
        : fromIcao ?? toIcao ?? "trasa";
    return `${codes} · odlot ${departureLine} · ${speedKt} kt · ${altitudeFt} ft AGL`;
  },
    verdictSummaryGo(segmentCount: number, profileName: string): string {
      return `Wszystkie ${segmentCount} odcinków w normie dla profilu ${profileName}.`;
    },
    verdictSummaryMarginal: "Warunki graniczne na części trasy. Sprawdź główne przyczyny.",
    verdictSummaryNoGo: "Minima przekroczone na trasie. Sprawdź główne przyczyny.",
    verdictSummaryUnknown:
      "Brak prognozy dla części trasy. Werdykt opiera się na dostępnych danych.",
  },

  validation: {
    routeTooShort(km: number, minKm: number): string {
      return `Punkty startu i lądowania są zbyt blisko (${formatKmDecimal(km)} km). Minimum to ${minKm} km.`;
    },
    routeTooLong(km: number, maxKm: number): string {
      return `Trasa ma ${Math.ceil(km)} km. Maksymalny zasięg to ${maxKm} km.`;
    },
    departureTime(maxAheadH: number): string {
      return `Wybierz czas od teraz do +${maxAheadH} h.`;
    },
    departureTimeFormat: "Podaj czas odlotu w UTC (ISO 8601).",
    cruiseSpeed(minKt: number, maxKt: number): string {
      return `Prędkość przelotowa musi mieścić się w zakresie ${minKt}–${maxKt} kt.`;
    },
    cruiseAltitude(minFt: number, maxFt: number): string {
      return `Wysokość przelotu musi mieścić się w zakresie ${minFt}–${maxFt} ft AGL.`;
    },
    coordinates: "Podaj poprawne współrzędne punktu.",
    missingPoint: "Wybierz punkt na trasie.",
    pointLabel: "Podaj nazwę punktu.",
    profileId: "Wybierz profil minimów.",
    searchPhrase(minLength: number): string {
      return `Wpisz co najmniej ${minLength} znaki.`;
    },
    stationRadius(maxKm: number): string {
      return `Promień musi być liczbą większą od 0 i nie większą niż ${maxKm} km.`;
    },
    bodyNotJson: "Treść żądania nie jest poprawnym JSON.",
    scenario: "Nieznany scenariusz demonstracyjny.",
  },

  api: {
    errors: {
      VALIDATION_ERROR: "Dane żądania są niepoprawne.",
      ROUTE_TOO_SHORT: "Punkty startu i lądowania są zbyt blisko.",
      ROUTE_TOO_LONG: "Trasa przekracza maksymalny zasięg.",
      WEATHER_PROVIDER_UNAVAILABLE:
        "Źródło główne i zapasowe nie odpowiadają. Spróbuj ponownie za chwilę.",
      RATE_LIMITED: "Zbyt wiele zapytań. Spróbuj ponownie za minutę.",
      INTERNAL_ERROR: "Wystąpił nieoczekiwany błąd serwera.",
      GEOCODING_UNAVAILABLE:
        "Wyszukiwarka miejsc jest chwilowo niedostępna. Spróbuj ponownie.",
    },
  },

  rules: {
    unknown(ruleId: RuleIdKey): string {
      return `Niepełne dane: ${unknownParam[ruleId]}`;
    },

    rVis: {
      noGo(value: number, threshold: number): string {
        return `Widzialność ${value} m, próg ${threshold} m`;
      },
      marginal(value: number, threshold: number): string {
        return `Widzialność ${value} m, próg ${threshold} m`;
      },
      go(value: number): string {
        return `Widzialność ${value} m`;
      },
      unknown(): string {
        return texts.rules.unknown("R-VIS");
      },
    },

    rCeil: {
      noGo(value: number, threshold: number): string {
        return `Pułap ${value} ft, próg ${threshold} ft`;
      },
      marginal(value: number, threshold: number): string {
        return `Pułap ${value} ft, próg ${threshold} ft`;
      },
      go(value: number | "NONE"): string {
        if (value === "NONE") {
          return "Pułap chmur: brak BKN/OVC";
        }
        return `Pułap ${value} ft`;
      },
      unknown(): string {
        return texts.rules.unknown("R-CEIL");
      },
    },

    rCeilAlt: {
      noGo(ceilingFt: number, cruiseFt: number): string {
        return `Pułap ${ceilingFt} ft poniżej wysokości przelotu ${cruiseFt} ft`;
      },
      marginal(ceilingFt: number, cruiseFt: number, marginFt: number): string {
        const threshold = cruiseFt + marginFt;
        return `Pułap ${ceilingFt} ft, próg: przelot + ${marginFt} ft = ${threshold} ft`;
      },
      go(ceilingFt: number | "NONE"): string {
        if (ceilingFt === "NONE") {
          return "Separacja od chmur: brak BKN/OVC";
        }
        return `Separacja od chmur ${ceilingFt} ft`;
      },
      unknown(): string {
        return texts.rules.unknown("R-CEIL-ALT");
      },
    },

    rWind: {
      noGo(value: number, threshold: number): string {
        return `Wiatr średni ${value} kt, próg ${threshold} kt`;
      },
      marginal(value: number, threshold: number): string {
        return `Wiatr średni ${value} kt, próg ${threshold} kt`;
      },
      go(value: number): string {
        return `Wiatr średni ${value} kt`;
      },
      unknown(): string {
        return texts.rules.unknown("R-WIND");
      },
    },

    rGust: {
      noGo(value: number, threshold: number): string {
        return `Porywy ${value} kt, próg ${threshold} kt`;
      },
      marginal(value: number, threshold: number): string {
        return `Porywy ${value} kt, próg ${threshold} kt`;
      },
      go(value: number): string {
        return `Porywy ${value} kt`;
      },
      unknown(): string {
        return texts.rules.unknown("R-GUST");
      },
    },

    rGustSpread: {
      marginal(spread: number, threshold: number): string {
        return `Porywy − wiatr ${spread} kt, próg ${threshold} kt`;
      },
      go(spread: number): string {
        return `Porywy − wiatr ${spread} kt`;
      },
      unknown(): string {
        return texts.rules.unknown("R-GUST-SPREAD");
      },
    },

    rTs: {
      noGoWeatherCode(code: number): string {
        return `Burza (kod WMO ${code})`;
      },
      noGoCape(value: number, threshold: number): string {
        return `CAPE ${value} J/kg, próg ${threshold} J/kg`;
      },
      marginal(value: number, threshold: number): string {
        return `CAPE ${value} J/kg, próg ${threshold} J/kg`;
      },
      go(cape: number): string {
        return `CAPE ${cape} J/kg`;
      },
      unknown(): string {
        return texts.rules.unknown("R-TS");
      },
    },

    rIce: {
      noGoTemp(value: number, threshold: number): string {
        return `Temperatura na wysokości przelotu ${value}°C, próg +${threshold}°C`;
      },
      marginal(freezingFt: number, cruiseFt: number, marginFt: number): string {
        const threshold = cruiseFt + marginFt;
        return `Izoterma 0°C ${freezingFt} ft, próg: przelot + ${marginFt} ft = ${threshold} ft`;
      },
      go(tempC: number, freezingFt: number | null): string {
        if (freezingFt === null) {
          return `Temperatura na wysokości przelotu ${tempC}°C`;
        }
        return `Temperatura na wysokości przelotu ${tempC}°C, izoterma 0°C ${freezingFt} ft`;
      },
      unknown(): string {
        return texts.rules.unknown("R-ICE");
      },
    },

    rFzra: {
      noGo(): string {
        return "Opad marznący";
      },
      go(): string {
        return "Opad marznący: brak";
      },
      unknown(): string {
        return texts.rules.unknown("R-FZRA");
      },
    },

    rDaylight: {
      marginal(): string {
        return "Lot po zmroku, wymaga NVFR";
      },
      go(): string {
        return "Pora dnia: dzień";
      },
      unknown(): string {
        return texts.rules.unknown("R-DAYLIGHT");
      },
    },
  },
} as const;
