# Calendarul de Advent al lui Bubu

Calendar de Advent pentru clasele pregătitoare – a IV-a, făcut pentru calculator, tabla inteligentă și videoproiector. Pe ecran este un brad de Crăciun mare, într-o cameră cu fereastră și șemineu, cu câte un ornament pentru fiecare zi: glob, bomboană (salon), lacrimă, stea, clopoțel, oval sau inimă, cu numărul zilei pe el. **Jocul nu vine cu niciun conținut**: provocările le scrie învățătoarea, câte una pentru fiecare zi. Este fratele jocului „Provocările lui Bubu” și se folosește la fel.

Un copil alege ziua și apasă pe ornamentul ei, iar Bubu:

1. se cațără în brad, din creangă în creangă, până lângă ornament;
2. îl atinge, iar ornamentul sună și se leagănă;
3. ornamentul se desprinde, zboară mare în mijlocul ecranului și se deschide în două (bomboana se desface);
4. din el iese un bilețel împăturit, care se desface: întâi în două, apoi încă o dată;
5. pe bilețel scrie „Ziua 5” și provocarea, cu litere foarte mari.

Învățătoarea apasă apoi:

- **Arată răspunsul** (doar dacă provocarea are răspuns);
- **Bravo!** (steluța din stânga): confetti, aplauze și o steluță aurie pe bilețel;
- **Înapoi la brad** (bradul din dreapta): bilețelul se întoarce în ornament, iar ornamentul primește o steluță aurie: ziua a fost deschisă.

Sus, în dreapta, se vede câte zile au fost deschise. O zi deschisă se poate deschide din nou. În decembrie, ornamentul zilei de azi strălucește.

## Pentru învățătoare

Pe ecranul de la început:

- scrieți **provocările**, câte una pe rând: **primul rând este ziua 1**, al doilea ziua 2 și tot așa (cel mult 25 de zile). Numărul zilei se vede în fața fiecărui rând. Un rând gol înseamnă o zi fără provocare;
- **numerele pe brad**: amestecate (ca la un calendar de Advent adevărat) sau în ordine. Bradul arată la fel în fiecare zi;
- **scrisul**: de tipar (fontul Andika) sau de mână (fontul Playwrite România);
- **literele**: ca în listă, toate MARI sau toate mici;
- **în decembrie, se deschid doar zilele care au venit** (opțional): o zi care nu a venit are un lăcățel, iar dacă este apăsată, apare „Ziua 12 vine peste 9 zile!”;
- **închide toate globurile la loc**: zilele deschise se păstrează în browser, de la o zi la alta; butonul le închide pe toate.

Ce se poate scrie pe un rând:

| Scrieți | Pe bilețel apare |
|---------|------------------|
| `text` | textul |
| `text \| răspuns` | textul; răspunsul apare doar când apăsați „Arată răspunsul” |
| un `?` singur, între spații | o căsuță goală de completat (de exemplu, `3 + ? = 7`) |
| `[buburuze 7]` | 7 buburuze desenate, de numărat (până la 20) |

Lista se păstrează în browser. **Copiază linkul cu lista** pune lista și opțiunile în adresa paginii (după `#lista=`), ca să le deschideți pe alt calculator. Zilele deschise nu sunt în link: se păstrează doar pe calculatorul pe care s-a jucat.

**Începe jocul** trece pe ecran complet. Butoanele mici din colțul din dreapta jos: creionul (înapoi la listă), sunetul, ecranul complet.

Cu tastatura sau cu telecomanda: scrieți **numărul zilei** și apăsați **Enter**; **Spațiu** / **Enter** închide bilețelul, **R** arată răspunsul, **B** înseamnă „Bravo!”.

## Tehnic

HTML + CSS + JavaScript, fără biblioteci și fără fișiere de sunet. Scena de 1600×900 se scalează după ecran; peretele și podeaua continuă până la marginile ecranului.

```
index.html         scena (bradul, Bubu, bilețelul) și ecranul învățătoarei
css/room.css       camera, bradul, ornamentele, Bubu
css/style.css      bilețelul împăturit în 4, butoanele, ecranul învățătoarei (ca în „Provocările lui Bubu”)
js/tree.js         desenul bradului, unde atârnă ornamentele, formele lor
js/game.js         jocul: Bubu se cațără, ornamentul se deschide, bilețelul se desface, zilele deschise
js/sound.js        sunetele, făcute pe loc cu Web Audio
js/fx.js           confetti și steluțe
js/setup.js        ecranul învățătoarei
assets/            poza lui Bubu și iconița
```

Ornamentele sunt împrăștiate pe brad, nu pe rânduri: fiecare se pune cât mai departe de celelalte și de marginea bradului, iar două ornamente aproape unul sub altul (sau pe același rând) se țin și mai departe. Locul, forma și culoarea fiecăruia depind doar de numărul de zile, așa că bradul arată la fel de la o zi la alta. Formele noi se adaugă în `SHAPES` și `KINDS` din `js/tree.js`.

Fonturile vin de la Google Fonts (Andika, Playwrite RO, Baloo 2). Fără internet, jocul merge cu fonturile calculatorului.
