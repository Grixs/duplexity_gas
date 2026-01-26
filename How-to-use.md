# 📘 DUPLEXITY - Uživatelský manuál

## 🎯 Co je DUPLEXITY?

DUPLEXITY je pokročilý nástroj pro **fuzzy matching** (inteligentní porovnávání) dat v Google Sheets. Umožňuje vám zjistit, zda nové firmy z akvizice již existují ve vašem CRM, i když se názvy mírně liší.

### ✨ Hlavní výhody:
- 🔍 **Toleruje překlepy** - "Shoptet" najde "Shopptet"
- 📝 **Ignoruje právní formy** - "Firma s.r.o." = "Firma"
- 🌍 **Ignoruje diakritiku** - "Škoda" = "Skoda"
- 🎨 **Rozpozná různé formáty** - "TaylorWessing" = "Taylor Wessing"
- 📊 **Podporuje více typů dat** - názvy firem, IČO, URL, telefony

---

## 🚀 Základní použití

### 📋 Scénář: Kontrola nových akvizic proti CRM

**Máte:**
- 📁 List "**CRM**" - vaše stávající zákazníci (databáze)
- 📁 List "**Akvizice**" - nové firmy k ověření

**Chcete zjistit:**
Které firmy z akvizice již jsou v CRM?

---

## 🔧 Syntaxe funkce

```
=duplexity(rangeA; rangeB; typ; citlivost)
```

### 📌 Parametry:

| Parametr | Popis | Příklad |
|----------|-------|---------|
| **rangeA** | 🔍 **Zdroj** - co chcete najít | `Akvizice!A2:A100` |
| **rangeB** | 📚 **Databáze** - kde se hledá | `CRM!A2:A500` |
| **typ** | 📊 Typ dat | `"company"` / `"ico"` / `"url"` / `"phone"` |
| **citlivost** | 🎚️ Přísnost (1-10) | `5` (střední), `8` (přísná), `2` (volná) |

---

## 💡 Praktické příklady

### 📝 Příklad 1: Porovnání jedné firmy s celou databází

**Situace:** Máte jednu firmu v buňce A2 na listu "Akvizice" a chcete zjistit, zda je v CRM.

**Vzorec v buňce B2:**
```
=duplexity(A2; CRM!A$2:A$500; "company"; 5)
```

**Výsledek:**
```
A2: Shoptet s.r.o.
B2: [["Shoptet", "Přesná shoda"]]
```

---

### 📊 Příklad 2: Porovnání celého rozsahu (range)

**Situace:** Máte 100 firem v Akvizice!A2:A101 a chcete je všechny zkontrolovat proti CRM.

**Vzorec v buňce B2:**
```
=duplexity(A2:A101; CRM!A$2:A$500; "company"; 5)
```

**Výsledek:**
- Funkce vrátí 100 řádků výsledků
- Každý řádek obsahuje 2 sloupce: `[shoda, typ shody]`

**Příklad výstupu:**

| A (Akvizice) | B (Shoda) | C (Typ) |
|--------------|-----------|---------|
| Shoptet s.r.o. | Shoptet | Přesná shoda |
| Microsoft CZ | Microsoft | Podobnost 92% |
| Neznámá firma | (nenalezeno) | - |
| Google Inc. | Google | Přesná shoda |

---

### 🔄 Příklad 3: Porovnání mezi dvěma listy

**Situace:** Máte firmy na různých listech.

**Vzorec:**
```
=duplexity(Akvizice!A2:A101; CRM!A2:A500; "company"; 5)
```

---

### 🎯 Příklad 4: Různé typy dat

#### 🏢 Názvy firem (company)
```
=duplexity(A2:A100; CRM!A2:A500; "company"; 5)
```
- Toleruje překlepy, právní formy, diakritiku
- Citlivost 1-10 (5 = střední)

#### 🔢 IČO (ico)
```
=duplexity(A2:A100; CRM!B2:B500; "ico"; 10)
```
- Přesná shoda 8 číslic
- Ignoruje formátování (mezery, pomlčky)

#### 🌐 URL/Domény (url)
```
=duplexity(A2:A100; CRM!C2:C500; "url"; 10)
```
- Porovnává pouze doménu
- Ignoruje protokol (http/https), www, cesty

#### 📞 Telefony (phone)
```
=duplexity(A2:A100; CRM!D2:D500; "phone"; 10)
```
- Ignoruje formátování (+420, mezery, pomlčky)
- Podporuje částečnou shodu

---

## 🎚️ Citlivost (1-10)

| Hodnota | Práh | Použití |
|---------|------|---------|
| **1-3** | 0.55-0.65 | 🟢 **Volná** - najde i velmi odlišné názvy |
| **4-6** | 0.70-0.80 | 🟡 **Střední** - vyvážené (doporučeno) |
| **7-10** | 0.85-0.98 | 🔴 **Přísná** - pouze velmi podobné názvy |

**Doporučení:**
- Pro názvy firem: `5` (střední)
- Pro IČO/URL/telefony: `10` (přísná)

