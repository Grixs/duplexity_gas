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
