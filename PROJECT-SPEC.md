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
- [x] (F1, Q1) FR-03 mówi „punkty próbkowania co 10 km plus A i B; minimum 3 punkty”, ale trasa o długości 1–10 km ma tylko A i B. Który punkt jest trzeci? Propozycja: środek trasy. — **Rozstrzygnięte 2026-12-01:** środek trasy (spec F1 Q1).
- [x] (F1, Q2) `trueCourseDeg` (sekcja 7) to jedna liczba, a kurs wzdłuż ortodromy zmienia się po drodze. Czy to początkowy kurs ortodromy w punkcie A, w zakresie 0 ≤ kurs < 360 (propozycja)? Plansza 1 opisuje tę wartość „stały, bez wiatru”, plansza 2 „ortodroma”. — **Rozstrzygnięte 2026-12-01:** początkowy kurs ortodromy w A (spec F1 Q2).
- [x] (F1, Q3) FR-03 dodaje B za ostatnim punktem co 10 km niezależnie od tego, jak blisko siebie leżą. EPWR → EPJG ma na kuli 80,25 km, więc reguła daje 10 punktów i 9 odcinków (ostatni 0,25 km), a plansza 1 pokazuje „9” punktów, „co 10 km, 8 odcinków” dla „80 km”. Czy stosujemy FR-03 dosłownie (propozycja — liczba na planszy jest ilustracją), czy punkt co 10 km leżący bliżej B niż pewna odległość jest pomijany — a jeśli tak, jaka to odległość? — **Rozstrzygnięte 2026-12-01:** FR-03 dosłownie; liczby na planszy ilustracyjne (spec F1 Q3).
- [x] (F2, Q1) `RuleResult` (§5) nie ma odniesienia do punktu, a `evaluatePoint(wx, profile, flight)` nie dostaje punktu — tymczasem FR-05, krok 8 algorytmu, `ReasonList` (§10) i przykład komunikatu „Pułap 700 ft na 42 km (ETA 14:20), próg 1500 ft” wymagają kilometra i ETA; gotowy komunikat z godziną nie reaguje też na przełącznik czas lokalny/UTC (NFR-07). Propozycja: `RuleResult` dostaje opcjonalne pole `pointIndex` (ustawiane w `reasons`), komunikat zawiera tylko parametr, wartość i próg („Pułap 700 ft, próg 1500 ft”), a kilometr i ETA renderuje UI. Do potwierdzenia także brzmienie komunikatów pozostałych reguł (§10 podaje jeden przykład) i to, czy komunikat pułapu szacowanego ma oznaczenie „(szac.)” jak na planszy 2. — **Rozstrzygnięte 2026-12-01:** `pointIndex` na `reasons`; komunikat bez km/ETA (spec F2 Q1).
- [x] (F2, Q2) Status UNKNOWN nie jest doprecyzowany: (a) czy reguła bez wartości wejściowej (`null`) zwraca UNKNOWN; (b) jaka jest kolejność w `worst` — propozycja `NO_GO > MARGINAL > UNKNOWN > GO` (FR-05 wymienia tylko trzy statusy); (c) czy punkt i odcinek mogą mieć UNKNOWN, a tylko werdykt trasy jest podnoszony do MARGINAL — plansza 5 pokazuje 2 odcinki „Brak danych” dla dwóch sąsiednich punktów bez danych, a reguła „gorszy z dwóch końców” daje 3; (d) czym jest przyczyna „niepełne dane” z kroku 7 jako `RuleResult` (jaki `ruleId`, gdzie na posortowanej liście) — propozycja: bez sztucznego wpisu, każdy wynik reguły UNKNOWN jest przyczyną („Niepełne dane: <parametr>”), po przyczynach MARGINAL, według odległości od A. — **Rozstrzygnięte 2026-12-01:** zgodnie z propozycją (spec F2 Q2).
- [x] (F2, Q3) Reguła R-ICE: (a) które kody pogody WMO oznaczają „opad” (propozycja: 51–99) i co znaczy „chmura na tej wysokości” (propozycja: `ceilingFtAgl` jest liczbą nie większą niż wysokość przelotu); (b) wiersz mówi „≤ +2°C”, a zasada pod tabelą — że przy wartości równej progowi wygrywa status łagodniejszy: czy dokładnie +2,0°C to NO-GO (propozycja: tak, dosłownie jak w tabeli i na planszy 4); (c) MARGINAL porównuje `freezingLevelFtAmsl` (AMSL) z wysokością przelotu w ft AGL + 1000 ft, a kontrakty nie zawierają wysokości terenu — propozycja na MVP: porównanie liczb wprost (jak plansza 3), co nad wysokim terenem jest zbyt optymistyczne; alternatywa: dostawca pogody przelicza izotermę 0°C na AGL (zmiana kontraktu `PointWeather`). — **Rozstrzygnięte 2026-12-01:** opad WMO 51–99; chmura ≤ przelot; +2°C = NO-GO; MARGINAL AMSL vs AGL+1000 wprost (spec F2 Q3).
- [x] (F2, Q4) Reguły R-TS i R-FZRA wymieniają „TS w METAR/TAF” i „FZRA/FZDZ”, ale `PointWeather` ma tylko `weatherCode` (WMO) i opcjonalny surowy tekst. Propozycja: dostawca pogody (F3) przy łączeniu źródeł mapuje grupy zjawisk METAR/TAF na kody WMO (TS → 95, FZDZ → 56, FZRA → 66), a silnik reguł czyta wyłącznie `weatherCode` i nigdy nie parsuje `raw`. — **Rozstrzygnięte 2026-12-01:** mapowanie w F3; reguły na `weatherCode` (spec F2 Q4).
- [x] (F2, Q5) Reguła R-DAYLIGHT: §8 wskazuje bibliotekę `suncalc`, ale `evaluatePoint(wx, profile, flight)` nie ma pozycji ani ETA punktu, a w `PointWeather` jest pole `isDay` (Open-Meteo `is_day`). Propozycja: reguła czyta `wx.isDay`, a funkcja domenowa `sunTimes()` liczy je przez `suncalc` z punktu próbkowania i jego ETA; każdy dostawca (także mock) wypełnia nią `isDay`, a z tej samej funkcji pochodzi godzina wschodu pokazana na planszy 3. — **Rozstrzygnięte 2026-12-01:** reguła czyta `wx.isDay`; `sunTimes()` w domenie dla dostawców (spec F2 Q5).
- [ ] (F3, Q1) Kształt interfejsu `WeatherProvider`: §6 wymienia jeden interfejs i trzy implementacje, ale Open-Meteo daje model dla wszystkich punktów, a AviationWeather tylko METAR/TAF dla stacji przy A i B. Kto łączy dane? Propozycja: jedna metoda `getRouteWeather(points, flight)`; `AviationWeatherProvider` opakowuje dostawcę modelu i dokłada METAR/TAF do punktów A i B.
- [ ] (F3, Q2) §7 opisuje `WEATHER_PROVIDER_UNAVAILABLE` jako „źródło główne i zapasowe nie odpowiadają”, a §8 podaje tylko jedno źródło modelu. Czy w MVP jest źródło zapasowe? Propozycja: nie — błąd, gdy Open-Meteo nie odpowiada po ponownej próbie; sama awaria METAR/TAF nigdy go nie powoduje.
- [ ] (F3, Q3) Jak wyliczyć `tempAtCruiseC` z „temperatury na poziomach ciśnienia” (§8), skoro wysokość przelotu jest w ft AGL? Propozycja: temperatura i wysokość geopotencjalna poziomów 1000–700 hPa + elewacja terenu punktu, interpolacja liniowa na wysokości elewacja + przelot. Elewacji nie ma w `PointWeather`, a przydałaby się też regule R-ICE (izoterma 0°C jest w ft AMSL).
- [ ] (F3, Q4) §5 krok 3: „grupy TEMPO i PROB podnoszą status najwyżej do MARGINAL” — jak przekazać wartości TEMPO/PROB, skoro silnik (także w przeglądarce po zmianie profilu) liczy status tylko z `PointWeather`, który ma jedną wartość na parametr? Propozycja: opcjonalne pole `tempo` w `PointWeather`, oceniane tymi samymi regułami z ograniczeniem do MARGINAL; alternatywa: pominąć TEMPO/PROB w MVP.
- [ ] (F3, Q5) Plansza 3 pokazuje dane wejściowe szacunku pułapu (zachmurzenie niskie 88%, T i Td), których `PointWeather` nie zawiera. Rozszerzyć kontrakt (propozycja: opcjonalne `ceilingEstimate { cloudCoverLowPct, temperatureC, dewPointC }`) czy blok „Jak oszacowano pułap” pokazuje tylko wzór?
- [ ] (F3, Q6) Typ `Station` (§7 go używa, ale nie definiuje) oraz zawartość `fixtures/stations.json`: jakie pola, jaki region, jak plik powstaje? Propozycja: `Station extends LatLon { icao, name }`; tylko stacje z METAR dla Polski i krajów sąsiednich, przycięte jednorazowo z pliku stacji AviationWeather. Czy liczy się wyłącznie najbliższa stacja (bez TAF = brak TAF, bez szukania kolejnej)?
- [ ] (F3, Q7) Scenariusze demo: (a) format pliku, który pasuje do dowolnej trasy i czasu — propozycja: wpisy `{ atFraction: 0–1, weather }`, punkt bierze wpis najbliższy swojemu ułamkowi trasy; (b) który scenariusz jest domyślny przy `WEATHER_PROVIDER=mock` bez `?scenario=` — propozycja: `clear`; (c) co przy nieznanej nazwie scenariusza i czy `?scenario=` działa w każdym środowisku; (d) czy dodać scenariusze `gusty` (MARGINAL) i `incomplete-data` (punkty UNKNOWN), bo plansza 5 pokazuje takie wyniki, a trzy nazwane scenariusze ich nie dają; czy `fog-in-valley` ma odtwarzać wartości z planszy 2 dla EPWR → EPJG?
- [ ] (F3, Q8) „Konserwatywne zaokrąglanie” szacowanego pułapu (tabela ryzyk) — jaka reguła? Propozycja: w dół do pełnych 100 ft.
- [ ] (F3, Q9) Jak zwrócić punkt bez danych (FR-04 → UNKNOWN), skoro `PointWeather` ma pola, które nie mogą być puste (`isDay`, `source`, `validTimeUtc`, `ceilingEstimated`)? Propozycja: `PointWeather` z samymi `null` w polach wartości, `source: 'MODEL'`, `ceilingEstimated: false`; alternatywa: `PointAssessment.weather: PointWeather | null`.
- [ ] (F3, Q10) R-WIND: §5 mówi o poziomie najbliższym wysokości przelotu (10/80/120/180 m), czyli 180 m dla 1000 ft AGL, a plansza 3 opisuje wiatr średni „na 80 m” przy przelocie 1000 ft. Który poziom obowiązuje i czy `PointWeather` dostaje pole `windLevelM`, żeby UI mogło go pokazać?
- [ ] (F3, Q11) Cache prognozy (§8): klucz „współrzędne zaokrąglone do 0,05° + godzina” na punkt nie zgadza się z „wszystkie punkty w jednym zapytaniu”. (a) Kluczem jest całe zapytanie (lista zaokrąglonych współrzędnych + godziny — propozycja) czy wpis na punkt i godzinę (wymaga własnego magazynu w pamięci)? (b) Czy prognozę pobieramy dla współrzędnych zaokrąglonych? (c) „Godzina” = godzina prognozy, nie pobrania? (d) 15/5/30 min to twardy limit wieku danych (propozycja) czy interwał odświeżania, po którym raz można jeszcze podać stare dane?
- [ ] (F3, Q12) (niezweryfikowane) Dokumentacja zainstalowanego Next.js pokazuje funkcję z `'use cache'` tylko w handlerze `GET`; nie rozstrzyga, czy cache działa przy wywołaniu z `POST /api/route/assess`, czy zapamiętywany jest wynik funkcji, która rzuciła błąd, ani jak działa w niej `AbortSignal.timeout()`. Przyjąć ADR-0018 i sprawdzić te trzy punkty w pierwszym zadaniu, czy od razu wybrać własny magazyn w pamięci?
- [ ] (F3, Q13) Łączenie danych (§5 kroki 3–4): (a) dla których pól bierzemy „bardziej restrykcyjną wartość z modelu i TAF” (propozycja: niższa widzialność i pułap, wyższy wiatr i poryw, zjawiska TS/FZDZ/FZRA z TAF; CAPE, izoterma i temperatura zawsze z modelu); (b) które pola METAR zastępuje w punkcie A (propozycja: widzialność, pułap, porywy, zjawiska; wiatr średni zostaje z modelu na poziomie przelotu); (c) czy przy użyciu METAR dla A nadal łączymy TAF (propozycja: nie); (d) jakie `validTimeUtc`, `ceilingEstimated` i `raw` ma punkt po połączeniu?
- [ ] (F3, Q14) `RouteAssessment.dataSources` to `{ name; fetchedAtUtc }[]`, a plansza 2 pokazuje rodzaj źródła, stację, punkt, czas wydania TAF oraz ostrzeżenie „Brak lotniska z METAR/TAF w promieniu 30 km od B”; NFR-03 wymaga też informacji o awarii źródła METAR/TAF. Rozszerzyć wpis o `kind`, `status: 'OK' | 'NO_STATION' | 'UNAVAILABLE'`, `point`, `stationIcao`, `issuedAtUtc`?
- [ ] (F3, Q15) „Godzina najbliższa ETA” (§5 krok 2): którą godzinę brać dla ETA dokładnie o hh:30 (propozycja: późniejszą) i co dostaje punkt, którego ETA wypada poza zakresem prognozy (propozycja: brak danych)?
- [ ] (F3, Q16) Jak kod czyta pliki z `fixtures/` (poza `src/`, gdzie nie sięga alias `@/*` z ADR-0006): statyczny import ścieżką względną (propozycja), odczyt `node:fs` przy żądaniu, czy drugi alias w `tsconfig.json`?
- [ ] (F3, Q17) Dziesięć nowych plików w `src/infrastructure/weather/` wobec czterech z §6: trzymać czyste mapowania osobno (`openMeteoMapping.ts`, `aviationWeatherReports.ts`, `mergeWeather.ts` — propozycja) czy wcielić je do plików dostawców?
- [ ] (F3, Q18) Jak sprawdzać odpowiedzi JSON z zewnętrznych API przed mapowaniem: bez schematu, z defensywnym odczytem pól (brak lub zła wartość → `null` — propozycja), czy schematem Zod przy dostawcy (uzupełnienie ADR-0009)?
- [ ] (F4, Q1) `RouteRequest.profileId` profilu własnego: profil własny istnieje tylko w localStorage, a body z sekcji 7 jest stałe. Co robi `POST /api/route/assess` z `profileId`, który nie jest profilem wbudowanym? Propozycja: serwer ocenia profilem „Standardowy VFR”, a przeglądarka przelicza werdykt lokalnie profilem własnym (F7). Alternatywy: `VALIDATION_ERROR` albo klient zawsze wysyła id profilu wbudowanego.
- [ ] (F4, Q2) Tryb demo: jak `?scenario=<nazwa>` z adresu strony trafia do `POST /api/route/assess`, skoro endpoint przyjmuje tylko body `RouteRequest`? Propozycja: klient powtarza parametr w adresie wywołania API (`POST /api/route/assess?scenario=fog-in-valley`); nieznana nazwa scenariusza = `VALIDATION_ERROR`; przełącznik działa w każdym środowisku.
- [ ] (F4, Q3) FR-01 i sekcja 12: maksymalny zasięg 300 km jest „konfigurowalny” — w jaki sposób, skoro tę samą wartość musi znać formularz w przeglądarce i serwer? Propozycja: stałe `ROUTE_MIN_KM = 1` i `ROUTE_MAX_KM = 300` w `src/domain/schemas.ts` (zmiana w kodzie); zmienna środowiskowa musiałaby być publiczna (`NEXT_PUBLIC_…`).
- [ ] (F4, Q4) Reguła dystansu z FR-01: ADR-0009 każe trzymać każdą regułę wejścia we wspólnym schemacie Zod i odpowiadać `VALIDATION_ERROR` (400), a sekcja 7 daje dystansowi osobne kody `ROUTE_TOO_SHORT` / `ROUTE_TOO_LONG` (422). Propozycja: reguła jest częścią wspólnego schematu (formularz pokazuje błąd z tego samego schematu), a handler odpowiada 422 z kodem z sekcji 7, gdy body narusza tylko tę regułę. Alternatywa: reguła poza schematem jako osobna funkcja domenowa.
- [ ] (F4, Q5) FR-02: czas odlotu „Teraz” powstaje w przeglądarce i w chwili walidacji na serwerze jest już w przeszłości. Jaka tolerancja wstecz obowiązuje? Propozycja: 5 minut (czas odlotu ≥ teraz − 5 min i ≤ teraz + 48 h), tak samo w formularzu i na serwerze.
- [ ] (F4, Q6) FR-02 i sekcja 7 nie podają zakresów części pól. Propozycja: wysokość przelotu 100–5000 ft AGL; `label` 1–120 znaków; `icao` dokładnie 4 znaki A–Z lub 0–9; `profileId` 1–64 znaki. Jakie zakresy obowiązują?
- [ ] (F4, Q7) Sekcja 7: co zawiera opcjonalne pole `details` błędu? Propozycja: dla `VALIDATION_ERROR` drzewo komunikatów Zod (`z.treeifyError`), dla `ROUTE_TOO_SHORT` / `ROUTE_TOO_LONG` `{ distanceKm, minKm }` / `{ distanceKm, maxKm }`, dla pozostałych kodów brak.
- [ ] (F4, Q8) Sekcja 7 nie ma kodu dla nieoczekiwanego błędu serwera ani dla awarii geokodowania. Propozycja: dodać `INTERNAL_ERROR` (500) i `GEOCODING_UNAVAILABLE` (502, tylko `GET /api/places/search`). Dodatkowo do potwierdzenia: `VALIDATION_ERROR` (400) także dla błędnych parametrów zapytania endpointów `GET` (sekcja 7 mówi tylko o body).
- [ ] (F4, Q9) Sekcja 8: geokodowanie „Open-Meteo Geocoding lub Nominatim” — które źródło? Propozycja: Open-Meteo Geocoding (bez klucza, bez limitu 1 zapytanie/s i własnego User-Agent), nazwy po polsku, wyniki bez ograniczenia do Polski.
- [ ] (F4, Q10) Sekcja 7 mówi o wyszukiwaniu „miejscowości i lądowisk po nazwie lub ICAO”, a makiety używają EPJG (lądowisko bez stacji METAR w promieniu 30 km), ale sekcja 8 nie podaje źródła lądowisk. Skąd brać lądowiska i ich kody ICAO? Propozycja: w MVP wyszukiwanie po ICAO i nazwie lotniska obejmuje tylko stacje z `fixtures/stations.json` (przed wynikami geokodera); lądowisko bez METAR da się znaleźć tylko jako miejscowość, bez `icao` — albo wskazanie źródła i pliku z lądowiskami.
- [ ] (F4, Q11) Tryb demo (`WEATHER_PROVIDER=mock`): czy wyszukiwarka miejsc ma działać bez sieci? Propozycja: tak — w trybie mock `GET /api/places/search` odpowiada tylko z lokalnej listy stacji i nie woła geokodera (test E2E wybiera wtedy A i B offline).
- [ ] (F4, Q12) `GET /api/stations/nearest`: czy `radiusKm` jest walidowany i jak wygląda odpowiedź „`Station | null`”? Propozycja: `radiusKm` opcjonalny, domyślnie 30, liczba > 0 i ≤ 100; brak stacji w promieniu = HTTP 200 z body JSON `null`.
- [ ] (F4, Q13) Teksty błędów: FR-01 podaje „Punkty startu i lądowania są zbyt blisko”, makieta 5 „Punkty startu i lądowania są zbyt blisko (0,4 km). Minimum to 1 km.”; błąd zbyt długiej trasy („Trasa ma 342 km. Maksymalny zasięg to 300 km.”) i błąd czasu („Wybierz czas od teraz do +48 h.”) są tylko na makiecie. Propozycja: brzmienie z makiety z rzeczywistymi wartościami. Brakuje tekstów dla: prędkości, wysokości i współrzędnych poza zakresem, braku punktu, zbyt krótkiej frazy wyszukiwania oraz pola `message` kodów `VALIDATION_ERROR`, `WEATHER_PROVIDER_UNAVAILABLE`, `RATE_LIMITED`. Propozycje: „Podaj prędkość od 40 do 160 kt.”, „Podaj wysokość od 100 do 5000 ft.”, „Nieprawidłowe współrzędne.”, „Wskaż punkt startu.” / „Wskaż punkt lądowania.”, „Wpisz co najmniej 2 znaki.”, „Nieprawidłowe dane zapytania.”, „Źródło główne i zapasowe nie odpowiadają.”, „Zbyt wiele zapytań. Spróbuj ponownie za minutę.”
- [ ] (F4, Q14) Sekcja 6 (przepływ, krok 2): „waliduje body Zodem i sprawdza limit zapytań” — co jest pierwsze i czy błędne zapytanie wlicza się do limitu 30/min? Propozycja: najpierw limit (przed odczytem body), liczy się każde zapytanie; 31. zapytanie dostaje 429 nawet z błędnym body.
- [ ] (F5, Q1) Układ mobilny (NFR-06, tabela w sekcji 10: mapa na górze 40% wysokości, panel jako bottom sheet) nie ma makiety. Czy budujemy go bez projektu? Propozycja: najprostszy układ pionowy — mapa na pełną szerokość u góry, panel pod nią w zwykłym przepływie strony, bez przeciąganego bottom sheet; sprawdzany ręcznie przy 360 px.
- [ ] (F5, Q2) Nagłówek na planszy 1 ma przycisk „Przełącz na tryb jasny”, a sekcja 10 nazywa tryb ciemny „pełnoprawnym wariantem”, ale nie ma projektu trybu jasnego ani wymagania przełącznika motywu. Propozycja: tylko tryb ciemny, bez przycisku; tryb jasny jako osobna spec z własną planszą.
- [ ] (F5, Q3) Stan 2 („wybrany tylko punkt A”) i panel z pustymi polami nie są narysowane na żadnej planszy. Co pokazują? Propozycja: puste pola bez placeholderów; podsumowanie trasy i tekst pod przyciskiem dopiero po ustawieniu obu punktów; w stanie 2 marker A i podpowiedź „Kliknij na mapie punkt lądowania”; „Sprawdź trasę” zawsze aktywne (bez punktu pokazuje błąd).
- [ ] (F5, Q4) FR-01 nie określa reguł kliknięcia w mapę ani działania przycisku „Użyj mapy”. Propozycja: kliknięcie ustawia A, gdy A jest puste, w przeciwnym razie B, gdy B jest puste; gdy oba są ustawione, zwykłe kliknięcie nic nie robi (markery się przeciąga); „Użyj mapy” uzbraja swój punkt — następne kliknięcie go ustawia, Escape lub ponowne naciśnięcie rozbraja; uzbrojony przycisk wygląda jak wciśnięty, kursor mapy to celownik.
- [ ] (F5, Q5) Plansza 1 pokazuje przycisk „Warstwy mapy”, którego dokument nie wymaga i którego zawartości nie ma na makietach. Propozycja: nie renderujemy go.
- [ ] (F5, Q6) Makiety rysują ciemną mapę, a sekcja 8 i ADR-0012 ustalają kafelki OpenStreetMap, które w standardowym stylu są jasne. Jaka mapa? Propozycja: standardowe kafelki OSM bez zmian (jasna mapa w ciemnym UI); alternatywy: przyciemnienie kafelków filtrem CSS albo ciemne źródło kafelków (zmiana ADR-0012 i atrybucji).
- [ ] (F5, Q7) „Mapa wyśrodkowana na Polsce” (sekcja 10, stan 1) — brak środka i poziomu przybliżenia. Propozycja: środek 52,0° N, 19,0° E, zoom 6; po ustawieniu drugiego punktu mapa raz dopasowuje widok do trasy.
- [ ] (F5, Q8) Podpowiedź pod wyborem profilu na planszy 1 brzmi „Wbudowany. Pułap NO-GO < 600 ft, widzialność NO-GO < 1500 m.”, a sekcja 10 dopuszcza w UI wyłącznie polskie etykiety. Jaki tekst? Propozycja: „Wbudowany. Nie lecieć: pułap < 600 ft, widzialność < 1500 m.” z wartościami z wybranego profilu.
- [ ] (F5, Q9) Plansza 5 pokazuje błąd zbyt długiej trasy jako osobny alert, ale tylko jako kartę stanu — gdzie stoi w formularzu? Propozycja: na końcu sekcji „Trasa”, pod polami punktów; błąd „zbyt blisko” pod polem „Punkt lądowania”, błąd czasu pod „Czas odlotu”; błędy prędkości, wysokości i brakującego punktu pod swoimi polami.
- [ ] (F5, Q10) Stan 4 na planszy 5 pokazuje listę trzech kroków z oznaczeniami postępu („Wyznaczono trasę…”, „Prognoza modelowa (Open-Meteo)”, „METAR/TAF dla A i B”), a ocena to jedno zapytanie POST bez raportowania postępu. Propozycja: lista ze stałymi oznaczeniami (krok 1 gotowy, krok 2 w toku, krok 3 czeka) do czasu odpowiedzi; alternatywa: tylko tekst postępu i szkielet.
- [ ] (F5, Q11) Stan 7 jest narysowany tylko dla WEATHER_PROVIDER_UNAVAILABLE (502). Co pokazujemy dla RATE_LIMITED (429), dla błędów 400/422 zwróconych mimo walidacji formularza i przy braku połączenia z serwerem? Propozycja: ten sam układ i przyciski; druga linia to komunikat z odpowiedzi + „Twoja trasa i parametry zostały zachowane.”; linia kodu „<kod> · <status HTTP>”; bez odpowiedzi — „Brak połączenia z serwerem.” bez linii kodu. Dodatkowo: brak projektu strony błędu renderowania i strony „nie znaleziono” (domyślne strony frameworka są po angielsku, NFR-08) — która spec je dodaje?
- [ ] (F5, Q12) Trzy kontrolki nie mają na makietach stanu otwartego: lista podpowiedzi w WaypointInput, wybór daty i godziny dla „Wybrany termin”, lista profilu. Propozycje: lista podpowiedzi pod polem (wiersz = etykieta miejsca, przy braku wyników „Brak wyników”); natywna kontrolka przeglądarki `datetime-local` ograniczona do dozwolonego zakresu (jej tekst formatuje przeglądarka, więc różni się od „śr, 2 grudnia 2026, 08:30” z planszy) albo kalendarz shadcn/ui z polem godziny; natywny select ostylowany jak na planszy.
- [ ] (F5, Q13) FR-01 dopuszcza współrzędne „w formacie dziesiętnym lub DMS” bez gramatyki. Propozycja: najpierw szerokość, potem długość, rozdzielone przecinkiem lub spacją; dziesiętne `51.1027, 16.8858` (kropka dziesiętna, opcjonalny znak lub litery N/S/E/W); DMS `51°06'09.7"N 16°53'08.9"E` (sekundy opcjonalne, znaki można zastąpić spacjami); tekst jest traktowany jako współrzędne po zatwierdzeniu pola (Enter lub opuszczenie pola) i nie uruchamia wyszukiwania.
- [ ] (F5, Q14) FR-02 i NFR-07 nie określają: (a) czy „czas lokalny” to strefa przeglądarki (propozycja), czy punktu A; (b) domyślnego trybu czasu odlotu (propozycja: „Teraz”) i wartości początkowej „Wybranego terminu” (propozycja: bieżący czas zaokrąglony w górę do 10 minut); (c) wyglądu planera przy włączonym „UTC (Z)” (propozycja: pole przyjmuje i pokazuje UTC, obok czas lokalny, koniec zakresu w wybranym formacie); (d) czy przy „Teraz” pole daty jest ukryte (propozycja), czy nieaktywne.
- [ ] (F5, Q16) SafetyBanner z oznaczeniem „Progi: wartości demonstracyjne” (sekcje 1, 5, 10) oraz stany 4 i 7 (sekcja 10) nie mają identyfikatora FR/NFR, a każde wymaganie i tytuł testu musi go mieć. Pod jakimi id je śledzić? Propozycja: stany 4 i 7 pod FR-04; baner pod nowym id dodanym do sekcji 9 (np. „NFR-12 Zastrzeżenie: SafetyBanner stale widoczny”), do tego czasu pod NFR-08.
- [ ] (F5, Q17) Przyciski przybliżania i atrybucja mapy: własne kontrolki Leaflet wymagają globalnego CSS pisanego pod klasy Leaflet, a plansza 1 pokazuje zwykłe przyciski z ikonami (ADR-0017: przyciski z shadcn/ui). Propozycja: kontrolki Leaflet wyłączone, nad mapą dwa przyciski shadcn/ui wywołujące zoom mapy oraz tekst atrybucji z linkiem; alternatywa: kontrolki Leaflet ostylowane w globals.css.
- [ ] (F6, Q1) Karta werdyktu na makietach ma jednozdaniowe podsumowanie (plansza 2: „Minima przekroczone na odcinkach 60–80 km: niski pułap i mgła przed lądowaniem w Jeleniej Górze.”; plansza 5: warianty GO, MARGINAL, NO-GO i niepełne dane), którego nie wymaga FR-06 ani sekcja 10 i którego nie generuje żadna reguła. Jak je składać? Propozycja: stały szablon na przypadek, wypełniany danymi oceny (GO: „Wszystkie {n} odcinków w normie dla profilu {profil}.”; MARGINAL/NO-GO: pierwsza przyczyna „{parametr} {wartość} na {km} km (ETA {czas}), próg {próg}.”, dla MARGINAL z dopiskiem „Decyzja należy do pilota.”; niepełne dane: „Brak prognozy dla punktów {km}. …”), bez opisów swobodnych.
- [ ] (F6, Q2) Ta sama przyczyna ma na makietach cztery różne brzmienia: wiersz listy przyczyn z drugą linią („próg 1500 m”, „pułap poniżej wysokości przelotu 1000 ft”, „próg: przelot + 500 ft = 1500 ft”), dymek na mapie („Pułap 900 ft < przelot 1000 ft”), szczegóły odcinka („Decyduje punkt 70 km: pułap 900 ft poniżej wysokości przelotu.”) i przykład z sekcji 10 („Pułap 700 ft na 42 km (ETA 14:20), próg 1500 ft”). Które z nich to `RuleResult.message`, a które składa widok? Propozycja: wiersz przyczyny składa UI z `ruleId`, `value`, `threshold`, `unit` i punktu; `message` trafia do dymka na mapie i do zdania w szczegółach odcinka (zależne od pytania F2 o punkt w przyczynach).
- [ ] (F6, Q3) Który odcinek otwiera wiersz przyczyny („Otwórz szczegóły odcinka”) i wiersz tabeli („Szczegóły punktu P7”), skoro punkt należy do dwóch odcinków, a makiety mają tylko szczegóły odcinka? Propozycja: odcinek kończący się w tym punkcie, a dla punktu A pierwszy odcinek.
- [ ] (F6, Q4) Sekcja 10 opisuje `PointsTable` jako „sortowalną”, ale plansza 2 nie pokazuje sortowania (wiersze w kolejności trasy). Czy budować sortowanie? Propozycja: nie, tabela zostaje w kolejności trasy.
- [ ] (F6, Q5) `SourceBadge`: sekcja 10 wymienia „Model, METAR, TAF, Szacowane”, makiety dodają wariant „Brak”; punkt A ze źródłem `MERGED` ma dwa znaczniki („Model” i „TAF”), a `PointWeather` nie mówi, które źródła połączono. Czy budować „Brak” jak na makietach i skąd brać drugi znacznik dla `MERGED` (pierwsze słowo `raw` czy nowe pole kontraktu)?
- [ ] (F6, Q6) „Źródła danych” i szczegóły odcinka pokazują informacje, których nie ma w kontrakcie z sekcji 7: kod stacji przy A/B, czas wydania TAF lub obserwacji METAR („EPWR (punkt A) … Wydany 17:00Z”, „obserwacja 07:00Z, 25 min temu”) oraz powód braku METAR/TAF („Brak lotniska z METAR/TAF w promieniu 30 km od B…”). Makiety nie mają też tekstu dla awarii źródła METAR/TAF (NFR-03). Czy rozszerzamy kontrakt (dla A i B: ICAO stacji, czas wydania/obserwacji, powód braku), czy widok czyta to z surowego tekstu? Jaki tekst przy awarii źródła? Propozycja: rozszerzyć kontrakt; tekst „Nie udało się pobrać METAR/TAF dla {A|B}. Ocena dla {miejsce} opiera się tylko na modelu.”
- [ ] (F6, Q7) Blok „Jak oszacowano pułap” (plansza 3) pokazuje zachmurzenie niskie w %, T i Td, a wiersz „Wiatr średni” poziom wiatru („na 80 m”); `PointWeather` nie ma tych danych (pytanie otwarte też w F3). Jeśli kontrakt nie zostanie rozszerzony, co pokazuje widok? Propozycja: znacznik „Szacowane”, wzór bez liczb i zdanie ostrzegawcze; wiersz wiatru bez dopisku.
- [ ] (F6, Q8) Wiersz „Pora dnia” w szczegółach odcinka pokazuje godzinę wschodu słońca („wschód 07:37”), a `PointWeather` ma tylko `isDay`. Skąd widok bierze godzinę wschodu/zachodu (zależne od pytania F2 o źródło R-DAYLIGHT)? Propozycja: „dzień”/„noc” z `isDay`, godzina tylko jeśli zwraca ją silnik reguł; widok sam nie woła `suncalc`.
- [ ] (F6, Q9) Sekcja 10 mówi, że hover na wykresie „synchronizuje się z mapą”, a plansza 2: „Wiersz podświetlony razem z mapą i wykresem”, ale pokazany jest tylko jeden moment. Jak dokładnie działa synchronizacja? Propozycja: jeden „aktywny punkt” ustawiany najechaniem (lub fokusem) na wykres, punkt na mapie albo wiersz tabeli; wszystkie trzy widoki go podświetlają; pasek odczytu nad wykresami jest pusty, gdy nic nie jest aktywne.
- [ ] (F6, Q10) Plansza 2 pokazuje wynik tylko przy wybranym „Czas lokalny” (czas lokalny i obok czas Z). Co pokazuje wynik po przełączeniu na „UTC (Z)” (NFR-07)? Propozycja: sam czas Z, bez drugiego czasu.
- [ ] (F6, Q11) NFR-06 i sekcja 10 wymagają układu mobilnego wyniku (bottom sheet rozwijany do pełnego ekranu, szczegóły odcinka jako pełnoekranowy sheet), ale żadna plansza go nie pokazuje. Propozycja na teraz: jedna kolumna (mapa na górze na pełną szerokość, potem panel, wykresy, tabela z własnym przewijaniem w poziomie), szczegóły odcinka na pełną szerokość; bottom sheet dopiero po zaprojektowaniu.
- [ ] (F6, Q12) Wynik z niepełnymi danymi jest narysowany tylko dla karty werdyktu (plansza 5). (a) Karta pokazuje tylko liczniki „6 Można lecieć” i „2 Brak danych”, a inne warianty pokazują też liczniki równe 0 — które liczniki pokazywać? (b) Karta oznacza 2 odcinki dla 2 sąsiednich punktów bez danych, a z sekcji 5 (krok 6) wynikają 3 odcinki — czy makieta jest tylko ilustracją? (c) Co pokazują tabela, wykresy, mapa i szczegóły odcinka dla brakującej wartości? Propozycja: „—” w komórce, przerwa w linii wykresu, szara linia „Brak danych” na mapie.
- [ ] (F6, Q13) Nagłówek wyniku („Wrocław-Strachowice → Jelenia Góra”, „EPWR → EPJG · odlot …”) i nazwy punktów w tabeli („A · EPWR”) zakładają, że oba punkty mają nazwę i kod ICAO. Co pokazać dla punktu bez ICAO albo z etykietą będącą współrzędnymi? Propozycja: nagłówek z dwóch etykiet, „{ICAO} → {ICAO}” tylko gdy oba kody istnieją, w tabeli samo „A”/„B”.
- [ ] (F6, Q14) Szczegóły odcinka (plansza 3) pokazują tylko odcinek środkowy. (a) Pierwszy i ostatni odcinek: brakujący przycisk „poprzedni”/„następny” ukryty czy nieaktywny? (b) Czy dla odcinka zaczynającego się w A lub kończącego w B z METAR/TAF blok „Dane źródłowe” pokazuje znacznik i surowy tekst? (c) Wiersze „Burza” i „Oblodzenie” pokazują jedną wartość (CAPE, izoterma 0°C), choć reguły patrzą też na kod pogody i temperaturę — czy tak zostaje?
- [ ] (F6, Q15) NFR-04 wymaga źródła i czasu ważności przy każdej wartości (tooltip lub tabela), a tabela punktów na planszy 2 ma tylko znacznik źródła bez czasu. Propozycja: tooltip na znaczniku z tekstem z planszy 5 (np. „Open-Meteo · ważne 07:00–08:00Z”).
- [ ] (F6, Q16) Styl linii statusu różni się między makietami: na mapie planszy 2 MARGINAL to kreski 14 6, NO-GO 5 5 (grubość 5), a w legendzie tej mapy i na planszy 5: 7 3, 3 3 oraz 1 3 dla „Brak danych” (grubość 4); odcinek bez danych nie jest narysowany na żadnej mapie. Których wzorów używa mapa? Propozycja: mapa jak na planszy 2 (14 6, 5 5), „Brak danych” 2 6, próbki w legendzie jak w legendzie.
- [ ] (F6, Q17) Makiety pokazują więcej, niż wymienia FR-06 i sekcja 10: „Lądowanie (ETA B)” i pasek „Odcinki trasy” w karcie werdyktu, nagłówek trasy z podtytułem, pasek „Odcinki” i odczyt nad wykresami, przyciski poprzedniego/następnego odcinka w szczegółach. Czy to wchodzi w zakres? Propozycja: tak, budujemy jak na makietach.
- [ ] (F7, Q1) FR-08 wymienia stan w URL jako „A, B, czas, prędkość, profil” — brakuje wysokości przelotu, choć jest parametrem lotu z FR-02 i zmienia werdykt (R-CEIL-ALT, R-ICE, R-WIND). Czy wysokość przelotu jest częścią stanu w URL? Propozycja: tak.
- [ ] (F7, Q2) Jak nazywają się parametry URL i jak kodujemy wartości? Propozycja: `from` i `to` jako `lat,lon` (4 miejsca po przecinku), `fromLabel`/`toLabel`, `fromIcao`/`toIcao`, `departure`, `speed`, `altitude`, `profile` (id profilu); punkt bez etykiety dostaje etykietę „52.1234, 21.0123” z sekcji 7.
- [ ] (F7, Q3) Kiedy adres jest zapisywany: tylko po „Sprawdź trasę” i po zmianie profilu przy widocznym wyniku (propozycja), czy przy każdej zmianie formularza? Czy zapis zastępuje bieżący wpis historii (propozycja), czy dodaje nowy (przycisk Wstecz wraca do poprzedniego zapytania)? Czy stan zostaje w adresie po „Edytuj trasę” lub po przeciągnięciu markera, które unieważnia wynik (FR-01)?
- [ ] (F7, Q4) Jak link przenosi czas odlotu? Dla „Teraz”: chwila utworzenia linku czy `departure=now` rozwiązywane przy otwarciu (propozycja, bo FR-08 mówi o „aktualnych danych”)? Co gdy stały czas z linku jest już w przeszłości — propozycja: formularz wypełniony, pole czasu pokazuje błąd z FR-02, ocena się nie uruchamia.
- [ ] (F7, Q5) FR-08 opisuje tylko kompletny, poprawny link. Co się dzieje przy linku niepełnym lub błędnym (brak B, prędkość poza zakresem, dystans ponad maksimum)? Propozycja: poprawne wartości wypełniają formularz, błędne pokazują zwykłe błędy walidacji, ocena się nie uruchamia i nie ma komunikatu o udostępnionej trasie.
- [ ] (F7, Q6) Profile własne są tylko w jednej przeglądarce (FR-07), a profil jest częścią linku (FR-08). Co robi link z profilem własnym w przeglądarce, która go nie ma? Opcje: (a) powrót do „Standardowy VFR” z komunikatem (potrzebny tekst); (b) nazwa i progi profilu w URL, ocena bez zapisu; (c) jak (b) plus propozycja zapisania profilu. Propozycja: (a).
- [ ] (F7, Q7) Stan 8 (plansza 5) jest narysowany jako osobna karta, nie w układzie 1440 px. Gdzie jest komunikat „Otworzono udostępnioną trasę” (propozycja: na górze panelu bocznego), kiedy znika (propozycja: przy edycji trasy), czy pokazuje się przy każdym wczytaniu strony ze stanem w adresie, także po odświeżeniu przez autora (propozycja: tak), i co pokazuje dla punktu bez kodu ICAO (propozycja: etykietę punktu)?
- [ ] (F7, Q8) Żadna plansza nie pokazuje, co dzieje się po kliknięciu „Udostępnij link”. Propozycja: adres trafia do schowka, a przycisk przez 2 s pokazuje „Skopiowano link”; gdy schowek jest niedostępny — pole tylko do odczytu z adresem do ręcznego skopiowania. Potrzebne potwierdzenie zachowania i tekstów.
- [ ] (F7, Q9) Czy udostępniony link zachowuje `?scenario=` trybu demo (sekcja 8)? Propozycja: tak — adres jest kopiowany bez zmian.
- [ ] (F7, Q10) Plansza 4 pokazuje „Na bazie Standardowy VFR · 9 zmian” i kropki „Zmienione względem profilu Standardowy VFR”, ale `MinimaProfile` (sekcja 7) nie ma odwołania do profilu bazowego. Dodać `baseProfileId?: string` do kontraktu (propozycja) czy zawsze porównywać ze „Standardowy VFR”? Plansza ma 11 kropek i napis „9 zmian” — propozycja: liczba liczona z wartości. Potrzebne też formy dla innych liczb: „1 zmiana”, „2–4 zmiany”, „5 i więcej zmian”, „bez zmian”.
- [ ] (F7, Q11) Od czego zaczyna „Nowy profil” i jakie są nazwy domyślne? Propozycja: kopia „Standardowy VFR” o nazwie „Nowy profil”; „Duplikuj” kopiuje profil otwarty w edytorze (wbudowany lub własny) jako „{nazwa} (kopia)”.
- [ ] (F7, Q12) Plansza 4 pokazuje edytor tylko dla profilu własnego. Co pokazuje edytor po wybraniu profilu wbudowanego? Propozycja: ta sama siatka z polami tylko do odczytu, aktywne „Duplikuj”, bez „Usuń profil” i bez „Zapisz i przelicz”.
- [ ] (F7, Q13) Reguły walidacji edytora progów i ich komunikaty nie są na żadnej planszy. Propozycja: każdy edytowalny próg wymagany, liczba całkowita ≥ 0 (widzialność ≤ 20000 m, wysokości ≤ 20000 ft, wiatr i porywy ≤ 100 kt, CAPE ≤ 10000 J/kg); próg „Warunki graniczne” łagodniejszy niż „Nie lecieć”; nazwa wymagana, 1–40 znaków, unikalna; najwyżej 20 profili własnych; komunikat, gdy przeglądarka odmówi zapisu. Potrzebne polskie teksty każdego błędu.
- [ ] (F7, Q14) Co dokładnie robią „Zapisz i przelicz” i „Anuluj”? Propozycja: „Zapisz i przelicz” zapisuje profil, ustawia go jako wybrany w planerze i wyniku, przelicza widoczny wynik i zamyka modal; „Anuluj”, przycisk zamknięcia, Escape i wybór innego profilu z listy odrzucają niezapisane zmiany bez pytania.
- [ ] (F7, Q15) „Usuń profil”: czy jest potwierdzenie (tekstu i przycisków nie ma na planszy) i który profil zostaje wybrany, gdy usunięty był w użyciu? Propozycja: potwierdzenie „Usunąć profil „{nazwa}”?” z przyciskami „Usuń” / „Anuluj”; wybór wraca do „Standardowy VFR”, a widoczny wynik się przelicza.
- [ ] (F7, Q16) „Wpływ na bieżący wynik” (plansza 4): (a) pierwsza kolumna to profil bazowy edytowanego czy profil aktualnie użyty w wyniku (propozycja: użyty w wyniku)? (b) druga kolumna zmienia się w trakcie pisania (propozycja) czy dopiero po zapisie? (c) jak składane jest zdanie „Dwa odcinki więcej z warunkami granicznymi: 0–10 km (pułap 1800 ft przy A) i 30–40 km (pułap 1700 ft).” i co widać, gdy nic się nie zmienia? (d) co pokazuje sekcja, gdy nie ma bieżącego wyniku (propozycja: jest ukryta)?
- [ ] (F7, Q17) Sekcja 10 podaje dla widoku „Profile minimów” na mobile „Pełny ekran”, ale żadna plansza nie pokazuje układu mobilnego (NFR-06) — ani modala, ani bloku profilu w wyniku, ani stanu 8. Jaki układ? Propozycja: pełnoekranowy dialog, lista profili nad edytorem, trzy kolumny siatki zachowane, przyciski stopki przyklejone na dole.
- [ ] (F7, Q18) Czy wybrany profil jest zapamiętywany między wizytami (localStorage), czy wizyta bez linku zawsze zaczyna od „Standardowy VFR” (propozycja — w localStorage tylko profile własne, jak w FR-07)?
- [ ] (F7, Q19) Podpowiedź pod wyborem profilu w planerze jest narysowana tylko dla profilu wbudowanego („Wbudowany. Pułap NO-GO < 600 ft, widzialność NO-GO < 1500 m.”, plansza 1). Co mówi dla profilu własnego? Propozycja: „Własny. …” z tymi samymi dwiema wartościami, w brzmieniu ustalonym dla profilu wbudowanego w F5.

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
