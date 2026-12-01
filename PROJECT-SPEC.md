# HeliRoute: dokumentacja techniczna

Dec 1, 2026 · @Krzysztof Drozdowski

## 1. Przegląd

HeliRoute to aplikacja webowa w Next.js, która dla lotu helikopterem z punktu A do punktu B w linii prostej ocenia prognozowaną pogodę wzdłuż całej trasy i zwraca werdykt **GO / MARGINAL / NO-GO** z uzasadnieniem.

**Problem.** Przed lotem VFR pilot zbiera dane z wielu źródeł (METAR, TAF, prognozy modelowe) i sam ocenia je wzdłuż trasy, a nie tylko na lotniskach. HeliRoute zbiera te dane w jednym miejscu i stosuje do nich jawne, konfigurowalne reguły.

**Zakres MVP**

- Wybór punktów A i B: kliknięcie na mapie, wyszukiwarka miejsc lub wpisanie współrzędnych.
- Trasa po ortodromie (najkrótsza linia na kuli ziemskiej), bez punktów pośrednich.
- Wybór czasu odlotu (teraz do +48 h) i prędkości przelotowej.
- Ocena pogody w punktach próbkowania wzdłuż trasy, dla szacowanego czasu przelotu nad każdym punktem.
- Werdykt ogólny i dla każdego odcinka, z listą naruszonych reguł i wartościami.
- Mapa z trasą pokolorowaną według werdyktu odcinków.

**Poza zakresem MVP**

- Punkty pośrednie, omijanie stref, optymalizacja trasy.
- Przestrzeń powietrzna, NOTAM, przeszkody i ukształtowanie terenu.
- Konta użytkowników i historia na serwerze.
- Planowanie paliwa, masy i wyważenia.

**Zastrzeżenie.** Aplikacja jest narzędziem poglądowym. Nie zastępuje oficjalnego briefingu meteorologicznego ani decyzji pilota dowódcy. Ten komunikat jest stale widoczny w UI.

## 2. Słownik pojęć

Agenci i projektanci używają tych nazw dosłownie w kodzie, typach i UI.

| Pojęcie | Znaczenie w projekcie |
| --- | --- |
| VFR | Visual Flight Rules, lot z widocznością ziemi. Na tych regułach opiera się ocena pogody. |
| METAR | Bieżąca obserwacja pogody na lotnisku, wydawana zwykle co 30 lub 60 min. |
| TAF | Prognoza lotniskowa na 24 do 30 h. |
| Prognoza modelowa | Dane siatkowe z modeli numerycznych (np. ICON, ECMWF) dla dowolnego punktu, nie tylko lotniska. |
| Pułap chmur (ceiling) | Wysokość podstawy najniższej warstwy chmur pokrywającej co najmniej 5/8 nieba (BKN lub OVC), w ft AGL. |
| Widzialność | Widzialność pozioma przy ziemi, w metrach. |
| AGL / AMSL | Wysokość nad poziomem gruntu / nad średnim poziomem morza. |
| Poryw | Maksymalna chwilowa prędkość wiatru, w węzłach (kt). |
| Izoterma 0°C | Wysokość, na której temperatura spada do 0°C; poniżej niej przy chmurach i opadzie rośnie ryzyko oblodzenia. |
| CAPE | Energia konwekcji; wysokie wartości oznaczają ryzyko burz. |
| Punkt próbkowania (sample point) | Punkt na trasie, dla którego pobieramy pogodę, z przypisanym ETA. |
| Odcinek (segment) | Fragment trasy między dwoma kolejnymi punktami próbkowania. |
| Werdykt | GO (warunki w normie), MARGINAL (blisko progów, decyzja pilota), NO-GO (przekroczony próg). |
| Profil minimów | Nazwany zestaw progów (np. „Standardowy VFR”, „Konserwatywny”), który można wybrać lub edytować. |

## 3. Użytkownicy i historyjki

MVP projektujemy dla jednej persony głównej; pozostałe wyznaczają kierunki rozbudowy.

| Persona | Kim jest | Czego potrzebuje |
| --- | --- | --- |
| Pilot prywatny (główna) | Lata VFR rekreacyjnie, kilka lotów w miesiącu | Szybkiej odpowiedzi „lecieć czy nie” i zrozumienia dlaczego |
| Dyspozytor operatora HEMS / czarterów | Planuje wiele lotów dziennie | Porównania okien czasowych i tras, eksportu briefingu |
| Uczeń pilot | Uczy się meteorologii lotniczej | Wyjaśnień parametrów i progów prostym językiem |

**Historyjki MVP**

