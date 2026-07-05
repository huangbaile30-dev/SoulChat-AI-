/**
 * 联网搜索服务
 *
 * 策略：使用一个无需 API Key 的实时联网接口。
 * 如果接口不可用，会返回 null，由调用方在 prompt 里告诉 AI：
 * "当前不可联网，请基于已有知识回答"。
 */

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface WebSearchResponse {
  query: string;
  results: SearchResult[];
  raw: string; // 用于塞进 prompt 的格式化文本
  timestamp: number;
}

/**
 * 调用联网搜索
 * 使用 ddg-api 或 wikipedia 兜底（不需要 API key）
 */
export async function webSearch(query: string): Promise<WebSearchResponse | null> {
  if (!query || !query.trim()) return null;

  const q = encodeURIComponent(query.trim().slice(0, 200));

  // 方案 1：使用 Wikipedia 摘要 API（稳定、无 key、返回 JSON）
  try {
    const res = await fetch(
      `https://zh.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&format=json&redirects=1&titles=${q}`,
      { headers: { "Api-User-Agent": "SoulChat/1.0" } }
    );
    if (res.ok) {
      const data = await res.json();
      const pages = data?.query?.pages;
      if (pages) {
        const pageList = Object.values(pages) as any[];
        const page = pageList[0];
        if (page?.extract) {
          const result: SearchResult = {
            title: page.title || query,
            url: page.fullurl || `https://zh.wikipedia.org/wiki/${query}`,
            snippet: page.extract.slice(0, 600),
          };
          return {
            query,
            results: [result],
            raw: `【${result.title}】\n${result.snippet}\n来源：${result.url}`,
            timestamp: Date.now(),
          };
        }
      }
    }
  } catch (e) {
    // 继续尝试下一个方案
  }

  // 方案 2：使用英文 Wikipedia
  try {
    const res = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&format=json&redirects=1&titles=${q}`,
      { headers: { "Api-User-Agent": "SoulChat/1.0" } }
    );
    if (res.ok) {
      const data = await res.json();
      const pages = data?.query?.pages;
      if (pages) {
        const pageList = Object.values(pages) as any[];
        const page = pageList[0];
        if (page?.extract) {
          const result: SearchResult = {
            title: page.title || query,
            url: page.fullurl || `https://en.wikipedia.org/wiki/${query}`,
            snippet: page.extract.slice(0, 600),
          };
          return {
            query,
            results: [result],
            raw: `【${result.title}】\n${result.snippet}\n来源：${result.url}`,
            timestamp: Date.now(),
          };
        }
      }
    }
  } catch (e) {
    // ignore
  }

  return null;
}

/**
 * 判断用户消息是否需要联网
 * 基于关键词启发式判断
 */
export function shouldSearch(userMessage: string): boolean {
  if (!userMessage) return false;
  const text = userMessage.trim();

  // 1. 太短或太长不太可能需要联网
  if (text.length < 4 || text.length > 200) return false;

  // 2. 明确不要联网的信号
  const skipKeywords = [
    "你好", "嗨", "在吗", "干嘛呢", "你是谁", "你叫什么",
    "晚安", "早安", "哈哈", "嗯", "哦", "好的", "没事",
  ];
  if (skipKeywords.some((kw) => text === kw || text.startsWith(kw))) {
    return false;
  }

  // 3. 需要联网的信号
  const searchKeywords = [
    // 问"是什么"的问题
    "是什么", "什么是", "是谁", "谁提出", "什么意思", "定义",
    // 时间相关
    "今天", "昨天", "明天", "现在", "今天天气", "新闻", "最近", "今年", "去年",
    "今天几号", "今天星期", "几点了", "现在几点",
    // 实时信息
    "比分", "股市", "汇率", "价格", "多少钱", "上市", "发布",
    // 地点相关
    "在哪", "在哪里", "地址", "怎么去", "怎么走",
    // 事实查询
    "什么时候", "哪一年", "几年", "多大", "多高", "多长",
    "历史", "由来", "起源", "原理", "原因", "为什么",
    // 人物
    "总统", "总理", "明星", "演员", "导演", "作者",
    // 知识
    "怎么", "如何", "教程", "方法", "步骤",
    // 地点
    "中国", "美国", "日本", "韩国", "北京", "上海", "广州", "深圳",
    "杭州", "成都", "武汉", "西安",
  ];

  // 检查是否包含需要联网的关键词
  for (const kw of searchKeywords) {
    if (text.includes(kw)) return true;
  }

  // 4. 问号结尾的疑问句（一般需要查证）
  if (text.includes("？") || text.includes("?")) {
    // 但简单寒暄不算
    if (text.length > 8) return true;
  }

  return false;
}
