# DOKUMENTACE ALGORITMU DUPLEXITY

Tento dokument detailně popisuje funkčnost skriptu, použité algoritmy a logiku vyhodnocování shod.

## 1. Co funkce dělá
Funkce `=duplexity()` slouží k porovnání dvou seznamů dat (zdrojový vs. cílový) a nalezení nejpravděpodobnějších shod. Je navržena tak, aby si poradila s překlepy, různými formáty zápisu a chybějícími částmi názvů.

**Syntaxe:**
`=duplexity(zdroj_dat; cilova_data; "typ_dat"; citlivost)`

## 2. Podporované typy dat a jejich logika

### A. IČO (`"ico"`)
Používá se pro přesné párování firem podle identifikačního čísla.
*   **Normalizace:** Odstraní všechny mezery a nečíselné znaky. Pokud je číslo kratší než 8 znaků, doplní zleva nuly (např. `12345` -> `00001234`).
*   **Logika:** Binární shoda (ANO/NE). Nerozhoduje citlivost.
*   **Rychlost:** Extrémně rychlé (využívá indexaci).

### B. URL (`"url"`)
Používá se pro párování webových adres.
*   **Normalizace:**
    1. Převede na malá písmena.
    2. Odstraní protokol (`http://`, `https://`).
    3. Odstraní prefix `www.`.
    4. Odstraní vše za prvním lomítkem (podstránky, parametry).
    5. Příklad: `https://WWW.Alza.cz/kontakt` -> `alza.cz`.
*   **Logika:** Přesná shoda domén (ANO/NE). Nerozhoduje citlivost.

### C. Telefon (`"phone"`)
Pro párování telefonních čísel.
*   **Normalizace:** Odstraní vše kromě čísel. Odstraní předvolby `+420`, `00420`, `420` (a slovenské `421`).
*   **Logika:**
    1. Přesná shoda normalizovaných čísel.
    2. "Containment" (obsahování) - pokud jedno číslo obsahuje druhé (např. `123456789` vs `456789`).
*   **Rychlost:** Velmi rychlé.

### D. Firma (`"company"`) - **Nejkomplexnější algoritmus**
Toto je hlavní část skriptu používající pokročilou "Fuzzy" logiku pro hledání podobných názvů.

#### 1. Fáze: Normalizace (Čištění)
Než se názvy porovnají, projdou 8 kroky čištění, aby se odstranil "šum":
1.  **CamelCase Split:** Rozdělí slova spojená velkým písmenem (`AlzaCz` -> `Alza Cz`).
2.  **Lowercase:** Vše se převede na malá písmena.
3.  **Diakritika:** Odstraní háčky a čárky (`Škoda` -> `skoda`).
4.  **Separátory:** Nahradí tečky, pomlčky a podtržítka mezerami.
5.  **Speciální znaky:** Odstraní vše, co není písmeno nebo číslo.
6.  **Sjednocení mezer:** Odstraní nadbytečné mezery.
7.  **Právní formy:** Odstraní označení jako `s.r.o.`, `gmbh`, `a.s.`, `spol s r o` atd.
8.  **Regionální přípony:** Odstraní `cz`, `sk`, `eu` na konci názvů.

*Příklad:* `"Shoptet s.r.o."` -> `"shoptet"`

#### 2. Fáze: Výpočet shody (Algoritmy)
Porovnávají se očištěné názvy pomocí 5 různých matematických metod. Každá má jinou váhu podle toho, jak je spolehlivá:

| Algoritmus | Váha | Co dělá | Kdy pomáhá |
|------------|------|---------|------------|
| **Token Set Ratio** | **30 %** | Porovnává množinu slov bez ohledu na pořadí. | Když jsou slova přehozená (`Auto Škoda` vs `Škoda Auto`). |
| **Partial Ratio** | **25 %** | Hledá nejlepší shodu kratšího názvu uvnitř delšího. | Když jeden název obsahuje něco navíc (`Shoptet` vs `Shoptet a.s.`). |
| **Levenshtein** | **20 %** | Počítá počet úprav (přidání/ubrání písmene) nutných k přepsání jednoho slova na druhé. | Klasické překlepy (`Karel` vs `Karel`). |
| **Jaro-Winkler** | **15 %** | Podobné jako Levenshtein, ale dává bonus, pokud se shoduje začátek slova. | Jména a názvy, které začínají stejně. |
| **N-gramy** | **10 %** | Rozseká slovo na trojice písmen a porovnává shodu těchto trojic. | Když je slovo hodně zkomolené. |

#### 3. Fáze: Výpočet finálního skóre
Výsledné skóre se počítá kombinací:
*   **40 %** tvoří vážený průměr výše uvedených metod.
*   **60 %** tvoří výsledek té **nejlepší** metody z nich.
*   *Důvod:* Pokud jedna metoda najde silnou shodu (např. přesná shoda slov), chceme, aby to přebilo ostatní metody, které mohou vracet nižší čísla.

#### 4. Fáze: Speciální "Boosty" (Bonusy)
Pokud algoritmus najde specifický typ rozdílu, uměle zvýší skóre (boost), protože jde pravděpodobně o stejnou firmu:
*   **Jen chybějící mezera:** `FirmaTest` vs `Firma Test` -> Boost na **92 %**.
*   **Jen diakritika:** `Česká` vs `Ceska` -> Boost na **95 %**.
*   **Liší se jen právní formou:** `Firma s.r.o.` vs `Firma a.s.` -> Boost na **92 %**.
*   **Liší se jen příponou země:** `Firma CZ` vs `Firma` -> Boost na **88 %**.
*   **1-2 překlepy:** Pokud jsou slova dlouhá a mají jen 1-2 chyby -> Boost dynamicky.

## 3. Citlivost (Threshold)
Parametr `citlivost` (1-10) určuje, jak vysoké skóre (0-100 %) je potřeba, aby to skript označil za shodu.

| Citlivost | Nutná shoda (%) | Použití |
|-----------|------------------|---------|
| **10** (Max) | 98 % | Skoro identické. Nepustí žádné překlepy. |
| **8-9** | 90-95 % | Pustí jen drobné rozdíly (diakritika, 1 písmeno). |
| **5** (Doporučeno) | **75 %** | Ideální střed. Odhalí většinu variant, minimum falešných shod. |
| **1-3** | 55-65 % | Hodně volné. Najde i vzdálené podobnosti, ale může chybovat. |

## 4. Výstupní hodnoty
Funkce vrací dva sloupce:
1.  **Hodnota:** Nalezený text z cílového sloupce (nebo `(nenalezeno)`).
2.  **Typ shody:**
    *   `Přesná shoda`: Skóre >= 98 %.
    *   `Podobnost XY %`: Skóre mezi prahem (např. 75 %) a 98 %.
    *   `-`: Žádná shoda nenašla skóre nad stanovený práh.

## 5. Tipy pro použití
*   **Velká data:** Script má v Google Tabulkách limit 6 minut na běh. Pro tisíce řádků raději kopírujte vzorec po částech (např. po 500 řádcích).
*   **Uvozovky:** Nezapomeňte typ dat psát v uvozovkách: `"company"`.
*   **Testování:** Pokud si nejste jistí, zkuste nejdříve citlivost 5. Pokud nenajde jasné shody, snižte na 3-4. Pokud nachází nesmysly, zvyšte na 6-7.