1. Jako pilot chcę wskazać na mapie punkt startu i lądowania, żeby nie wpisywać współrzędnych ręcznie.
2. Jako pilot chcę wyszukać punkt po nazwie miejscowości lub kodzie ICAO lądowiska.
3. Jako pilot chcę podać planowany czas odlotu i prędkość przelotową, żeby ocena dotyczyła momentu, w którym będę nad danym miejscem.
4. Jako pilot chcę zobaczyć jeden czytelny werdykt dla całej trasy.
5. Jako pilot chcę wiedzieć, który fragment trasy i który parametr powoduje MARGINAL lub NO-GO.
6. Jako pilot chcę wybrać profil minimów (standardowy lub konserwatywny), bo moje osobiste minima są wyższe od przepisów.
7. Jako pilot chcę wiedzieć, z jakich danych i z jakiego czasu pochodzi ocena, żeby ocenić jej wiarygodność.
8. Jako pilot chcę udostępnić wynik linkiem, żeby pokazać go instruktorowi lub pasażerowi.

## 4. Wymagania funkcjonalne (MVP)

Każde wymaganie ma identyfikator do śledzenia w spec, planie, zadaniach i testach.

**FR-01 Wybór punktów A i B**

- Punkt można ustawić kliknięciem na mapie, wyszukiwarką (nazwa lub ICAO) albo wpisując współrzędne w formacie dziesiętnym lub DMS.
- Markery A i B można przeciągać; zmiana unieważnia poprzedni wynik.
- Przycisk „Zamień A i B”.
- Given A i B w tym samym miejscu (dystans < 1 km), When użytkownik uruchamia ocenę, Then formularz pokazuje błąd „Punkty startu i lądowania są zbyt blisko”.
- Given dystans > 300 km, When użytkownik uruchamia ocenę, Then formularz pokazuje błąd o przekroczeniu maksymalnego zasięgu (wartość konfigurowalna).

**FR-02 Parametry lotu**

- Czas odlotu: „Teraz” lub data i godzina w zakresie teraz do +48 h, prezentowane w czasie lokalnym, przechowywane w UTC.
- Prędkość przelotowa w węzłach, domyślnie 100 kt, zakres 40 do 160 kt.
- Planowana wysokość przelotu w ft AGL, domyślnie 1000 ft.
- Given czas odlotu w przeszłości lub poza +48 h, When użytkownik wysyła formularz, Then pole czasu pokazuje błąd walidacji.

**FR-03 Wyznaczenie trasy i próbkowanie**

- System liczy ortodromę A→B, dystans (NM i km), kurs rzeczywisty i czas lotu bez wiatru.
- Punkty próbkowania co 10 km plus A i B; minimum 3 punkty.
- Każdy punkt ma ETA = czas odlotu + dystans od A / prędkość.
- Given trasa 95 km, When system ją próbkuje, Then powstaje 11 punktów (A, 9 pośrednich, B) i 10 odcinków.

**FR-04 Pobranie pogody**

- Dla każdego punktu system pobiera prognozę godzinową i wybiera wartości dla godziny najbliższej ETA.
- Dla A i B system dodatkowo pobiera METAR i TAF najbliższego lotniska w promieniu 30 km, jeśli istnieje.
- Given dane dla punktu są niedostępne, When system ocenia trasy, Then punkt dostaje status UNKNOWN, a werdykt ogólny nie może być lepszy niż MARGINAL.

**FR-05 Ocena i werdykt**

- Silnik reguł (sekcja 5) ocenia każdy punkt, potem odcinki, potem całą trasę.
- Werdykt ogólny = najgorszy werdykt odcinka (NO-GO > MARGINAL > GO).
- Given dowolny punkt ma NO-GO, When wynik jest gotowy, Then werdykt ogólny to NO-GO, a lista przyczyn wskazuje ten punkt, parametr, wartość i próg.

**FR-06 Prezentacja wyniku**

- Karta werdyktu: status, dystans, czas lotu, liczba odcinków w każdym statusie, top 3 przyczyny.
- Mapa: trasa pokolorowana według statusu odcinków; klik w odcinek otwiera szczegóły.
- Profil trasy: wykres parametrów (pułap, widzialność, porywy) wzdłuż dystansu, z liniami progów.
- Tabela punktów: dystans, ETA, wartości parametrów, status.
- Informacja o źródłach danych i czasie ich pobrania.

**FR-07 Profile minimów**

- Dwa profile wbudowane: „Standardowy VFR” i „Konserwatywny”; użytkownik może utworzyć własny.
- Profile własne zapisywane w localStorage.
- Given użytkownik zmienia profil po otrzymaniu wyniku, When zmiana jest zapisana, Then werdykt przelicza się lokalnie bez ponownego pobierania pogody.

**FR-08 Udostępnianie**

- Stan zapytania (A, B, czas, prędkość, profil) jest zakodowany w URL.
- Given użytkownik otwiera link, When strona się ładuje, Then formularz jest wypełniony, a ocena uruchamia się automatycznie z aktualnymi danymi.

