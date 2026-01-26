/**
 * ================================================================================
 * DUPLEXITY - Fuzzy Matching Algorithms
 * Implementation of similarity algorithms for company name matching
 * ================================================================================
 */

/**
 * Vypočítá Levenshteinovu vzdálenost mezi dvěma řetězci
 * (počet operací insert, delete, replace pro transformaci)
 * 
 * @param {string} a První řetězec
 * @param {string} b Druhý řetězec
 * @return {number} Vzdálenost (počet operací)
 */
function levenshteinDistance(a, b) {
  if (!a || a.length === 0) return b ? b.length : 0;
  if (!b || b.length === 0) return a.length;
  
  var matrix = [];
  
  // Inicializace matice
  for (var i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (var j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  
  // Vyplnění matice
  for (var i = 1; i <= b.length; i++) {
    for (var j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,  // replace
          matrix[i][j - 1] + 1,      // insert
          matrix[i - 1][j] + 1       // delete
        );
      }
    }
  }
  
  return matrix[b.length][a.length];
}

/**
 * Vypočítá Levenshteinovu podobnost (0-1)
 * 
 * @param {string} a První řetězec
 * @param {string} b Druhý řetězec
 * @return {number} Podobnost 0-1
 */
function levenshteinSimilarity(a, b) {
  if ((!a || a.length === 0) && (!b || b.length === 0)) return 1;
  if (!a || a.length === 0 || !b || b.length === 0) return 0;
  
  var distance = levenshteinDistance(a.toLowerCase(), b.toLowerCase());
  var maxLength = Math.max(a.length, b.length);
  
  return 1 - distance / maxLength;
}

/**
 * Vypočítá Jaro-Winkler podobnost
 * Optimalizováno pro krátké řetězce (jména) s bonusem za společný prefix
 * 
 * @param {string} a První řetězec
 * @param {string} b Druhý řetězec
 * @return {number} Podobnost 0-1
 */
function jaroWinklerSimilarity(a, b) {
  var s1 = (a || '').toLowerCase();
  var s2 = (b || '').toLowerCase();
  
  if (s1 === s2) return 1;
  if (s1.length === 0 || s2.length === 0) return 0;
  
  var matchWindow = Math.floor(Math.max(s1.length, s2.length) / 2) - 1;
  if (matchWindow < 0) matchWindow = 0;
  
  var s1Matches = new Array(s1.length).fill(false);
  var s2Matches = new Array(s2.length).fill(false);
  
  var matches = 0;
  var transpositions = 0;
  
  // Najít shody
  for (var i = 0; i < s1.length; i++) {
    var start = Math.max(0, i - matchWindow);
    var end = Math.min(i + matchWindow + 1, s2.length);
    
    for (var j = start; j < end; j++) {
      if (s2Matches[j] || s1[i] !== s2[j]) continue;
      s1Matches[i] = true;
      s2Matches[j] = true;
      matches++;
      break;
    }
  }
  
  if (matches === 0) return 0;
  
  // Počet transpozic
  var k = 0;
  for (var i = 0; i < s1.length; i++) {
    if (!s1Matches[i]) continue;
    while (!s2Matches[k]) k++;
    if (s1[i] !== s2[k]) transpositions++;
    k++;
  }
  
  var jaro = (matches / s1.length + matches / s2.length + 
              (matches - transpositions / 2) / matches) / 3;
  
  // Winkler bonus za prefix (prvních 4 znaků)
  var prefix = 0;
  for (var i = 0; i < Math.min(4, s1.length, s2.length); i++) {
    if (s1[i] === s2[i]) {
      prefix++;
    } else {
      break;
    }
  }
  
  return jaro + prefix * 0.1 * (1 - jaro);
}

/**
 * Porovnává množiny slov (nezáleží na pořadí)
 * Jaccard index + bonus za podobné tokeny
 * 
 * @param {string} a První řetězec
 * @param {string} b Druhý řetězec
 * @return {number} Podobnost 0-1
 */