---

## 📖 Vysvětlení pojmů

### 🔍 Zdroj (rangeA)
**Co to je:** Data, která chcete **ověřit/najít**

**Příklad:**
- Nové firmy z akvizice
- Seznam firem k deduplikaci
- Firmy z externího zdroje

### 📚 Databáze (rangeB)
**Co to je:** Referenční data, **ve kterých se hledá**

**Příklad:**
- Váš CRM
- Master databáze zákazníků
- Oficiální seznam firem

### 🎯 Logika porovnání

```
Pro každou firmu ze ZDROJE (rangeA):
  ├─ Hledej nejlepší shodu v DATABÁZI (rangeB)
  ├─ Pokud najdeš shodu → vrať ji
  └─ Pokud nenajdeš → vrať "(nenalezeno)"
```

---

## 🛠️ Instalace a nastavení

### 1️⃣ Přidání skriptu do Google Sheets

1. Otevřete váš Google Sheets
2. Klikněte na **Rozšíření** → **Apps Script**
3. Smažte výchozí kód
4. Zkopírujte celý obsah souboru [`Duplexity_GAS_AIO_V1.1.gs`](Duplexity_GAS_AIO_V1.1.gs)
5. Vložte do editoru
6. Klikněte na **Uložit** (💾)
7. Pojmenujte projekt (např. "Duplexity")

### 2️⃣ První použití

1. Vraťte se do Google Sheets
2. Do buňky napište vzorec:
   ```
   =duplexity(A2; B2:B100; "company"; 5)
   ```
3. Stiskněte **Enter**
4. Při prvním spuštění budete požádáni o **autorizaci**
5. Klikněte na **Zkontrolovat oprávnění** → **Povolit**

---

## 🎨 Praktický workflow

### 📋 Krok za krokem: Kontrola akvizic

#### 1️⃣ Příprava dat

**List "CRM":**
```
A          | B        | C
-----------|----------|----------
Shoptet    | 12345678 | shoptet.cz
Microsoft  | 87654321 | microsoft.com
Google     | 11111111 | google.com
```

**List "Akvizice":**
```
A                | B        | C
-----------------|----------|----------
Shoptet s.r.o.   | 12345678 | www.shoptet.cz
Microsft CZ      | 87654321 | microsoft.com
Apple Inc.       | 99999999 | apple.com
```

#### 2️⃣ Přidání vzorce

V buňce **D2** na listu "Akvizice":
```
=duplexity(A2:A4; CRM!A$2:A$4; "company"; 5)
```

#### 3️⃣ Výsledek

```
D2: Shoptet       | E2: Přesná shoda
D3: Microsoft     | E3: Podobnost 92%
D4: (nenalezeno)  | E4: -
```

#### 4️⃣ Interpretace

- ✅ **Shoptet** - již v CRM (přesná shoda)
- ⚠️ **Microsoft** - pravděpodobně v CRM (překlep)
- ❌ **Apple** - nový zákazník (není v CRM)

---

## 🔬 Pokročilé použití

### 🎯 Kombinace s podmíněným formátováním

1. Vyberte sloupec s výsledky
2. **Formát** → **Podmíněné formátování**
3. Nastavte pravidla:
   - 🟢 Obsahuje "Přesná shoda" → zelená
   - 🟡 Obsahuje "Podobnost" → žlutá
   - 🔴 Obsahuje "(nenalezeno)" → červená

### 📊 Vytvoření přehledové tabulky

```
=COUNTIF(D:D; "Přesná shoda")     → Počet přesných shod
=COUNTIF(D:D; "*Podobnost*")     → Počet podobných
=COUNTIF(D:D; "(nenalezeno)")    → Počet nových
```

---

## ❓ Časté otázky (FAQ)

### ❓ Proč funkce vrací chybu?

**Možné příčiny:**
1. ❌ Typ dat není v uvozovkách: `"company"` ✅ ne `company` ❌
2. ❌ Nesprávný oddělovač: použijte `;` ne `,`
3. ❌ Prázdný rozsah v databázi

### ❓ Jak zrychlit výpočet?

1. 🎯 Použijte menší rozsahy (ne celé sloupce)
2. 🔢 Pro IČO/URL/telefony je výpočet rychlejší než pro názvy
3. 📊 Rozdělte velké datasety na menší části

### ❓ Existuje limit na počet řádků?

**Odpověď:** ❌ **Žádný pevný limit neexistuje**, ale:

**Praktická omezení:**
- ⏱️ **Časový limit Google Apps Script**: 6 minut pro custom funkce
- 💾 **Paměť**: závisí na velikosti dat
- 🐌 **Výkon**: s rostoucím počtem řádků roste doba výpočtu

**Doporučení pro velké datasety:**