## 5. Reguły oceny pogody

Silnik reguł to czysta funkcja TypeScript bez I/O: dostaje wartości pogodowe i profil minimów, zwraca statusy z uzasadnieniem. Progi poniżej są wartościami startowymi do demo i muszą zostać zweryfikowane z pilotem lub instruktorem przed użyciem poza prezentacją. UI oznacza je jako „wartości demonstracyjne”.

**Parametry i progi (profil „Standardowy VFR” / „Konserwatywny”)**

| ID reguły | Parametr | NO-GO gdy | MARGINAL gdy | Uwagi |
| --- | --- | --- | --- | --- |
| R-VIS | Widzialność \[m\] | < 1500 / < 5000 | < 5000 / < 8000 | Z prognozy modelowej lub METAR/TAF |
| R-CEIL | Pułap chmur \[ft AGL\] | < 600 / < 1000 | < 1500 / < 2000 | BKN/OVC z METAR/TAF lub szacunek z modelu (sekcja 8) |
| R-CEIL-ALT | Pułap vs wysokość przelotu | pułap < wysokość przelotu | pułap < wysokość przelotu + 500 ft | Zapewnia separację od chmur |
| R-WIND | Wiatr średni \[kt\] | > 35 / > 25 | > 25 / > 18 | Na wysokości najbliższej przelotowi (10, 80, 120 lub 180 m) |
| R-GUST | Porywy \[kt\] | > 40 / > 30 | > 30 / > 20 | Wiatr przy 10 m |
| R-GUST-SPREAD | Porywy minus wiatr średni \[kt\] | nie dotyczy | > 15 / > 10 | Wskaźnik turbulencji mechanicznej |
| R-TS | Burza | kod pogody 95 do 99 lub TS w METAR/TAF | CAPE > 1000 J/kg | NO-GO także przy CAPE > 2000 J/kg |
| R-ICE | Oblodzenie | temp. na wysokości przelotu ≤ +2°C i (opad lub chmura na tej wysokości) | izoterma 0°C < wysokość przelotu + 1000 ft | Helikoptery bez instalacji przeciwoblodzeniowej |
| R-FZRA | Opad marznący | występuje | nie dotyczy | Kody 56, 57, 66, 67 lub FZRA/FZDZ |
| R-DAYLIGHT | Pora dnia | nie dotyczy | ETA po zachodzie lub przed wschodem słońca | Lot nocą wymaga uprawnień NVFR |

Przy wartości równej progowi wygrywa status łagodniejszy (np. widzialność dokładnie 5000 m = GO). Agenci powinni pokryć te granice testami jednostkowymi.

**Algorytm**

1. Wyznacz punkty próbkowania i ich ETA (FR-03).
2. Dla każdego punktu wybierz prognozę z godziny najbliższej ETA.
3. Dla A i B, gdy TAF obejmuje ETA, weź bardziej restrykcyjną wartość z modelu i TAF. Grupy TEMPO i PROB podnoszą status najwyżej do MARGINAL.
4. Gdy odlot jest w ciągu 60 min, a METAR dla A ma mniej niż 60 min, dla punktu A użyj obserwacji zamiast prognozy.
5. Oceń każdą regułę w punkcie. Status punktu = najgorszy status reguły.
6. Status odcinka = gorszy ze statusów jego dwóch końców.
7. Werdykt trasy = najgorszy status odcinka. Jeśli którykolwiek punkt ma UNKNOWN, a reszta GO, werdykt to MARGINAL z przyczyną „niepełne dane”.
8. Zwróć listę przyczyn posortowaną: najpierw NO-GO, potem MARGINAL, w obrębie statusu według odległości od A.

```ts
type Status = 'GO' | 'MARGINAL' | 'NO_GO' | 'UNKNOWN';

interface RuleResult {
  ruleId: string;        // np. 'R-VIS'
  status: Status;
  value: number | null;  // wartość zmierzona lub prognozowana
  threshold: number | null;
  unit: string;          // 'm', 'ft', 'kt', '°C', 'J/kg'
  message: string;       // gotowy tekst dla UI
}

function evaluatePoint(wx: PointWeather, profile: MinimaProfile, flight: FlightParams): RuleResult[];
function worst(statuses: Status[]): Status;
```

## 6. Architektura techniczna

Next.js App Router z jednym głównym endpointem oceny; cała logika domenowa to czysty TypeScript w `src/domain`, współdzielony przez serwer i przeglądarkę.

&#91;embedded content: architektura HeliRoute · 3 warstwy, 1 endpoint oceny\]

Żądanie przechodzi przez serwer od lewej do prawej, a przeglądarka trzyma kopię silnika reguł, żeby zmiana profilu minimów nie wymagała ponownego pobierania pogody.