function tokenSetRatio(a, b) {
  var tokens1 = (a || '').toLowerCase().split(/\s+/).filter(function(t) { 
    return t.length > 1; 
  });
  var tokens2 = (b || '').toLowerCase().split(/\s+/).filter(function(t) { 
    return t.length > 1; 
  });
  
  if (tokens1.length === 0 && tokens2.length === 0) return 1;
  if (tokens1.length === 0 || tokens2.length === 0) return 0;
  
  // Vytvoření množin
  var set1 = {};
  var set2 = {};
  
  for (var i = 0; i < tokens1.length; i++) {
    set1[tokens1[i]] = true;
  }
  for (var i = 0; i < tokens2.length; i++) {
    set2[tokens2[i]] = true;
  }
  
  // Průnik
  var intersectionCount = 0;
  for (var key in set1) {
    if (set1.hasOwnProperty(key) && set2.hasOwnProperty(key)) {
      intersectionCount++;
    }
  }
  
  // Sjednocení
  var union = {};
  for (var key in set1) {
    if (set1.hasOwnProperty(key)) union[key] = true;
  }
  for (var key in set2) {
    if (set2.hasOwnProperty(key)) union[key] = true;
  }
  var unionCount = Object.keys(union).length;
  
  var jaccard = intersectionCount / unionCount;
  
  // Bonus za podobné tokeny (Levenshtein ≤ 2)
  var bonus = 0;
  for (var i = 0; i < tokens1.length; i++) {
    for (var j = 0; j < tokens2.length; j++) {
      var t1 = tokens1[i];
      var t2 = tokens2[j];
      if (t1 !== t2) {
        var dist = levenshteinDistance(t1, t2);
        if (dist <= 2 && dist > 0) {
          bonus += 0.25;
        } else if (t1.indexOf(t2) !== -1 || t2.indexOf(t1) !== -1) {
          bonus += 0.15;
        }
      }
    }
  }
  
  var maxBonus = Math.min(tokens1.length, tokens2.length);
  if (maxBonus > 0) {
    bonus = Math.min(0.4, bonus / maxBonus);
  }
  
  return Math.min(1.0, jaccard + bonus);
}

/**
 * Hledá nejlepší shodu kratšího řetězce v delším
 * 
 * @param {string} a První řetězec
 * @param {string} b Druhý řetězec
 * @return {number} Podobnost 0-1
 */
function partialRatio(a, b) {
  var strA = (a || '').toLowerCase();
  var strB = (b || '').toLowerCase();
  
  var shorter = strA.length <= strB.length ? strA : strB;
  var longer = strA.length > strB.length ? strA : strB;
  
  if (shorter.length === 0) return 0;
  
  // Containment check
  if (longer.indexOf(shorter) !== -1) {
    return Math.min(1.0, shorter.length / longer.length + 0.3);
  }
  
  // Sliding window
  var bestScore = 0;
  for (var i = 0; i <= longer.length - shorter.length; i++) {
    var window = longer.substring(i, i + shorter.length);
    var score = 1 - (levenshteinDistance(shorter, window) / shorter.length);
    bestScore = Math.max(bestScore, score);
  }
  
  return Math.min(1.0, bestScore);
}

/**
 * Porovnává překrývající se n-znakové podřetězce (trigramy)
 * 
 * @param {string} a První řetězec
 * @param {string} b Druhý řetězec
 * @param {number} n Velikost n-gramu (default 3)
 * @return {number} Podobnost 0-1
 */
function ngramSimilarity(a, b, n) {
  n = n || 3;
  
  var strA = (a || '').toLowerCase();
  var strB = (b || '').toLowerCase();
  
  if (strA.length < n || strB.length < n) {
    // Fallback pro krátké řetězce
    return jaroWinklerSimilarity(strA, strB);
  }
  
  function getNgrams(text) {
    var ngrams = {};
    for (var i = 0; i <= text.length - n; i++) {
      var gram = text.substring(i, i + n);
      ngrams[gram] = true;
    }
    return ngrams;
  }
  
  var ngrams1 = getNgrams(strA);
  var ngrams2 = getNgrams(strB);
  
  // Průnik
  var intersectionCount = 0;
  for (var gram in ngrams1) {
    if (ngrams1.hasOwnProperty(gram) && ngrams2.hasOwnProperty(gram)) {
      intersectionCount++;
    }
  }
  
  // Sjednocení
  var union = {};
  for (var gram in ngrams1) {
    if (ngrams1.hasOwnProperty(gram)) union[gram] = true;
  }
  for (var gram in ngrams2) {
    if (ngrams2.hasOwnProperty(gram)) union[gram] = true;
  }
  var unionCount = Object.keys(union).length;
  
  if (unionCount === 0) return 0;
  
  return intersectionCount / unionCount;
}

