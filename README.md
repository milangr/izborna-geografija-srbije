# Izborna geografija Srbije

Nezavisan interaktivni prikaz rezultata parlamentarnih izbora 2026. po opštinama i regijama Srbije. Prikazani su rezultati za SNS i SL (Studentska lista), zajedno s odabranim statističkim pokazateljima.

**[Otvori interaktivni prikaz](https://milangr.github.io/izborna-geografija-srbije/)**

![Naslovna slika projekta s mapom opština Srbije](assets/preview.png)

## Šta prikazuje projekat

Mapa, XY grafikon, regionalni pregled i tabela omogućavaju poređenje izbornih rezultata s podacima o stanovništvu, starosti, obrazovanju, razvijenosti i zaradama. Prikazi su povezani, a podaci se mogu preuzeti u XLSX formatu.

Obuhvaćena je 161 opština i grad te 22 kosovske opštine s izbornim rezultatima. Beograd je prikazan kroz 17 gradskih opština. Inostranstvo i zavodi za izvršenje sankcija prikazani su zasebno.

## Cilj

Cilj je olakšati istraživanje geografskih obrazaca glasanja i poređenje opština i regija s javno dostupnim statističkim podacima. Prikaz nije zvanična stranica izbornih ili statističkih institucija. Povezanost pokazatelja na grafikonu sama po sebi ne dokazuje uzročnu vezu.

## Izvori

- **Izbori:** [Republička izborna komisija - konačni rezultati](https://www.rik.parlament.gov.rs/542645/rezultati/) i [podaci po biračkim mjestima](https://www.rik.parlament.gov.rs/export-results/680072/2).
- **Stanovništvo i starost:** [RZS - Popis 2022, starost i pol](https://publikacije.stat.gov.rs/G2024/PdfE/G202413051.pdf) i [procjene stanovništva za 2025](https://publikacije.stat.gov.rs/G2026/HtmlL/G20261178.html). Starosne grupe (0–14, 15–29, 30–44, 45–59, 60–74 i 75+) odnose se na Popis 2022. Njihovi zbirni udjeli ponderisani su brojem stanovnika iz tog popisa. Broj stanovnika i gustina odnose se na procjenu za 2025.
- **Obrazovanje:** [RZS - popisne tabele](https://popis2022.stat.gov.rs/popisni-podaci-eksel-tabele/) i [Stanje Srbije](https://stanjesrbije.rs/pokazatelj/degree/) za opštine izvan Beograda ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- **Razvijenost i zarade:** [uredba o razvijenosti](https://ras.gov.rs/uploads/2020/05/uredba-o-utvrdivanju-jedinstvene-liste-razvijenosti-regiona-i-jedinica.pdf), [RZS - zarade za 2025](https://publikacije.stat.gov.rs/G2026/HtmlL/G20261050.html) i [NBS - kurs za preračun u EUR](https://www.nbs.rs/export/sites/NBS_site/documents-eng/publikacije/sb/sb_03_26.pdf).
- **Granice i površine:** [geoBoundaries SRB ADM2](https://www.geoboundaries.org/api/current/gbOpen/SRB/ADM2/) ([korištena verzija](https://github.com/wmgeolab/geoBoundaries/raw/9469f09/releaseData/gbOpen/SRB/ADM2/geoBoundaries-SRB-ADM2_simplified.geojson)), uz podatke OpenStreetMap i Wambacher: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Za Beograd i Kosovo korišteni su [RIK-ovi vektorski slojevi](https://www.rik.parlament.gov.rs/542645/rezultati/), za površine Beograda [RZS godišnjak](https://publikacije.stat.gov.rs/G2025/pdf/G20252058.pdf), a za osnovni obris Kosova [Eurostat GISCO NUTS 2024](https://gisco-services.ec.europa.eu/distribution/v2/nuts/nuts-2024-files.html) (© EuroGeographics © UN-FAO © Turkstat).

Za kosovske opštine nisu dostupni uporedivi demografski pokazatelji. Pojednostavljene granice služe za prikaz, ne za precizno utvrđivanje administrativnih granica. Detaljnija objašnjenja nalaze se u odjeljku **Napomene i izvori** na [stranici projekta](https://milangr.github.io/izborna-geografija-srbije/).

## Skale boja

Boje mape i XY krugova koriste iste četiri klase: narandžastu, svijetlonarandžastu, svijetloplavu i plavu. Pragovi razlike na 1.000 izašlih su −50, 0 i 50, razlike glasova −5.000, 0 i 5.000, a zarada 750, 800 i 850 €. Udjeli SNS i SL koriste zajedničke fiksne pragove 35%, 50% i 65%. Ostali brojčani pokazatelji koriste zaokružene kvartile svih opština s dostupnim podatkom; pragovi se ne mijenjaju filtriranjem. Razvijenost ide od IV (uključujući devastiranu podgrupu V) do I. Regije imaju zasebne kategorijske boje. Gustina tačaka na mapi zadržava tri nivoa.

## Licenca i kontakt

Izvorni kod projekta dostupan je pod [MIT licencom](LICENSE). Podaci, geometrije i drugi materijali preuzeti od trećih strana zadržavaju uslove svojih izvora i nisu obuhvaćeni ovom licencom.

Kontakt: [milan.grahovac@codis.tech](mailto:milan.grahovac@codis.tech).