**Stack**

- Next.js (App Router), TypeScript strict, React.
- React Hook Form + Zod (wspólne schematy dla formularza i API).
- TanStack Query do wywołania oceny i cache wyniku po stronie klienta.
- Leaflet z react-leaflet i kafelkami OSM (ładowane przez `dynamic(..., { ssr: false })`).
- Recharts do profilu trasy (ReferenceLine dla progów, synchronizowany tooltip).
- `@turf/turf` do geometrii (ortodroma, dystans, kurs, punkty wzdłuż linii), `suncalc` do wschodu i zachodu słońca.
- Biblioteka komponentów zgodna z designem (np. MUI lub shadcn/ui).
- Vitest i Playwright.

**Przepływ żądania**

1. Planner UI waliduje formularz i wysyła `RouteRequest` na `POST /api/route/assess`.
2. Route Handler waliduje body Zodem i sprawdza limit zapytań.
3. Moduł geometrii wyznacza ortodromę, punkty próbkowania i ETA.
4. `WeatherProvider` pobiera prognozę dla wszystkich punktów jednym zapytaniem oraz METAR/TAF dla A i B, łączy je i zapisuje w cache.
5. Silnik reguł ocenia punkty, odcinki i trasę.
6. Odpowiedź `RouteAssessment` trafia do widoku wyniku; zmiana profilu przelicza werdykt lokalnie.

**Struktura katalogów**

```text
src/
  app/
    page.tsx                  # Planner (Server Component z klienckim PlannerShell)
    api/
      route/assess/route.ts
      places/search/route.ts
      stations/nearest/route.ts
  domain/                     # czysty TS, bez React i Next.js
    types.ts
    schemas.ts
    geometry/                 # greatCircle, sampleRoute, eta
    rules/                    # jeden plik na regułę + index
    profiles.ts               # profile wbudowane
    assess.ts                 # evaluatePoint, aggregate, sortReasons
  infrastructure/
    weather/
      WeatherProvider.ts      # interfejs
      OpenMeteoProvider.ts
      AviationWeatherProvider.ts
      MockWeatherProvider.ts
    geocoding/
  features/
    planner/                  # formularz, WaypointInput, RouteMap
    result/                   # VerdictCard, ReasonList, RouteProfileChart, PointsTable
    profiles/                 # ProfileSelector, ThresholdEditor
  shared/                     # UI, formatowanie jednostek, teksty PL
fixtures/
  scenarios/                  # clear.json, fog-in-valley.json, storm-front.json
  stations.json
```

## 7. Model danych i kontrakty API

Typy leżą w `src/domain/types.ts`, a schematy walidacji w Zod w `src/domain/schemas.ts`; ten sam schemat waliduje formularz (React Hook Form) i body route handlera.

```ts
export interface LatLon { lat: number; lon: number }

export interface Waypoint extends LatLon {
  label: string;          // nazwa miejsca lub "52.1234, 21.0123"
  icao?: string;          // gdy wybrano lądowisko
}

export interface FlightParams {
  departureTimeUtc: string;   // ISO 8601
  cruiseSpeedKt: number;      // 40..160
  cruiseAltitudeFtAgl: number;
}

export interface RouteRequest {
  from: Waypoint;
  to: Waypoint;
  flight: FlightParams;
  profileId: string;
}

export interface SamplePoint extends LatLon {
  index: number;
  distanceFromStartKm: number;
  etaUtc: string;
}

export interface PointWeather {
  visibilityM: number | null;
  ceilingFtAgl: number | 'NONE' | null; // 'NONE' = brak BKN/OVC, null = brak danych
  ceilingEstimated: boolean;            // true = szacunek z modelu
  windSpeedKt: number | null;
  windDirectionDeg: number | null;
  windGustKt: number | null;
  tempAtCruiseC: number | null;
  freezingLevelFtAmsl: number | null;
  capeJkg: number | null;
  weatherCode: number | null;   // WMO
  isDay: boolean;
  source: 'MODEL' | 'METAR' | 'TAF' | 'MERGED';
  validTimeUtc: string;
  raw?: string;                 // surowy METAR/TAF, gdy dotyczy
}

export interface PointAssessment {
  point: SamplePoint;
  weather: PointWeather;
  rules: RuleResult[];
  status: Status;
}

export interface SegmentAssessment {
  fromIndex: number;
  toIndex: number;
  status: Status;
}

export interface RouteAssessment {
  request: RouteRequest;
  distanceKm: number;
  distanceNm: number;
  trueCourseDeg: number;
  flightTimeMin: number;
  points: PointAssessment[];
  segments: SegmentAssessment[];
  verdict: Status;
  reasons: RuleResult[];       // posortowane wg wagi
  dataSources: { name: string; fetchedAtUtc: string }[];
  generatedAtUtc: string;
}

export interface MinimaProfile {
  id: string;
  name: string;
  builtIn: boolean;
  thresholds: Record<RuleId, { noGo?: number; marginal?: number }>;
}
```

