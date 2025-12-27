/**
 * ================================================================================
 * DUPLEXITY - Fuzzy Matching Engine for Google Sheets
 * Main entry point and configuration
 * ================================================================================
 */

/**
 * Porovná dva rozsahy hodnot pomocí fuzzy matching
 * 
 * @param {Range} rangeA Zdrojový rozsah (např. A1:A100)
 * @param {Range} rangeB Cílový rozsah (např. B1:B200)
 * @param {string} typeData Typ dat: "company" | "ico" | "url" | "phone"
 * @param {number} sensitive Citlivost 1-10 (1=volná, 10=přísná)
 * @return {Array} 2D pole [nejlepší shoda, typ shody]
 * @customfunction
 */
function duplexity(rangeA, rangeB, typeData, sensitive) {
  // 1. Validace vstupů
  if (!rangeA || !rangeB) {
    throw new Error('Zadejte oba rozsahy (rangeA a rangeB)');
  }
  
  const validTypes = ['company', 'ico', 'url', 'phone'];
  // Ošetření vstupu - přidán trim() pro odstranění mezer
  const typeInput = (typeData || 'company').toString();
  const type = typeInput.trim().toLowerCase();
  
  if (typeInput === '#NAME?') {
    throw new Error('Chyba vzorce: Parametr typu dat (např. "company") musí být v uvozovkách.');
  }
  
  if (!validTypes.includes(type)) {
    throw new Error('Neplatný typ dat: "' + typeInput + '". Použijte: "company", "ico", "url", "phone"');
  }
  
  // 2. Převod ranges na pole hodnot
  const sourceValues = Array.isArray(rangeA) ? rangeA.flat() : [rangeA];
  const targetValues = Array.isArray(rangeB) ? rangeB.flat() : [rangeB];
  
  // Filtrovat prázdné hodnoty z cílového pole
  const filteredTargets = targetValues.filter(function(val) {
    return val && val.toString().trim() !== '';
  });
  
  // 3. Získání thresholdu
  const threshold = getThreshold(sensitive);
  
  // 4. Pro binární typy vytvořit index pro rychlejší vyhledávání
  var targetIndex = null;
  if (type === 'ico' || type === 'url' || type === 'phone') {
    targetIndex = buildTargetIndex(filteredTargets, type);
  }
  
  // 5. Výsledky
  var results = [];
  
  // 6. Pro každou hodnotu ze zdroje najít nejlepší shodu
  for (var i = 0; i < sourceValues.length; i++) {
    var sourceVal = sourceValues[i];
    
    // Prázdné hodnoty
    if (!sourceVal || sourceVal.toString().trim() === '') {
      results.push(['', '']);
      continue;
    }
    
    var sourceStr = sourceVal.toString();
    var bestMatch = null;
    var bestScore = 0;
    var bestText = '';
    
    // Pro binární typy použít index
    if (targetIndex !== null) {
      var indexResult = lookupInIndex(sourceStr, targetIndex, type);
      if (indexResult.match) {
        results.push([indexResult.original, indexResult.text]);
        continue;
      }
      // Binární typy nemají fuzzy fallback
      results.push(['(nenalezeno)', '-']);
      continue;
    }
    
    // Pro company typ - fuzzy porovnání
    for (var j = 0; j < filteredTargets.length; j++) {
      var targetVal = filteredTargets[j];
      var targetStr = targetVal.toString();
      
      var comparison = compareValues(sourceStr, targetStr, type, threshold);
      
      if (comparison.match && comparison.score > bestScore) {
        bestScore = comparison.score;
        bestMatch = targetVal;
        bestText = comparison.text;
      }
    }
    
    if (bestMatch !== null) {
      results.push([bestMatch, bestText]);
    } else {
      results.push(['(nenalezeno)', '-']);
    }
  }
  
  return results;
}

/**
 * Převede parametr citlivosti (1-10) na threshold hodnotu
 * 
 * @param {number} sensitive Citlivost 1-10
 * @return {number} Threshold hodnota 0.55-0.98
 */
function getThreshold(sensitive) {
  var thresholds = {
    10: 0.98,
    9: 0.95,
    8: 0.90,
    7: 0.85,
    6: 0.80,
    5: 0.75,
    4: 0.70,
    3: 0.65,
    2: 0.60,
    1: 0.55
  };
  
  // Validace a default
  var level = Math.max(1, Math.min(10, Math.round(sensitive || 5)));
  return thresholds[level];
}

/**
 * Vytvoří index cílových hodnot pro rychlé vyhledávání (binární typy)
 * 
 * @param {Array} targetValues Pole cílových hodnot
 * @param {string} type Typ dat
 * @return {Object} Index normalizovaných hodnot
 */
function buildTargetIndex(targetValues, type) {
  var index = {};
  
  for (var i = 0; i < targetValues.length; i++) {
    var val = targetValues[i];
    if (!val) continue;
    
    var normalized = normalizeByType(val.toString(), type);
    if (!normalized) continue;
    
    if (!index[normalized]) {
      index[normalized] = [];
    }
    index[normalized].push({
      original: val,
      index: i
    });
  }
  
  return index;
}

/**
 * Normalizuje hodnotu podle typu
 * 
 * @param {string} value Hodnota k normalizaci
 * @param {string} type Typ dat
 * @return {string} Normalizovaná hodnota
 */
function normalizeByType(value, type) {
  switch (type) {
    case 'ico':
      return normalizeIco(value);
    case 'url':
      return normalizeUrl(value);
    case 'phone':
      return normalizePhone(value);
    default:
      return value;
  }
}

/**
 * Vyhledá hodnotu v indexu
 * 
 * @param {string} sourceValue Zdrojová hodnota
 * @param {Object} index Index cílových hodnot
 * @param {string} type Typ dat
 * @return {Object} Výsledek vyhledávání
 */
function lookupInIndex(sourceValue, index, type) {
  var normalized = normalizeByType(sourceValue, type);
  
  // Speciální validace pro IČO
  if (type === 'ico') {
    if (normalized.length !== 8 || normalized === '00000000') {
      return { match: false };
    }
  }
  
  // Speciální validace pro telefon
  if (type === 'phone') {
    if (normalized.length < 6) {
      return { match: false };
    }
    
    // Přímá shoda
    if (index[normalized]) {
      return {
        match: true,
        original: index[normalized][0].original,
        text: 'Přesná shoda'
      };
    }
    
    // Částečná shoda - jedno číslo obsahuje druhé
    for (var key in index) {
      if (index.hasOwnProperty(key)) {
        if (normalized.indexOf(key) !== -1 || key.indexOf(normalized) !== -1) {
          return {
            match: true,
            original: index[key][0].original,
            text: 'Přesná shoda'
          };
        }
      }
    }
    
    return { match: false };
  }
  
  // Standardní vyhledávání pro ico a url
  if (index[normalized]) {
    return {
      match: true,
      original: index[normalized][0].original,
      text: 'Přesná shoda'
    };
  }
  
  return { match: false };
}
