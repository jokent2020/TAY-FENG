function analyzeNews(title, snippet) {
  const fullText = (title + " " + snippet).toLowerCase();
  
  // High Risk Keywords
  const highRiskWords = ['演習', '飛彈', 'ミサイル', 'missile', '制裁', '警告', '暫緩', '中斷'];
  // Low Risk/Positive Keywords
  const lowRiskWords = ['復航', '旅遊', '代表團', '會談', '開放', '重啟', '合作', '經濟'];
  
  let riskScore = 'MEDIUM';
  let sentiment = 'Neutral';
  
  const hasHighRisk = highRiskWords.some(word => fullText.includes(word));
  const hasLowRisk = lowRiskWords.some(word => fullText.includes(word));

  if (hasHighRisk) {
    riskScore = 'HIGH';
    sentiment = 'Negative';
  } else if (hasLowRisk && !hasHighRisk) {
    riskScore = 'LOW';
    sentiment = 'Positive';
  }

  // Entity Highlighting Logic (Preserving Objectiveness)
  const entities = ['北韓', '朝鮮', 'North Korea', 'North Korean', 'DPRK', '平壤', '高麗航空'];
  let highlightedExcerpt = snippet;
  let highlightedTitle = title;
  
  entities.forEach(entity => {
    // Create a regex that globally matches the entity ignoring case
    const regex = new RegExp('(' + entity + ')', 'gi');
    highlightedExcerpt = highlightedExcerpt.replace(regex, '<span class="highlight-entity">$1</span>');
    highlightedTitle = highlightedTitle.replace(regex, '<span class="highlight-entity">$1</span>');
  });

  return {
    riskScore,
    sentiment,
    highlightedExcerpt,
    highlightedTitle
  };
}

const dictionary = {
  "north korea": "朝鮮",
  "north korean": "朝鮮",
  "south korea": "韓國",
  "south korean": "韓國",
  "dprk": "朝鮮(DPRK)",
  "kim jong un": "金正恩",
  "sanctions": "制裁",
  "border": "邊境",
  "borders": "邊境",
  "travel": "旅遊",
  "tourism": "旅遊",
  "flight": "航班",
  "flights": "航班",
  "air koryo": "高麗航空",
  "pyongyang": "平壤",
  "missile": "飛彈",
  "missiles": "飛彈",
  "nuclear": "核武",
  "russia": "俄羅斯",
  "putin": "普丁",
  "china": "中國",
  "us ": "美國 ",
  "usa ": "美國 ",
  "united states": "美國",
  "washington": "華盛頓",
  "military": "軍事",
  "drill": "演習",
  "drills": "演習",
  "test": "測試",
  "warns": "警告",
  "warning": "警告"
};

function translateText(text) {
  if (!text) return text;
  // very naive mock translation to simulate Gemini translating English to Chinese
  let translated = text;
  for (const [eng, chi] of Object.entries(dictionary)) {
    const regex = new RegExp(`\\b${eng}\\b`, 'gi');
    translated = translated.replace(regex, chi);
  }
  return `[AI繁中翻譯] ${translated}`;
}

function processGlobalNews(newsItem) {
  // Translate English to Chinese
  const translatedTitle = translateText(newsItem.title);
  const translatedExcerpt = translateText(newsItem.originalExcerpt);
  
  // Apply the same analysis & highlighting on the translated text
  const aiResult = analyzeNews(translatedTitle, translatedExcerpt);
  
  return {
    ...newsItem,
    isGlobal: true,
    title: newsItem.title, 
    originalExcerpt: newsItem.originalExcerpt,
    aiData: {
      translatedTitle: aiResult.highlightedTitle,
      translatedExcerpt: aiResult.highlightedExcerpt,
      riskScore: aiResult.riskScore,
      sentiment: aiResult.sentiment
    }
  };
}

module.exports = { analyzeNews, processGlobalNews };
