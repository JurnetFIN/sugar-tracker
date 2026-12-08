> Historiallinen raportti Vue-siirrosta ja aiemmasta K-Ruoka-integraatiosta. Nykyinen tuotehaku käyttää S-kauppoja; ajantasainen sopimus on [PRODUCT_DATA.md](PRODUCT_DATA.md) ja testitulokset [TESTING.md](TESTING.md).

# Vue-käyttöliittymä ja K-Ruoka-tuotehaku

## Lopputulos ja hyväksynnän rajat

Käyttöliittymä on siirretty Vue 3:een käyttäjän vahvistaman päätöksen mukaisesti. Julkinen aloitusnäkymä on tuotehaku. Vanha ruokapäiväkirja, liikuntapäiväkirja, tilastot, ravintoarvovertailu ja asetukset on siirretty Vue-näkymiksi. Käyttäjätilit liittyvät vain aiemmin olemassa olleeseen vapaaehtoiseen päiväkirjaan.

K-Ruoka-kutsut on toteutettu oikeaan käyttäjän ilmoittamaan osoitteeseen. Tuotantokoodi ei korvaa epäonnistunutta hakua esimerkkituotteilla. Oikeaa JSON-vastausta ei saatu tässä ympäristössä: palvelinpyyntö epäonnistui DNS-virheeseen ja selainosoitteen avaus päätyi K-Ruoan etusivulle. CORS-otsakkeita ei voitu varmistaa. Integraation vastaussopimus, hintojen merkitys ja tarjousehtojen tarkka luokittelu ovat siksi edelleen varmistettavia. Tämä ei ole ilmoitus kokonaan hyväksytystä live-integraatiosta.

## Arkkitehtuuripäätökset

| Osa | Ratkaisu ja peruste |
| --- | --- |
| Käyttöliittymä | Vue 3 SFC + Composition API; PrimeVue 4.5.5. Aiempi käyttämätön PrimeVue 5 korvattiin nimenomaisesti versiolla 4. |
| Palvelin | Nykyinen Next.js säilyy API-, NextAuth- ja HTTP-kuorena. Näin tietokantaa, istuntoja, validointia ja laskentaa ei kirjoitettu uudelleen. React jää Next.js-kuoreen, pieneen Vue-käynnistyssiltaan ja virherajaan. Vue käynnistyy vasta React-hydraation jälkeen. |
| Käännökset | Vue I18n 11, fi-oletus, en-vaihtoehto, localStorage, yhteiset JSON-tiedostot ja erillinen PrimeVue-lokalisointi. Valinta päivittää myös dokumentin kielen, otsikon, valuutat ja päivämäärät. |
| Teema | `themes/tokens.ts` on värien, typografian ja tilojen lähde; oma PrimeVue-preset käyttää samoja arvoja. Rakenteen tyylit ovat `themes/app.css`-tiedostossa. |
| Tuotetiedot | Ulkoiset osittaiset kentät → konservatiivinen mapper → ketjusta riippumaton sisäinen `CatalogProduct`. Käyttöliittymä ei käsittele K-Ruoan vastausrakennetta. |
| Kutsut | Saman alkuperän julkinen Next.js-reitti, kiinteä palvelinpuolen kohdeosoite, parametrien validointi, 10 s HTTP-aikakatkaisu ja pyyntöjen peruutus. Selain ei tarvitse K-Ruoan CORS-lupaa. |
| Haku | 400 ms debounce, vähintään kaksi merkkiä, offset/limit, 24 tuotetta sivulla, enintään 100 upstream-tuotetta pyynnössä. Vanhentuneet vastaukset eivät korvaa uusinta hakua. |
| Välimuisti | Prosessikohtainen 60 sekunnin, enintään 100 avaimen muistivälimuisti. Kauppa, kieli, hakusana ja sivu kuuluvat avaimeen. Virheitä ei välimuistiteta. |
| Rakennus | Vite kokoaa Vue-käyttöliittymän `public/client`-hakemistoon; Next.js kokoaa palvelimen. Päiväkirjanäkymät latautuvat tarvittaessa. Navigointi käyttää normaaleja URL-linkkejä, kielenvaihto ei lataa sivua uudelleen. |

Vue I18n-, Vue- ja PrimeVue 4 -riippuvuudet saatiin asennettua paikallisesta npm-välimuistista. Verkkorajoitus esti tavallisen Vite Vue -lisäosan ja vue-tsc:n asentamisen. Siksi käytössä on lyhyt viralliseen `@vue/compiler-sfc`-kääntäjään perustuva build-sovitin ja käännettyjen SFC-skriptien TypeScript-tarkistus. Tämä ei vastaa vue-tsc:n täydellistä template- ja komponenttiparametrien tyyppipäättelyä. Vue-tiedostot jäsennetään lintissä Vue-parserilla; React hook -sääntöjä ei sovelleta Vue setup -koodiin.

