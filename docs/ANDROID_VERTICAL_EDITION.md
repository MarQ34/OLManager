# Android Vertical Edition — Foundation Plan

## Cel
Przygotować OLManager do działania jako pionowa, dotykowa gra menedżerska na Androidzie, bez usuwania istniejących systemów kariery i symulacji.

## Stan źródła
- Repozytorium bazowe: MarQ34/OLManager
- Gałąź bazowa: develop
- Architektura istniejąca: React + TypeScript frontend, Tauri v2, Rust `olm_core`, SQLite.
- W backendzie istnieją moduły `engine` i `sim_live`, a zapis kariery jest oparty o osobne bazy SQLite.
- Obecny interfejs uruchamia `AppV2` przez `src/main.tsx`.
- Projekt zawiera wygenerowany projekt Tauri Android w `src-tauri/gen/android`; aktywność Android ma wymuszoną orientację portrait. Konfiguracja desktopowego okna 1280x800 pozostaje zachowana.

## Decyzje architektoniczne
1. Zachować Rust jako autorytatywne źródło symulacji i stanu kariery.
2. Zachować SQLite i dotychczasowe formaty zapisów; każda zmiana schematu wymaga migracji i testów.
3. Interfejs Android projektować mobile-first w React/TypeScript, z osobnym układem pionowym; nie zmieniać na ślepo istniejącego desktopowego UI.
4. Przepływ live match pozostaje w backendzie. Frontend otrzymuje snapshoty/zdarzenia przez istniejącą granicę IPC.
5. Mapa 2D będzie osobną warstwą renderowania, niezależną od reguł symulacji.
6. Dane i grafiki Riot/Data Dragon muszą mieć jawne źródła, wersje i ocenę praw do redystrybucji. Nie zakładać, że dowolny asset może być dołączony do APK.
7. Gra ma działać offline po instalacji: wszystkie wymagane dane kariery, ligi, bohaterowie i zasoby muszą być lokalnie dostępne; bez obowiązkowych wywołań sieciowych w trakcie rozgrywki.

## Zakres pierwszego prototypu
- Pionowy shell aplikacji (obszar bezpieczny, przewijanie, duże cele dotykowe).
- Dashboard drużyny z danymi demonstracyjnymi i nawigacją.
- Widok meczu z ekranem draftu oraz mapą Summoner's Rift 2D w formie demonstracyjnej.
- Panel wyniku, złota, wież, czasu, statystyk 10 graczy oraz zdarzeń.
- Sterowanie x1, x2, x5, pauza i „Symuluj do końca” — na początku podłączone wyłącznie do potwierdzonych komend silnika; brak pozorowania prawdziwej symulacji.
- Testy komponentów, stanów symulacji i layoutu mobilnego.

## Docelowa symulacja
Mecz ma być deterministycznym ciągiem zdarzeń opartym o stan świata, pozycje graczy, fale minionów, zasoby, cooldowny, wizję, cele neutralne, wieże i decyzje taktyczne. Zachowania TOP/JUNGLE/MID/BOT/SUPPORT muszą wynikać z roli, champion pool, kompozycji, strategii, informacji o mapie i bieżącej sytuacji. Nie może to być skrypt z losowymi komunikatami.

## Etapy
1. Audyt istniejących komend live-match, DTO, UI i konfiguracji Tauri Android.
2. Prototyp pionowego dashboardu i nawigacji.
3. Draft oparty o rzeczywiste reguły wybranego formatu turniejowego.
4. Mapa 2D i wizualizacja snapshotów silnika.
5. Rozbudowa symulacji, balans, testy i wydajność Android.
6. Integracja lokalnych danych/assetów, ligi, transfery, finanse, kreator drużyny.
7. Budowa i testy APK na urządzeniach.

## Kryteria akceptacji prototypu
- Ekrany mieszczą się w orientacji portrait, bez poziomego przewijania.
- Główne funkcje dostępne jedną ręką, kontrolki mają wygodne pola dotykowe.
- Zmiana prędkości/pauza nie zmienia wyniku symulacji, tylko tempo prezentacji.
- „Symuluj do końca” wywołuje tę samą logikę co odtwarzanie, aż do zakończenia.
- Statystyki na ekranie pochodzą ze snapshotu silnika, nie są niezależnie wymyślane w UI.
- Zapis i odczyt kariery działają offline.
- Istniejące ścieżki desktopowe i zapisów nie są regresowane.

## Ryzyka i ograniczenia
- Samo przełączenie Tauri na Android nie daje automatycznie dobrego UI mobilnego.
- Trzeba zweryfikować pełne wsparcie zależności Rust i pluginów Tauri dla Androida.
- Wierność mapy wymaga własnego, legalnie pozyskanego/opracowanego assetu i prawidłowej geometrii.
- Oficjalne ligi, drużyny i zawodnicy wymagają źródła, daty aktualizacji i kontroli praw do wykorzystania.


## Stan adaptacji Android — 21.12.2026

- Zaimplementowano mobilny shell oraz pionowe układy dashboardu, składu, zawodników, personelu, taktyki, treningu, draftu i live match.
- Android korzysta z istniejącego silnika Rust, komend Tauri i lokalnego katalogu danych; nie utworzono osobnego silnika symulacji.
- Plugin updater Tauri jest ograniczony do desktopu, ponieważ oficjalny plugin nie obsługuje instalowania aktualizacji na Androidzie/iOS. W aplikacji mobilnej automatyczne sprawdzanie aktualizacji jest wyłączone.
- Dodano workflow GitHub Actions do budowania testowego APK arm64 oraz rozszerzono walidację PR na gałąź `develop`.
- Build lokalny: `npm ci`, a następnie `npm run tauri android build -- --apk --target aarch64`.
- Wymagane środowisko: JDK 21, Android SDK Platform 36, Build Tools 36.0.0, Android NDK oraz target Rust `aarch64-linux-android`.
- APK nie został jeszcze zbudowany ani przetestowany na urządzeniu. Workflow nie zwrócił dotąd wyników, więc poprawność kompilacji Android pozostaje niepotwierdzona.
- Tryb całkowicie offline nadal wymaga osobnego audytu wszystkich zewnętrznych zasobów i żądań sieciowych; obecność lokalnej bazy nie dowodzi pełnej niezależności od sieci.