**Endpointy (Next.js Route Handlers)**

| Metoda i ścieżka | Wejście | Wyjście | Uwagi |
| --- | --- | --- | --- |
| `POST /api/route/assess` | `RouteRequest` | `RouteAssessment` | Główny endpoint; zwraca też surową pogodę, żeby klient mógł przeliczyć werdykt po zmianie profilu |
| `GET /api/places/search?q=` | fraza, min. 2 znaki | `Waypoint[]` (max 8) | Miejscowości i lądowiska po nazwie lub ICAO |
| `GET /api/stations/nearest?lat=&lon=&radiusKm=30` | współrzędne | `Station \| null` | Najbliższa stacja z METAR/TAF |

**Format błędu**: `{ error: { code, message, details? } }`.

| Kod | HTTP | Kiedy |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | Body niezgodne ze schematem Zod |
| `ROUTE_TOO_SHORT` / `ROUTE_TOO_LONG` | 422 | Dystans poza zakresem z FR-01 |
| `WEATHER_PROVIDER_UNAVAILABLE` | 502 | Źródło główne i zapasowe nie odpowiadają |
| `RATE_LIMITED` | 429 | Przekroczony limit zapytań na IP |

## 8. Źródła danych

MVP działa na darmowych, publicznych API bez kluczy, schowanych za interfejsem `WeatherProvider`, żeby dało się je podmienić lub zamockować.