## Tietojen oikeellisuus

- Normaalihinta, tarjoushinta ja Plussa-tarjous esitetään erillisinä. Tuntematonta tarjoustyyppiä ei tulkita yleiseksi tarjoukseksi. Hintalajittelu käyttää normaalihintaa, jos yleistä ehtovapaata tarjousta ei ole varmistettu.
- Alennusprosentti näytetään vain rajapinnan ilmoittamana. Sovellus ei laske alennuksia, pantteja tai kokonaishintoja.
- `componentPrice` näytetään erillisenä lähdetietona silloin, kun se on yksiselitteinen luku tai teksti. Sisältymistä hintaan ei oleteta eikä komponenttia lisätä hintaan.
- Puuttuva hinta pysyy tuntemattomana, tunnettu nollahinta säilyy nollana. Numeerista EAN-arvoa ei täydennetä eikä puuttuvia etunollia keksitä.
- Tuotenimi vaihtuu fi/en-kielen mukana; puuttuvalle englannille käytetään suomea. Tuotekuvat ladataan viivästetysti ja virheellisen kuvan tilalle tulee teksti.
- Tarjouksen alku ja loppu huomioidaan. Päivämäärämuotoinen loppupäivä sisältää koko Suomen paikallisen päivän. Päivän vaihtuminen huomioidaan myös avoimessa näkymässä.
- Myymälä- ja verkkosaatavuus ovat erillisiä. Vain erikseen ilmoitetut kanavakohtaiset totuusarvot tulkitaan. Yleinen saatavuusteksti ei muutu varastosaldoksi.
- Yksikköhinnat ryhmitellään yksiköittäin. Tuntemattomalla vertailuyksiköllä ilmoitettuja arvoja ei laiteta numeeriseen yksikköhintavertailuun.
- Suodatus ja lajittelu koskevat nykyistä hakusivua. Käyttöliittymä kertoo rajauksen; tuloksia ei väitetä koko tuoteluettelon halvimmiksi.
- Tuntemattomissa monimutkaisissa mitta-, alkuperä-, kuva- ja kategoriarakenteissa näytetään puuttuva tieto arvaamisen sijaan. Nämä mapper-haarat on tarkennettava oikean vastauksen avulla.
- Vanha kuvitteellinen ravintoarvoaineisto on eristetty `backend/fixtures`-hakemistoon ja merkitty käyttöliittymässä. Sitä ei käytetä julkisen tuotehaun datana eikä K-Ruoka-haun varavaihtoehtona.

## Ulkoasu ja responsiivisuus