/**
 * ================================================================================
 * DUPLEXITY - Normalization Functions
 * Data normalization for different data types
 * ================================================================================
 */

/**
 * Odstraní diakritiku z textu pomocí Unicode NFD normalizace
 * 
 * @param {string} str Vstupní řetězec
 * @return {string} Řetězec bez diakritiky
 */
function removeDiacritics(str) {
  if (!str) return '';
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Normalizuje IČO na 8 číslic s vedoucími nulami
 * 
 * @param {string|number} ico Vstupní IČO
 * @return {string} Normalizované IČO (8 číslic)
 */
function normalizeIco(ico) {
  if (!ico) return '';
  
  // Odstranit všechny nečíselné znaky
  var digits = ico.toString().replace(/\D/g, '');
  
  // Doplnit nulami zleva na 8 číslic
  return digits.padStart(8, '0');
}

/**
 * Normalizuje URL na základní doménu
 * 
 * @param {string} url Vstupní URL
 * @return {string} Normalizovaná doména
 */
function normalizeUrl(url) {
  if (!url) return '';
  
  var normalized = url.toString().trim().toLowerCase();
  
  // Odstranit protokol (http://, https://, ftp://, atd.)
  normalized = normalized.replace(/^[a-z]+:\/\//, '');
  
  // Odstranit www.
  normalized = normalized.replace(/^www\./, '');
  
  // Získat pouze doménu (před prvním /)
  normalized = normalized.split('/')[0];
  
  // Odstranit port
  normalized = normalized.replace(/:\d+$/, '');
  
  // Odstranit query string a hash
  normalized = normalized.replace(/[?#].*$/, '');
  
  return normalized;
}

/**
 * Normalizuje telefonní číslo - odstraní formátování a mezinárodní prefix
 * 
 * @param {string|number} phone Vstupní telefonní číslo
 * @return {string} Normalizované telefonní číslo
 */
function normalizePhone(phone) {
  if (!phone) return '';
  
  // Odstranit všechny nečíselné znaky
  var normalized = phone.toString().replace(/\D/g, '');
  
  // Odstranit CZ prefix
  if (normalized.indexOf('00420') === 0) {
    normalized = normalized.slice(5);
  } else if (normalized.indexOf('420') === 0) {
    normalized = normalized.slice(3);
  }
  // Odstranit SK prefix
  else if (normalized.indexOf('00421') === 0) {
    normalized = normalized.slice(5);
  } else if (normalized.indexOf('421') === 0) {
    normalized = normalized.slice(3);
  }
  
  return normalized;
}

/**
 * Normalizuje název firmy pro fuzzy porovnání
 * Provádí 8 kroků normalizace
 * 
 * @param {string} name Název firmy
 * @return {string} Normalizovaný název
 */
function normalizeCompanyName(name) {
  if (!name || !name.toString().trim()) return '';
  
  var normalized = name.toString().trim();
  
  // Krok 1: CamelCase split
  // Vložit mezeru před velká písmena po malých: "TaylorWessing" → "Taylor Wessing"
  normalized = normalized.replace(/([a-z])([A-Z])/g, '$1 $2');
  // Vložit mezeru mezi písmena a čísla: "ABC123" → "ABC 123"
  normalized = normalized.replace(/([a-zA-Z])(\d)/g, '$1 $2');
  normalized = normalized.replace(/(\d)([a-zA-Z])/g, '$1 $2');
  
  // Krok 2: Lowercase
  normalized = normalized.toLowerCase();
  
  // Krok 3: Odstranění diakritiky
  normalized = removeDiacritics(normalized);
  
  // Krok 4: Nahrazení separátorů mezerou
  normalized = normalized.replace(/[_\-.,;:|/\\]+/g, ' ');
  
  // Krok 5: Odstranění speciálních znaků (ponechat písmena, čísla, mezery)
  normalized = normalized.replace(/[^\w\s]/g, ' ');
  
  // Krok 6: Sjednocení mezer
  normalized = normalized.replace(/\s+/g, ' ').trim();
  
  // Krok 7: Odstranění právních forem
  // Poznámka: Tečky byly v kroku 4 nahrazeny mezerami, takže 's.r.o.' je nyní 's r o'
  // Proto v regexu používáme \s* místo \.? pro volitelné mezery
  var legalForms = /\b(s\s*r\s*o|sro|spol\s*s\s*r\s*o|a\s*s|as|v\s*o\s*s|vos|k\s*s|ks|o\s*p\s*s|ops|z\s*s|zs|s\s*p|sp|spol|spolecnost|gmbh|ag|kg|ohg|gbr|ug|e\s*v|ev|ltd|limited|llc|llp|inc|incorporated|corp|corporation|plc|sp\s*z\s*o\s*o|spzoo|s\s*a|sa|se|nv|bv|aps|ab|oy|oyj)\b/gi;
  normalized = normalized.replace(legalForms, ' ').replace(/\s+/g, ' ').trim();
  
  // Krok 8: Odstranění regionálních suffixů
  var regional = /\b(cee|cz|sk|eu|de|at|pl|hu|ro|bg|czech|czechia|slovakia|europe|european|central europe|eastern europe|east|west|north|south)\b/gi;
  normalized = normalized.replace(regional, ' ').replace(/\s+/g, ' ').trim();
  
  return normalized;
}

/**
 * ================================================================================
 * DUPLEXITY - Comparison Functions
 * Type-specific comparison logic
 * ================================================================================
 */

/**
 * Dispatcher funkce - vybere správnou porovnávací funkci podle typu dat
 * 
 * @param {string} source Zdrojová hodnota
 * @param {string} target Cílová hodnota
 * @param {string} type Typ dat
 * @param {number} threshold Práh podobnosti
 * @return {Object} Výsledek porovnání {match, score, text}
 */
function compareValues(source, target, type, threshold) {
  switch (type) {
    case 'ico':
      return compareIco(source, target);
    case 'url':
      return compareUrl(source, target);
    case 'phone':
      return comparePhone(source, target);
    case 'company':
    default:
      return compareCompanyNames(source, target, threshold);
  }
}

/**
 * Porovná dvě IČO
 * Binární porovnání - buď 100% nebo 0%
 * 
 * @param {string} ico1 První IČO
 * @param {string} ico2 Druhé IČO
 * @return {Object} Výsledek {match, score, text}
 */
function compareIco(ico1, ico2) {
  var norm1 = normalizeIco(ico1);
  var norm2 = normalizeIco(ico2);
  
  // Validace délky
  if (norm1.length !== 8 || norm2.length !== 8) {
    return { match: false, score: 0, text: '' };
  }
  
  // Validace neplatného IČO
  if (norm1 === '00000000' || norm2 === '00000000') {
    return { match: false, score: 0, text: '' };
  }
  
  // Porovnání
  if (norm1 === norm2) {
    return { match: true, score: 1.0, text: 'Přesná shoda' };
  }
  
  return { match: false, score: 0, text: '' };
}

/**
 * Porovná dvě URL (domény)
 * Binární porovnání - buď 100% nebo 0%
 * 
 * @param {string} url1 První URL
 * @param {string} url2 Druhá URL
 * @return {Object} Výsledek {match, score, text}
 */
function compareUrl(url1, url2) {
  var domain1 = normalizeUrl(url1);
  var domain2 = normalizeUrl(url2);
  
  if (!domain1 || !domain2) {
    return { match: false, score: 0, text: '' };
  }
  
  if (domain1 === domain2) {
    return { match: true, score: 1.0, text: 'Přesná shoda' };
  }
  
  return { match: false, score: 0, text: '' };
}

/**
 * Porovná dvě telefonní čísla
 * Binární porovnání včetně částečné shody (containment)
 * 
 * @param {string} phone1 První telefon
 * @param {string} phone2 Druhý telefon
 * @return {Object} Výsledek {match, score, text}
 */
function comparePhone(phone1, phone2) {
  var norm1 = normalizePhone(phone1);
  var norm2 = normalizePhone(phone2);
  
  // Validace minimální délky
  if (norm1.length < 6 || norm2.length < 6) {
    return { match: false, score: 0, text: '' };
  }
  
  // Přesná shoda
  if (norm1 === norm2) {
    return { match: true, score: 1.0, text: 'Přesná shoda' };
  }
  
  // Částečná shoda - jedno číslo obsahuje druhé
  if (norm1.indexOf(norm2) !== -1 || norm2.indexOf(norm1) !== -1) {
    return { match: true, score: 1.0, text: 'Přesná shoda' };
  }
  
  return { match: false, score: 0, text: '' };
}

/**
 * Porovná dva názvy firem pomocí kombinace fuzzy algoritmů
 * 
 * @param {string} name1 První název
 * @param {string} name2 Druhý název
 * @param {number} threshold Práh podobnosti
 * @return {Object} Výsledek {match, score, text}
 */
function compareCompanyNames(name1, name2, threshold) {
  var norm1 = normalizeCompanyName(name1);
  var norm2 = normalizeCompanyName(name2);
  
  if (!norm1 || !norm2) {
    return { match: false, score: 0, text: '' };
  }
  
  // Exact match po normalizaci
  if (norm1 === norm2) {
    return { match: true, score: 1.0, text: 'Přesná shoda' };
  }
  
  // Výpočet všech skóre
  var scores = {
    tokenSet: tokenSetRatio(norm1, norm2),
    partial: partialRatio(norm1, norm2),
    levenshtein: levenshteinSimilarity(norm1, norm2),
    jaroWinkler: jaroWinklerSimilarity(norm1, norm2),
    ngram: ngramSimilarity(norm1, norm2, 3)
  };
  
  // Váhy algoritmů
  var weights = {
    tokenSet: 0.30,
    partial: 0.25,
    levenshtein: 0.20,
    jaroWinkler: 0.15,
    ngram: 0.10
  };
  
  // Vážený průměr
  var weightedScore = 0;
  for (var method in weights) {
    if (weights.hasOwnProperty(method)) {
      weightedScore += scores[method] * weights[method];
    }
  }
  
  // Maximum ze všech
  var maxScore = Math.max(
    scores.tokenSet,
    scores.partial,
    scores.levenshtein,
    scores.jaroWinkler,
    scores.ngram
  );
  
  // Finální skóre: 40% vážený + 60% max
  var finalScore = (weightedScore * 0.4) + (maxScore * 0.6);
  
  // Speciální boost pravidla
  finalScore = applySpecialBoosts(name1, name2, finalScore);
  
  // Rozhodnutí
  if (finalScore >= threshold) {
    var percent = Math.round(finalScore * 100);
    var text = percent >= 98 ? 'Přesná shoda' : 'Podobnost ' + percent + '%';
    return { match: true, score: finalScore, text: text };
  }
  
  return { match: false, score: finalScore, text: '' };
}

/**
 * Aplikuje speciální boost pravidla pro zvýšení skóre
 * 
 * @param {string} original1 Původní název 1
 * @param {string} original2 Původní název 2
 * @param {number} baseScore Základní skóre
 * @return {number} Upravené skóre
 */
function applySpecialBoosts(original1, original2, baseScore) {
  var boosted = baseScore;
  
  // 1. Pouze rozdíl v mezerách/separátorech
  var noSpace1 = (original1 || '').replace(/[\s_\-.]+/g, '').toLowerCase();
  var noSpace2 = (original2 || '').replace(/[\s_\-.]+/g, '').toLowerCase();
  if (noSpace1 === noSpace2) {
    boosted = Math.max(boosted, 0.92);
  }
  
  // 2. Pouze rozdíl v diakritice
  var noDia1 = removeDiacritics((original1 || '').toLowerCase());
  var noDia2 = removeDiacritics((original2 || '').toLowerCase());
  if (noDia1 === noDia2) {
    boosted = Math.max(boosted, 0.95);
  }
  
  // 3. Pouze rozdíl v country suffixu
  var countryPattern = /\b(cz|sk|czech|slovak|cesk[aáý]|slovensk[aáý]|pl|de|eu)\b/gi;
  var noCountry1 = (original1 || '').toLowerCase().replace(countryPattern, '').replace(/\s+/g, ' ').trim();
  var noCountry2 = (original2 || '').toLowerCase().replace(countryPattern, '').replace(/\s+/g, ' ').trim();
  if (noCountry1 && noCountry2 && noCountry1 === noCountry2) {
    boosted = Math.max(boosted, 0.88);
  }
  
  // 4. CamelCase vs mezery
  var camel1 = (original1 || '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().trim();
  var camel2 = (original2 || '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().trim();
  if (removeDiacritics(camel1) === removeDiacritics(camel2)) {
    boosted = Math.max(boosted, 0.90);
  }
  
  // 5. 1-2 překlepy (Levenshtein ≤ 2)
  var quick1 = removeDiacritics((original1 || '').toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim());
  var quick2 = removeDiacritics((original2 || '').toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim());
  if (quick1.length > 3 && quick2.length > 3) {
    var levDist = levenshteinDistance(quick1, quick2);
    if (levDist <= 2) {
      var ratio = Math.min(quick1.length, quick2.length) / Math.max(quick1.length, quick2.length);
      boosted = Math.max(boosted, Math.max(0.82, 0.92 * ratio));
    }
  }
  
  // 6. Pouze rozdíl v právní formě
  var legalPattern = /\b(s\.?r\.?o\.?|sro|a\.?s\.?|as|gmbh|ltd\.?|llc|inc\.?)\b/gi;
  var noLegal1 = removeDiacritics((original1 || '').toLowerCase().replace(legalPattern, '').replace(/\s+/g, ' ').trim());
  var noLegal2 = removeDiacritics((original2 || '').toLowerCase().replace(legalPattern, '').replace(/\s+/g, ' ').trim());
  if (noLegal1 && noLegal2 && noLegal1 === noLegal2) {
    boosted = Math.max(boosted, 0.92);
  }
  
  return Math.min(1.0, boosted);
}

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

/**
 * ================================================================================
 * DUPLEXITY - TEST SUITE
 * 
 * Tento soubor obsahuje testovací funkce pro ověření správnosti implementace.
 * Spusťte funkci 'runAllTests()' v editoru skriptů.
 * ================================================================================
 */

function runAllTests() {
  Logger.log('🚀 SPUŠTĚNÍ TESTŮ DUPLEXITY');
  Logger.log('========================================');
  
  var results = {
    passed: 0,
    failed: 0,
    errors: []
  };
  
  try {
    testNormalization(results);
    testAlgorithms(results);
    testComparisons(results);
    testMainFunction(results);
  } catch (e) {
    Logger.log('⛔ KRITICKÁ CHYBA PŘI TESTOVÁNÍ: ' + e.toString());
    results.errors.push('Critical: ' + e.toString());
  }
  
  Logger.log('========================================');
  Logger.log('VÝSLEDKY TESTŮ:');
  Logger.log('✅ ÚSPĚŠNÉ: ' + results.passed);
  Logger.log('❌ NEÚSPĚŠNÉ: ' + results.failed);
  
  if (results.failed > 0) {
    Logger.log('----------------------------------------');
    Logger.log('CHYBY:');
    results.errors.forEach(function(err) {
      Logger.log('• ' + err);
    });
  }
  
  return results.failed === 0;
}

function assert(condition, message, results) {
  if (condition) {
    results.passed++;
    // Logger.log('✅ ' + message);
  } else {
    results.failed++;
    results.errors.push(message);
    Logger.log('❌ FAIL: ' + message);
  }
}

function testNormalization(results) {
  Logger.log('Testování normalizace...');
  
  // IČO
  assert(normalizeIco('12345678') === '12345678', 'IČO základní', results);
  assert(normalizeIco('123') === '00000123', 'IČO doplnění nul', results);
  assert(normalizeIco('IČO: 12 34 56 78') === '12345678', 'IČO s textem a mezerami', results);
  
  // URL
  assert(normalizeUrl('https://www.example.com') === 'example.com', 'URL basic', results);
  assert(normalizeUrl('example.cz/page?q=1') === 'example.cz', 'URL path/query', results);
  
  // Phone
  assert(normalizePhone('+420 123 456 789') === '123456789', 'Phone CZ prefix', results);
  assert(normalizePhone('00421 900 111 222') === '900111222', 'Phone SK prefix', results);
  
  // Company
  assert(normalizeCompanyName('Firma s.r.o.') === 'firma', 'Company legal form', results);
  assert(normalizeCompanyName('Škoda Auto') === 'skoda auto', 'Company diacritics', results);
  assert(normalizeCompanyName('CamelCase') === 'camel case', 'Company CamelCase', results);
  assert(normalizeCompanyName('Firma-Test_1') === 'firma test 1', 'Company separators', results);
}

function testAlgorithms(results) {
  Logger.log('Testování algoritmů...');
  
  // Levenshtein
  var levScore = levenshteinSimilarity('kitten', 'sitting');
  assert(levScore > 0.5 && levScore < 1.0, 'Levenshtein kitten/sitting', results);
  assert(levenshteinSimilarity('test', 'test') === 1, 'Levenshtein exact', results);
  
  // Jaro-Winkler
  assert(jaroWinklerSimilarity('Martha', 'Marhta') > 0.9, 'JaroWinkler transposition', results);
  
  // Token Set
  assert(tokenSetRatio('A B C', 'C A B') === 1, 'TokenSet reorder', results);
}

function testComparisons(results) {
  Logger.log('Testování porovnávání...');
  
  // Company compare
  var comp1 = compareCompanyNames('Shoptet s.r.o.', 'Shoptet', 0.8);
  assert(comp1.match === true, 'Company Shoptet match', results);
  assert(comp1.score > 0.9, 'Company Shoptet score', results);
  
  var comp2 = compareCompanyNames('Microsoft', 'Google', 0.5);
  assert(comp2.match === false, 'Company mismatch', results);
  
  // ICO compare
  var ico1 = compareIco('12345678', '12345678');
  assert(ico1.match === true, 'ICO match', results);
  
  // URL compare
  var url1 = compareUrl('https://shoptet.cz', 'shoptet.cz');
  assert(url1.match === true, 'URL match', results);
}

function testMainFunction(results) {
  Logger.log('Testování hlavní funkce duplexity()...');
  
  // Mock data - simulace Range.getValues() nebo přímého vstupu
  var source = [['Shoptet s.r.o.'], ['Neznámá'], ['12345678']];
  var target = [['Shoptet'], ['Jiná firma'], ['12345678']];
  
  try {
    // 1. Test company matching
    var resCompany = duplexity(source, target, 'company', 5);
    
    assert(resCompany.length === 3, 'Duplexity output length', results);
    assert(resCompany[0][0] === 'Shoptet', 'Duplexity row 1 match', results);
    assert(resCompany[0][1] === 'Přesná shoda', 'Duplexity row 1 text', results);
    assert(resCompany[1][0] === '(nenalezeno)', 'Duplexity row 2 no match', results);
    
    // 2. Test ICO matching
    var resIco = duplexity([['12345678'], ['87654321']], target, 'ico', 10);
    assert(resIco[0][0] ? resIco[0][0].toString() === '12345678' : false, 'Duplexity ICO match', results);
    
    // 3. Test trimming space in type
    var resTrim = duplexity(['A'], ['A'], ' company ', 5);
    assert(resTrim[0][0] === 'A', 'Duplexity type trim', results);
    
    // 4. Test error handling
    try {
      duplexity(['A'], ['B'], 'invalid_type', 5);
      assert(false, 'Should throw error for invalid type', results);
    } catch(e) {
      assert(e.toString().indexOf('Neplatný typ dat') !== -1, 'Error message correct', results);
    }
    
    // 5. Test Multi-column Input (Edge case)
    // Ověříme, že funkce nespadne, když dostane více sloupců (měla by je zploštit)
    var multiColSource = [['A', 'B'], ['C', 'D']]; // 2x2
    var multiColTarget = [['A'], ['B']];
    var resMulti = duplexity(multiColSource, multiColTarget, 'company', 5);
    // flattened source = [A, B, C, D] -> 4 results
    assert(resMulti.length === 4, 'Multi-column flatten length', results);
    assert(resMulti[0][1] === 'Přesná shoda', 'Multi-column match found', results);

    // 6. Test Empty/Null Inputs
    var resEmpty = duplexity([['']], [['Target']], 'company', 5);
    assert(resEmpty[0][0] === '' && resEmpty[0][1] === '', 'Empty input handling', results);
    
    // 7. Test Special Chars
    var resSpecial = duplexity([['#NAME?']], [['Target']], 'company', 5);
    // This looks like valid input but specific string
    assert(resSpecial.length === 1, 'Special char input handled', results);

  } catch (e) {
    assert(false, 'Duplexity runtime error: ' + e.message, results);
  }
}