| Dane | Źródło | Do czego | Uwagi |
| --- | --- | --- | --- |
| Prognoza modelowa | [Open-Meteo Forecast API](https://open-meteo.com/en/docs) | Pogoda w każdym punkcie próbkowania | Bez klucza, licencja CC BY 4.0, darmowe do użytku niekomercyjnego. Zmienne: `visibility`, `cloud_cover_low`, `wind_speed_10m/80m/120m/180m`, `wind_gusts_10m`, `freezing_level_height`, `cape`, `weather_code`, `is_day`, temperature\_2m, dew\_point\_2m, temperatura na poziomach ciśnienia |
| METAR i TAF | [AviationWeather.gov Data API](https://aviationweather.gov/data/api/) | Obserwacje i prognozy dla lotnisk przy A i B | Bez klucza, JSON, zasięg światowy, np. `/api/data/metar?ids=EPWR&format=json` |
| Lista stacji | AviationWeather.gov (plik cache stacji) | Szukanie najbliższej stacji z METAR | Pobierana raz i trzymana lokalnie w repo jako JSON |
| Geokodowanie | Open-Meteo Geocoding lub Nominatim (OSM) | Wyszukiwarka miejsc | Nominatim wymaga limitu 1 zapytanie/s i własnego User-Agent |
| Mapa | Leaflet (react-leaflet) + kafelki OSM | Wizualizacja trasy | Atrybucja OSM w stopce mapy |
| Wschód i zachód słońca | Biblioteka `suncalc` (lokalnie) | Reguła R-DAYLIGHT | Bez zapytań sieciowych |

**Pułap chmur z modelu.** Prognozy modelowe podają zachmurzenie warstwami, a nie pułap, więc MVP go szacuje i oznacza w UI jako „szacowany”. Gdy dostępny jest METAR lub TAF, ma on pierwszeństwo.

- Pułap istnieje, gdy `cloud_cover_low` ≥ 62,5% (5/8, odpowiednik BKN); inaczej `ceilingFtAgl = 'NONE'` i reguła R-CEIL daje GO.
- Wysokość podstawy chmur liczymy wzorem poniżej, gdzie T to `temperature_2m`, a Td to `dew_point_2m` w °C.
- Przykład: T = 8°C i Td = 5°C dają 1200 ft AGL.

```latex
\text{pułap}_{ft\,AGL} = (T - T_d) \times 400
```

Wzór dobrze opisuje chmury kłębiaste, gorzej mgłę i niskie stratusy. Tę lukę częściowo zamykają reguła R-VIS i dane METAR/TAF.

**Cache i limity**

- Prognoza modelowa: cache 15 min, klucz = współrzędne zaokrąglone do 0,05° + godzina.
- METAR: cache 5 min; TAF: cache 30 min.
- Wszystkie punkty trasy w jednym zapytaniu do Open-Meteo (lista współrzędnych), zamiast zapytania na punkt.
- Timeout zapytania zewnętrznego 5 s, jedna ponowna próba z odstępem 500 ms.

**Tryb demo (ważne na prezentację)**

`MockWeatherProvider` czyta scenariusze z `fixtures/scenarios/*.json` (np. `clear.json`, `fog-in-valley.json`, `storm-front.json`). Przełącznik w URL `?scenario=fog-in-valley` lub zmienna `WEATHER_PROVIDER=mock`. Dzięki temu demo nie zależy od sieci ani od aktualnej pogody, a każdy werdykt da się pokazać na życzenie.

## 9. Wymagania niefunkcjonalne

| ID | Obszar | Wymaganie |
| --- | --- | --- |
| NFR-01 | Wydajność | Ocena trasy do 300 km w < 3 s (p95) przy ciepłym cache, < 6 s przy zimnym |
| NFR-02 | Wydajność | Przeliczenie werdyktu po zmianie profilu < 100 ms, bez zapytań sieciowych |
| NFR-03 | Niezawodność | Awaria źródła METAR/TAF nie blokuje wyniku; UI pokazuje, że ocena opiera się tylko na modelu |
| NFR-04 | Przejrzystość | Każda wartość w UI ma źródło i czas ważności (tooltip lub tabela) |
| NFR-05 | Dostępność | WCAG 2.2 AA; status nigdy nie jest przekazywany samym kolorem (ikona + tekst); mapa ma alternatywę w postaci tabeli punktów |
| NFR-06 | Responsywność | Działa od 360 px szerokości; na mobile formularz i wynik w układzie pionowym, mapa pełnej szerokości |
| NFR-07 | Jednostki | Domyślnie lotnicze (kt, ft, m dla widzialności, NM obok km); czas w UI lokalny z możliwością przełączenia na UTC (Z) |
| NFR-08 | Język | Aplikacja wyłącznie po polsku, bez mechanizmu i18n; teksty UI i komunikaty reguł w jednym module src/shared/texts.ts, nie rozsiane po komponentach |
| NFR-09 | Testy | Silnik reguł i geometria: testy jednostkowe (Vitest) z pokryciem ≥ 90%; route handlery: testy integracyjne z `MockWeatherProvider`; jeden test E2E (Playwright) dla ścieżki głównej |
| NFR-10 | Bezpieczeństwo | Walidacja wejścia Zod po stronie serwera; rate limit 30 zapytań/min na IP dla `/api/route/assess`; brak kluczy API w kliencie |
| NFR-11 | Jakość kodu | TypeScript strict, ESLint, Prettier; logika domenowa bez zależności od React i Next.js |

## 10. Wytyczne do designu

Aplikacja to jeden główny ekran „Planer” z mapą, który przechodzi przez stany od pustego do wyniku; reszta to panele i modale.

**Makiety:** [`docs/design.html`](./docs/design.html) — pięć plansz w układzie desktop (1440 px), tryb ciemny: Planer (formularz), Wynik oceny, Szczegóły odcinka, Profile minimów, Stany i komponenty.

**Ekrany i widoki**

| Widok | Układ desktop | Układ mobile | Zawartość |
| --- | --- | --- | --- |
| Planer | Panel boczny 400 px po lewej, mapa na reszcie ekranu | Mapa na górze (40% wysokości), panel pod spodem jako bottom sheet | Pola A i B, czas odlotu, prędkość, wysokość, profil, przycisk „Sprawdź trasę” |
| Wynik | Ten sam układ; panel boczny zamienia formularz na wynik (z przyciskiem „Edytuj”) | Bottom sheet rozwijany do pełnego ekranu | Karta werdyktu, przyczyny, profil trasy, tabela punktów, źródła |
| Szczegóły odcinka | Drawer po prawej | Pełnoekranowy sheet | Wartości parametrów vs progi, surowy METAR/TAF, ETA |
| Profile minimów | Modal | Pełny ekran | Lista profili, edytor progów z podglądem wpływu na bieżący wynik |

**Stany do zaprojektowania**

1. Pusty: mapa wyśrodkowana na Polsce, podpowiedź „Kliknij na mapie punkt startu”.
2. Wybrany tylko punkt A.
3. Błędy walidacji formularza (punkty zbyt blisko, trasa zbyt długa, zły czas).
4. Ładowanie: szkielet karty wyniku i tekst postępu, np. „Pobieram pogodę dla 11 punktów”.
5. Wynik GO, MARGINAL i NO-GO (trzy warianty karty werdyktu).
6. Wynik z niepełnymi danymi (część punktów UNKNOWN, brak METAR).
7. Błąd źródła danych z przyciskiem „Spróbuj ponownie”.
8. Otwarcie z udostępnionego linku (formularz wypełniony, wynik się ładuje).

**Komponenty**

- `WaypointInput`: pole z autouzupełnianiem, ikoną „A” lub „B”, przyciskiem „użyj mapy”.
- `VerdictCard`: duży status (ikona + słowo), dystans, czas lotu, kurs, liczniki odcinków.
- `ReasonList`: wiersz = ikona statusu, parametr, wartość vs próg, kilometr trasy, godzina.
- `RouteMap`: linia trasy w segmentach kolorowanych statusem, markery A i B, kropki punktów próbkowania, legenda.
- `RouteProfileChart`: oś X = dystans od A (km), wykresy pułapu, widzialności i porywów z poziomymi liniami progów; hover synchronizuje się z mapą.
- `PointsTable`: tabela punktów, sortowalna, z kolumną statusu.
- `SourceBadge`: mały znacznik źródła (Model, METAR, TAF, Szacowane) z czasem ważności.
- `SafetyBanner`: stały komunikat z sekcji 1.
- `ProfileSelector` i `ThresholdEditor`.

**Kolory i semantyka statusu**

| Status | Kolor | Ikona | Etykieta w UI |
| --- | --- | --- | --- |
| GO | Zielony | znacznik „ptaszek” | Można lecieć |
| MARGINAL | Bursztynowy | trójkąt z wykrzyknikiem | Warunki graniczne |
| NO-GO | Czerwony | koło z przekreśleniem | Nie lecieć |
| UNKNOWN | Szary | znak zapytania | Brak danych |

UI pokazuje wyłącznie polskie etykiety; GO, MARGINAL, NO-GO i UNKNOWN to tylko wartości w kodzie. Nazwy typów, funkcji i plików pozostają po angielsku.

**Styl**: rzeczowy, „kokpitowy”; liczby z cyframi o stałej szerokości, surowe METAR/TAF czcionką monospace, tryb ciemny jako pełnoprawny wariant (użycie przed lotem o świcie). Komunikaty reguł krótkie i konkretne, np. „Pułap 700 ft na 42 km (ETA 14:20), próg 1500 ft”.

## 11. Rozszerzenia po MVP

Najlepszym pierwszym rozszerzeniem jest „Najlepsze okno odlotu”: wykorzystuje istniejący silnik bez zmian w architekturze i dobrze nadaje się na zmianę wymagań pokazaną na żywo w trakcie demo SDD.

| Faza | Rozszerzenie | Co daje użytkownikowi | Co zmienia w systemie |
| --- | --- | --- | --- |
| 2 | Najlepsze okno odlotu | Pasek czasu na 24 h co 30 min z werdyktem dla każdego slotu i podpowiedzią „najbliższy GO: 15:30” | Wielokrotne wywołanie silnika na tych samych danych godzinowych |
| 2 | Wiatr na trasie | Prędkość względem ziemi, składowa czołowa i boczna, realny czas lotu i ETA | ETA zależne od wiatru, nowa reguła dla wiatru bocznego |
| 2 | Teren i przeszkody | Ostrzeżenie, gdy pułap nad wzniesieniami nie pozwala zachować wysokości | Dane wysokościowe (DEM), pułap liczony AMSL i AGL |
| 2 | Przestrzeń powietrzna | Ostrzeżenia o przecięciu CTR, TMA i stref R/P/D | Warstwa stref (np. OpenAIP), test przecięcia ortodromy z wielokątami |
| 2 | Lądowiska zapasowe | Lista lądowisk z GO w pobliżu odcinków MARGINAL/NO-GO | Baza lądowisk, ocena pogody w ich punktach |
| 3 | Punkty pośrednie i trasa omijająca | Propozycja trasy wokół obszaru NO-GO | Model trasy z wieloma odcinkami, prosty algorytm na siatce |
| 3 | Profile helikopterów | Limity wiatru i prędkości dla typu (np. R44, EC135), zasięg i paliwo z rezerwą | Encja `Aircraft`, reguły zależne od typu |
| 3 | SIGMET, AIRMET, NOTAM | Pełniejszy obraz zagrożeń na trasie | Nowe źródła danych i reguły przestrzenne |
| 3 | Alerty o zmianie werdyktu | Powiadomienie, gdy prognoza zmieni werdykt zapisanego lotu | Konta, zapisane loty, zadania cykliczne, push lub e-mail |
| 3 | Briefing PDF | Jednostronicowy wydruk do teczki lotu | Generowanie PDF po stronie serwera |
| 3 | Asystent AI | Wyjaśnienie werdyktu językiem naturalnym i odpowiedzi na pytania typu „co jeśli polecę 2 h później?” | LLM z narzędziami wywołującymi silnik; odpowiedź zawsze oparta na `RouteAssessment` |
| 3 | Loty nocne (NVFR) | Osobny profil minimów dla lotów po zmroku | Profil zależny od pory dnia na odcinku |

## 12. Ryzyka, otwarte pytania i wskazówki dla agentów SDD

**Ryzyka**

| Ryzyko | Skutek | Mitygacja |
| --- | --- | --- |
| Pułap z modelu jest tylko szacunkiem | Fałszywe GO przy niskich chmurach | Oznaczenie „szacowane”, preferowanie METAR/TAF, konserwatywne zaokrąglanie |
| Próbkowanie co 10 km pomija lokalne zjawiska (mgła w dolinie) | Zbyt optymistyczny werdykt | Konfigurowalny krok, w fazie 2 zagęszczenie w terenie górskim |
| Awaria lub limit darmowego API w trakcie demo | Pusty ekran na prezentacji | `MockWeatherProvider` i scenariusze offline |
| Użytkownik traktuje wynik jako oficjalny briefing | Ryzyko bezpieczeństwa | Stały `SafetyBanner`, źródła i czasy przy każdej wartości |
| Licencja Open-Meteo (użytek niekomercyjny) | Ograniczenie przy komercjalizacji | `WeatherProvider` pozwala podmienić źródło na płatne |

**Otwarte pytania**

Nowe pytania agenci dopisują tutaj jako zadania do odhaczenia.

- [x] Biblioteka komponentów: MUI czy shadcn/ui? Sekcja 6 podaje obie jako przykład. Od wyboru zależy sposób stylowania (ADR-0007: Tailwind CSS pasuje do shadcn/ui, MUI ma własny system motywów). Decyzja potrzebna przed F5. → shadcn/ui (2026-12-01, Krzysztof Drozdowski; ADR-0007, ADR-0017)

**Podjęte decyzje**

| Temat | Decyzja | Uzasadnienie |
| --- | --- | --- |
| Progi z sekcji 5 | Zostają bez konsultacji, oznaczone w UI jako „wartości demonstracyjne” | Demo pokazuje proces SDD; konsultacja z pilotem dopiero przed realnym użyciem |
| Szacowanie pułapu | Zachmurzenie niskie ≥ 62,5% + wzór (T − Td) × 400 ft (sekcja 8) | Jeden wzór: łatwy do wyjaśnienia, przetestowania i pokazania w uzasadnieniu werdyktu |
| Mapa | Leaflet z react-leaflet, kafelki OSM | Bez klucza API, proste kolorowanie odcinków, mniej konfiguracji niż MapLibre GL |
| Wykresy | Recharts | Gotowe linie progów i synchronizacja tooltipów; visx wymaga więcej kodu |
| Maksymalny dystans | 300 km, konfigurowalny | Zgodny z NFR-01, maks. 31 punktów w jednym zapytaniu do Open-Meteo |

**Podział na funkcjonalności dla agentów (kolejność realizacji)**

1. **F1 Geometria trasy**: ortodroma, dystans, kurs, próbkowanie, ETA. Czysty TS, testy jednostkowe. Pokrywa FR-03.
2. **F2 Silnik reguł**: reguły z sekcji 5, agregacja statusów, sortowanie przyczyn, profile wbudowane. Pokrywa FR-05, FR-07 (logika).
3. **F3 Dostawcy pogody**: interfejs `WeatherProvider`, najpierw `MockWeatherProvider` ze scenariuszami, potem Open-Meteo i AviationWeather. Pokrywa FR-04.
4. **F4 API**: `POST /api/route/assess`, wyszukiwarka miejsc, najbliższa stacja, format błędów, rate limit. Pokrywa sekcję 7.
5. **F5 Planner UI**: formularz (React Hook Form + Zod), mapa z wyborem A i B, stany pusty, walidacja i ładowanie. Pokrywa FR-01, FR-02.
6. **F6 Widok wyniku**: karta werdyktu, przyczyny, mapa z kolorami, profil trasy, tabela, szczegóły odcinka. Pokrywa FR-06.
7. **F7 Profile i udostępnianie**: edytor progów w localStorage, stan w URL. Pokrywa FR-07, FR-08.

**Zasady dla agentów**

- Logika domenowa (`src/domain`) nie importuje niczego z React ani Next.js.
- Każde wymaganie FR i NFR ma odpowiadające zadanie i test; identyfikatory w nazwach testów, np. `it('FR-03: 95 km daje 11 punktów')`.
- Nowa reguła pogodowa = nowy wpis w tabeli z sekcji 5, nowy plik w `src/domain/rules/` i testy granic progów.
- Gdy spec jest niejasna, agent dopisuje pytanie do listy otwartych pytań zamiast zgadywać.

**Pomysł na przebieg demo**: na żywo wygeneruj spec i plan dla F1 i F2 (małe, czyste, testowalne), pokaż gotowe F3 do F6 na przygotowanej gałęzi z danymi z `fog-in-valley.json`, a na koniec dodaj zmianę wymagań „Najlepsze okno odlotu” z sekcji 11 i przepuść ją przez cały proces.
