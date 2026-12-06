# AR pracovné listy

Webová rozšírená realita pre pracovné listy. Všetko beží v prehliadači, nič sa neinštaluje.

## Môj motýľ (Objav v EDU)

- `ar.html?id=motyl` – detská kresba krídel sa prenesie na 3D motýľa, ktorý vyletí z papiera; tlačidlo Životný cyklus
  ukáže vajíčka, húsenicu, kuklu a motýľa
- `ar.html` + `ar-verzia.json` – spoločná AR stránka pre listy (nastavenie každého listu je v `<id>/config.json`)

## Navrhni svoju mincu (Rok s peniazmi · 5PEŇAZÍ NBS)

- `minca.html` – AR stránka: kamera nájde mincu na pracovnom liste, načíta detskú kresbu a prenesie ju na
  otáčajúcu sa 3D mincu (vrúbkovaný okraj, na rube vystúpená koruna); spustí sa rozprávanie
- `minca/` – marker (`marker.png`, `targets.mind`), rozprávanie (`rozpravanie.mp3`), `verzia.json`
- `compile.html` – z obrázka markera vyrobí súbor `targets.mind`
- `lib/` – knižnice MindAR 1.2.5 a three.js r160, uložené lokálne

Pri každej zmene stránky alebo markera zvýš číslo verzie v `minca.html` (`VERZIA`) aj v `minca/verzia.json` –
telefóny so staršou verziou si potom samy načítajú novú.

Stránka musí bežať cez HTTPS (GitHub Pages), inak prehliadač kameru nepovolí.
