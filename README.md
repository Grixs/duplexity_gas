# Duplexity - Fuzzy Matching Engine for Google Sheets

Pokročilá funkce pro fuzzy matching v Google Tabulkách. Porovnává dva sloupce dat a hledá nejlepší shody s podporou různých typů dat.

## 📦 Instalace

1. Otevřete Google Tabulku
2. Přejděte na **Rozšíření** → **Apps Script**
3. Vytvořte 4 soubory a zkopírujte do nich obsah:
   - `Code.gs` - Hlavní funkce
   - `Normalize.gs` - Normalizační funkce
   - `Algorithms.gs` - Fuzzy algoritmy
   - `Compare.gs` - Porovnávací funkce
4. Uložte projekt (**Ctrl+S**)
5. Funkce `=duplexity()` je nyní dostupná v tabulce

## 🚀 Použití

```
=duplexity(rangeA, rangeB, type_data, sensitive)
```

### Parametry

| Parametr | Typ | Popis |
|----------|-----|-------|
| `rangeA` | Range | Zdrojový rozsah dat (např. A1:A100) |
| `rangeB` | Range | Cílový rozsah pro porovnání (např. B1:B200) |
| `type_data` | String | Typ dat: `"company"`, `"ico"`, `"url"`, `"phone"` |
| `sensitive` | Number | Citlivost 1-10 (1=volná, 10=přísná) |

### Příklady

```
=duplexity(A1:A100, B1:B200, "company", 5)
=duplexity(A:A, C:C, "ico", 10)
=duplexity(Sheet2!A1:A50, Sheet3!B1:B100, "url", 1)
=duplexity(A2:A10, B2:B20, "phone", 5)
```

## 📊 Typy dat

### 🏢 Company (Firma)
- **Typ:** Fuzzy matching (0-100%)
- **Citlivost:** Použita pro threshold
- **Normalizace:** Odstranění diakritiky, právních forem, regionálních suffixů
- **Algoritmy:** Levenshtein, Jaro-Winkler, Token Set, Partial Ratio, N-gramy

### 🔢 IČO
- **Typ:** Binární (100% nebo nic)
- **Citlivost:** Ignorována
- **Normalizace:** Pouze číslice, doplnění na 8 číslic

### 🌐 URL
- **Typ:** Binární (100% nebo nic)
- **Citlivost:** Ignorována
- **Normalizace:** Extrakce domény bez protokolu a www

### 📞 Phone (Telefon)
- **Typ:** Binární + containment
- **Citlivost:** Ignorována
- **Normalizace:** Pouze číslice, odstranění CZ/SK prefixu

## 📈 Citlivost → Threshold

| Citlivost | Threshold | Popis |
|-----------|-----------|-------|
| 10 | 0.98 | Téměř identické |
| 9 | 0.95 | Velmi přísné |
| 8 | 0.90 | Přísné |
| 7 | 0.85 | Vysoká podobnost |
| 6 | 0.80 | Dobrá podobnost |
| **5** | **0.75** | **⭐ Doporučeno** |
| 4 | 0.70 | Nižší podobnost |
| 3 | 0.65 | Volná podobnost |
| 2 | 0.60 | Velmi volná |
| 1 | 0.55 | Minimální práh |

## 📋 Výstup

Funkce vrací **2 sloupce**:
1. **Nejlepší shoda** z rangeB nebo `(nenalezeno)`
2. **Typ shody**: `Přesná shoda` / `Podobnost XX%` / `-`

## ⚠️ Omezení

- **Časový limit:** 6 minut (Google Apps Script limit)
- **Doporučeno:** Max ~10 000 porovnání v jednom volání
- Pro velké datasety rozdělte zpracování do menších částí

## 🛠️ Struktura projektu

```
Duplexity_GAS/
├── Code.gs        # Hlavní funkce =duplexity()
├── Normalize.gs   # Normalizační funkce
├── Algorithms.gs  # Fuzzy algoritmy
├── Compare.gs     # Porovnávací funkce
└── README.md      # Tato dokumentace
```

## 📝 Licence

MIT License

---

**Verze:** 1.0  
**Datum:** Prosinec 2024