| Počet řádků | Typ dat | Doba výpočtu | Doporučení |
|-------------|---------|--------------|------------|
| 1-100 | company | ~5-10s | ✅ OK |
| 100-500 | company | ~30-60s | ✅ OK |
| 500-1000 | company | ~2-3min | ⚠️ Rozdělte na části |
| 1000+ | company | ~5min+ | 🔴 Použijte Apps Script |
| 1-1000 | ico/url/phone | ~1-5s | ✅ Velmi rychlé |

**Řešení pro velké datasety (1000+ řádků):**

#### Metoda 1: Rozdělení na části
```
// Místo:
=duplexity(A2:A5000; CRM!A2:A10000; "company"; 5)

// Použijte:
=duplexity(A2:A500; CRM!A2:A10000; "company"; 5)    // v B2
=duplexity(A501:A1000; CRM!A2:A10000; "company"; 5) // v B501
=duplexity(A1001:A1500; CRM!A2:A10000; "company"; 5) // v B1001
```

#### Metoda 2: Apps Script funkce (pro 10000+ řádků)
```javascript
function batchDuplexity() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sourceSheet = ss.getSheetByName("Akvizice");
  var crmSheet = ss.getSheetByName("CRM");
  
  var sourceData = sourceSheet.getRange("A2:A10000").getValues();
  var crmData = crmSheet.getRange("A2:A5000").getValues();
  
  var results = [];
  var batchSize = 100; // Zpracovat po 100 řádcích
  
  for (var i = 0; i < sourceData.length; i += batchSize) {
    var batch = sourceData.slice(i, i + batchSize);
    var batchResults = duplexity(batch, crmData, "company", 5);
    results = results.concat(batchResults);
    
    // Uložit průběžné výsledky
    sourceSheet.getRange(i + 2, 2, batchResults.length, 2).setValues(batchResults);
    SpreadsheetApp.flush(); // Uložit změny
  }
  
  Logger.log("Hotovo! Zpracováno " + sourceData.length + " řádků");
}
```

**Optimalizace výkonu:**
1. 🎯 Použijte konkrétní rozsahy (ne A:A)
2. 🔢 Pro IČO/URL/telefony je výpočet 10-100× rychlejší
3. 📊 Filtrujte prázdné řádky před voláním
4. 💾 Zkopírujte výsledky jako hodnoty po dokončení

### ❓ Proč nenachází očividnou shodu?

1. 🎚️ Zkuste snížit citlivost (např. z 8 na 5)
2. 🔍 Zkontrolujte, zda databáze obsahuje hledanou hodnotu
3. 📝 Ověřte, že typ dat je správný

---

## 🧪 Testování

### Spuštění testů

1. Otevřete **Apps Script editor**
2. Vyberte funkci `runAllTests`
3. Klikněte na **Spustit** (▶️)
4. Zkontrolujte výsledky v **Logu** (Ctrl+Enter)

**Očekávaný výstup:**
```
🚀 SPUŠTĚNÍ TESTŮ DUPLEXITY
========================================
✅ ÚSPĚŠNÉ: 25
❌ NEÚSPĚŠNÉ: 0
```

---

## 📚 Příklady algoritmů

### 🔍 Co funkce rozpozná?

| Původní | Varianta | Shoda? |
|---------|----------|--------|
| Shoptet | Shoptet s.r.o. | ✅ Ano |
| Shoptet | Shopptet | ✅ Ano (překlep) |
| Škoda Auto | Skoda Auto | ✅ Ano (diakritika) |
| TaylorWessing | Taylor Wessing | ✅ Ano (CamelCase) |
| Firma CZ | Firma | ✅ Ano (suffix) |
| Microsoft | Google | ❌ Ne |

---

## 🎓 Tipy a triky

### ✅ Doporučené postupy

1. 🎯 **Začněte s malým vzorkem** - otestujte na 10 řádcích
2. 🎚️ **Nastavte správnou citlivost** - začněte s 5
3. 📊 **Použijte podmíněné formátování** - pro lepší přehled
4. 💾 **Zkopírujte výsledky jako hodnoty** - pro rychlejší práci

### ⚠️ Čemu se vyhnout

1. ❌ Nepoužívejte celé sloupce (A:A) - je to pomalé
2. ❌ Nenastavujte citlivost na 1 - příliš mnoho falešných shod
3. ❌ Nezapomeňte na uvozovky u typu dat

---

## 📞 Podpora

Pokud máte problémy nebo otázky:
1. 📖 Přečtěte si tento manuál
2. 🧪 Spusťte testy (`runAllTests`)
3. 📝 Zkontrolujte dokumentaci v kódu

---

## 📄 Licence a autor

**DUPLEXITY** - Fuzzy Matching Engine for Google Sheets
- 📅 Verze: 1.1
- 🔧 Soubor: [`Duplexity_GAS_AIO_V1.1.gs`](Duplexity_GAS_AIO_V1.1.gs)

---

## 🎉 Závěr

DUPLEXITY vám ušetří hodiny manuální práce při porovnávání dat. Díky pokročilým algoritmům najde shody i tam, kde by klasický VLOOKUP selhal.

**Hodně štěstí s deduplikací! 🚀**