Tutustuttiin [Kelan ohjeisiin](https://design.kela.fi/ohjeet-ja-mallit/), [väreihin](https://design.kela.fi/visuaalinen-ilme/varit/), [typografiaan](https://design.kela.fi/visuaalinen-ilme/typografia/), [välistyksiin](https://design.kela.fi/visuaalinen-ilme/layout-ja-sommittelu/valistykset/) sekä [taulukoihin ja listoihin](https://design.kela.fi/ohjeet-ja-mallit/suunnittelumallit/taulukot-ja-listat/).

Päävärinä käytetään dokumentoitua KDS-sinistä `#003580`; muut sävyt muodostavat sovelluksen oman neutraalin paletin. Välistysasteikko perustuu 8 px:iin ja tiiviit osat 4 px:iin. Fonttipino käyttää Latoa/Noto Sansia niiden ollessa laitteella saatavilla ja muulloin Arialia. Ulkoisia fonttilatauksia ei lisätty. Kelan logoa, graafisia tunnuksia tai viranomaispalvelun vaikutelmaa ei kopioida.

Leveällä näytöllä tuotteet asettuvat rinnakkaisiin tietosarakkeisiin. Mobiilissa nimi, hinnat, saatavuus ja avattavat lisätiedot ryhmitellään tuotteittain; navigaatio siirtyy Draweriin. Neljän tuotteen vertailu aukeaa Dialogiin. Koristeelliset vanhat hero-, kortti- ja kaaviomarkkinointiosat sekä Tailwind/Recharts-riippuvuudet poistettiin. Tilastojen varsinainen kaavio ja tarkat arvot säilyvät kevyenä SVG:nä ja taulukkona.

## Tiedostot

| Ryhmä | Lisätyt tai olennaisesti muutetut tiedostot |
| --- | --- |
| API ja tietomallit | `backend/models/catalog.ts`, `backend/integrations/kruoka/config.ts`, `types.ts`, `mapper.ts`, `service.ts`, `app/api/catalog/products/route.ts` |
| Vue-perusta | `frontend/App.vue`, `main.ts`, `i18n.ts`, `env.d.ts`, `Shell.tsx`, `VueMount.tsx` |
| Lokalisointi | `frontend/locales/fi.json`, `en.json`, `prime.ts` |
| Jaettu logiikka | `frontend/composables/useCatalog.ts`, `useResource.ts`, `useFormat.ts`, `frontend/lib/http.ts`, `auth.ts`, `config.ts` |
| Näkymät | `frontend/views/ProductsView.vue`, `FoodView.vue`, `ActivityView.vue`, `StatisticsView.vue`, `LabelsView.vue`, `SettingsView.vue`, `PrivacyView.vue`, `DevLoginView.vue` |
| Tuotekomponentit | `frontend/components/ProductPrice.vue`, `ProductFacts.vue` |
| Teema | `themes/tokens.ts`, `preset.ts`, `app.css` |
| Palvelinkuori | `app/layout.tsx`, `page.tsx`, `error.tsx`, `not-found.tsx`, `products/page.tsx`, `privacy/page.tsx`, `dev-login/page.tsx`, `(app)/layout.tsx` sekä olemassa olevat kuusi `(app)`-sivua |
| Vanha aineisto | `backend/fixtures/diary-products.ts`, `backend/integrations/products.ts`, `scripts/seed.ts` |
| Rakennus ja tarkistukset | `package.json`, `package-lock.json`, `vite.config.mts`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`, `scripts/dev.mjs`, `vue-plugin.mjs`, `vue-plugin.d.mts`, `check-vue.mjs`, `check-source.mjs`, `.gitignore`, `.env.example`, `.github/workflows/ci.yml` |
| Testit | `tests/fixtures/kruoka.ts`, `tests/unit/catalog.test.ts`, `catalog-search.test.ts`, `localization.test.ts`, `tests/integration/catalog.test.ts`, `providers.test.ts`, `api.test.ts`, `tests/e2e/catalog.spec.ts`, `journeys.spec.ts`, `playwright.config.ts` |
| Dokumentaatio | `README.md`, `docs/ARCHITECTURE.md`, `PRODUCT_DATA.md`, `TESTING.md`, `IMPLEMENTATION_REPORT.md`, tämä raportti ja `CHANGELOG.md` |

Vanhat yhdeksän React-käyttöliittymäkomponenttia, React-resurssihook, vanha frontend API-apuri, `app/globals.css` ja tarpeettomat sisäisen layoutin loading/error-toteutukset poistettiin.

## Testit ja havaitut rajoitteet

Ajantasaiset lopulliset komentotulokset ovat [TESTING.md](TESTING.md)-tiedostossa. Testivastaukset ovat erikseen merkittyä synteettistä testiaineistoa, eivät tallennettuja oikeita K-Ruoka-vastauksia.

Rajapintatestit kattavat muun muassa EAN-merkkijonot, tuntemattomat ja nollahinnat, voimassaolon Suomen aikavyöhykkeellä, puuttuvat kentät, virheellisen formaatin, HTML-vastauksen, verkkovirheet, 429-tilan, HTTP-peruutuksen, aikakatkaisun ja välimuistin avainten erottelun. Hakulogiikan testissä varmistetaan debounce ja myöhästyneen vastauksen torjunta.

Rakennettua käyttöliittymää testattiin Chrome-selaimessa paikallisesti välitetyillä testivastauksilla. Leveydet 360, 390, 768 ja 1440 px, pitkät nimet, hinnat, kielenvaihto ilman reloadia, valinnan säilyminen, sivutus, vertailu, tyhjät tulokset ja virhetilat tarkistettiin. Sovelluksen käsittelemättömiä JavaScript-virheitä ei tässä tuotetestissä esiintynyt. Tarkoituksella rikkinäiset kuvat ja 502-vastaus tuottavat selaimen odotetut resurssivirheet.

Lisäksi varmistettiin React-hydraation jälkeinen Vue-käynnistys todellisella `VueMount`-komponentilla ilman hydraatio- tai konsolivirheitä. Päiväkirjan selainregressiossa ruokien ja liikunnan CRUD, SQL-tilannekuvat, tilastot, ravintoarvovertailu, asetusten säilyminen ja poistovahvistukset toimivat oikeaa sovelluspalvelua ja kertakäyttöistä PGlite-muistitietokantaa vasten. Testi-istunto välitettiin paikallisesti, joten tämä ei ole Google-kirjautumisen testi.

Kokonaisen HTTP-palvelinketjun Playwright-ajo käynnistettiin, mutta paikalliset verkkopyynnöt estyivät (`EACCES` / `ERR_NETWORK_ACCESS_DENIED`); sisäinen esikatseluselain aikakatkaistiin. Lisäksi ympäristön Playwright Chromium -binääri puuttuu. Google OAuthia, tuotantotietokantaa, oikeaa K-Ruoka-hakua tai onnistunutta CORS-kutsua ei väitetä testatuiksi. Saavutettavuus- tai tuotantovalmiusauditointia ei tehty.

## Kriittinen arvio ja jatkokehitys

| Prioriteetti | Ehdotus ja peruste |
| --- | --- |
| **P0** | Varmista oikea JSON-vastaus käyttöympäristöstä. Tarkista erityisesti tarjouskoodit/ehtojen yksikkökohtaisuus, panttien sisältyminen hintaan, hinta- ja mittayksiköt, kuvat sekä saatavuuden kanavat. Älä ota tuntemattomia tarjouksia julkisiksi vertailuhinnoiksi. |
| **P0** | Suorita normaali HTTP/NextAuth/Google-kirjautumisen ja aidon tietokannan regressiokierros ympäristössä, jossa verkkoyhteydet toimivat. Paikallisesti välitetyt selaintestit eivät korvaa sitä. |
| **P0** | Toista lopullinen Next.js-build normaalissa kirjoitettavassa ympäristössä. Build onnistui tämän työn aikana, mutta viimeisimmissä uusinta-ajoissa ympäristön satunnainen `EPERM` esti tulostiedostojen luomisen myös erillisessä hakemistossa. |
| **P1** | Korvaa rajattu SFC-build- ja tyyppitarkistussovitin virallisella Vite Vue -lisäosalla, vue-tsc:llä ja Vue ESLint -säännöillä, kun paketit ovat ladattavissa. Tämä vähentää ylläpidettävää työkalukoodia ja parantaa template-tyyppitarkistusta. |
| **P1** | Lisää kaupan valinta oikealla nimellä ja tunnisteen sijaan haku, jos luotettava kaupparajapinta saadaan käyttöön. Säilytä kauppakohtaisuus kaikessa vertailussa. |
| **P1** | Tue globaalia hakutulosten lajittelua/suodatusta vasta, kun upstreamin tuetut parametrit on varmistettu. Nykyinen sivukohtainen rajaus on tarkoituksella näkyvä. |
| **P1** | Kun julkista käyttöä alkaa olla, mittaa upstream-viiveet ja 429-vastaukset sekä lisää todellisen tarpeen mukainen pyyntömäärän/concurrency-rajoitus. Nykyinen muistivälimuisti ei ole kaikkien palvelininstanssien yhteinen. |
| **P1** | Korvaa päiväkirjan kuvitteellinen ravintoarvoluettelo varmennetuilla ravintoarvoilla tai anna kirjata oman pakkauksen arvot lähdetietoineen. Nykyisiä arvoja ei pidä käyttää todelliseen ravinnonseurantaan. |
| **P1** | Lisää aineosat, allergeenit, ravintoarvot per 100 g/ml, pakkausmäärä ja tarjouksen ostomäärä/jäsenyysehdot, kun niiden lähdekentät on varmistettu. Nämä tukevat vertailua enemmän kuin koristeelliset tilastot. |
| **P2** | Tallenna haun, suodattimien ja valitun kaupan tila URL:iin. Se helpottaisi hakujen jakamista ja paluuta selaimen takaisin-painikkeella. |
| **P2** | Lisää käyttäjän valitsema pysyvä vertailulista ja varmennetun EAN-koodin kautta toisen kauppaketjun vertailu. Ei tuoteidentiteetin arvaamista nimestä. |
| **P2** | Harkitse myöhemmin palvelinkuoren keventämistä. Nykyinen Next.js/React-kuori ja Vue tuovat kaksi ajonaikaista ympäristöä, mutta kuoren vaihtaminen tässä työssä olisi laajentanut muutosta myös toimivaan autentikointiin. |

Suorituskyvyn kannalta tärkeimmät tehdyt muutokset ovat debounce, peruutus, rajattu välimuisti, maltillinen sivukoko, kuvien lazy loading sekä päiväkirjanäkymien lazy loading. Build jakaa myös jaetun Vue-, PrimeVue- ja i18n-koodin erillisiin moduuleihin. Next.js-kuori lisää oman React-ajonaikaisen koodinsa. Käyttäjän todellista verkkolatausaikaa ei mitattu. Virtuaalilistoja tai uutta tilanhallintakirjastoa ei tarvita 24 tuotteen sivukoolla.

Ensin kannattaa yksinkertaistaa käännös-/build-työkalut virallisilla työkaluilla ja varmistaa oikea tuotetietosopimus. Uusia abstraktioita kauppaketjuja, välimuistipalvelimia tai tilinhallintaa varten ei tarvita ennen todellista käyttötarvetta.
