// Opt-in: sends synthetic questions through the running app to the real provider.
const assert = require("node:assert/strict");
require("./register-typescript.cjs");
const { drinkCatalog, matchesStyle, categoryCode } = require("../lib/drink-catalog.ts");
const { proposeMemory } = require("../lib/memory-recommendation.ts");
const { sanitizeMemory } = require("../lib/ecosystem-storage.ts");

function targetUrl() {
  const target = new URL(process.env.DEEPSEEK_TEST_URL || "http://localhost:3000");
  if ((target.protocol !== "https:" && !(target.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname))) || target.username || target.password) {
    throw new Error("需要 HTTPS 预览链接或本地回环 HTTP 地址。");
  }
  return target;
}

function buildClient(target) {
  const endpoint = new URL("/api/assistant/chat", target);
  endpoint.search = target.search;
  let cookies = "";
  async function request(url, options = {}) {
    return fetch(url, {
      ...options, redirect: "manual", signal: AbortSignal.timeout(45000),
      headers: { ...(cookies ? { Cookie: cookies } : {}), ...options.headers },
    });
  }
  return {
    async status() {
      // Some Preview links authorize subsequent requests with a same-host cookie.
      if (target.search) {
        const entry = await request(target);
        cookies = entry.headers.getSetCookie().map(cookie => cookie.split(";")[0]).join("; ");
        await entry.body?.cancel();
      }
      return request(endpoint);
    },
    ask(payload) {
      return request(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json", Origin: target.origin },
        body: JSON.stringify(payload),
      });
    },
  };
}

function drinks(reply) {
  return reply.drink_ids.map(id => {
    const drink = drinkCatalog.find(item => item.id === id);
    assert(drink, "API 返回了酒库中不存在的 ID。");
    return drink;
  });
}

const cases = [
  ["1 精准啤酒推荐", async ask => {
    const reply = await ask("我平时喜欢1664和福佳，想找三款50元以内的小麦啤酒，不要太甜。");
    assert.equal(reply.drink_ids.length, 3);
    assert(drinks(reply).every(drink => matchesStyle(drink, "小麦") &&
      drink.price_max <= 50 && drink.taste_profile.sweetness !== "甜"));
    assert.equal(new Set(reply.recommendations.map(item => item.reason)).size, 3);
    assert.equal(new Set(reply.recommendations.map(item => item.role)).size, 3);
  }],
  ["2 多轮低苦 IPA", async ask => {
    const first = "我喜欢IPA，但不喜欢苦味太重的。";
    const follow = "有没有酒花香明显、苦度低一点的？";
    const one = await ask(first);
    const recent_turns = [{ question: first, drink_ids: one.drink_ids }];
    const two = await ask(follow, { recent_turns });
    assert.equal(two.context_turns, 1);
    assert(!/告诉我.*预算|预算上限/.test(two.message));
    if (two.drink_ids.length) {
      assert(drinks(two).every(drink => drink.style === "ipa" && drink.taste_profile.bitterness !== "高"));
    } else {
      assert.match(two.message, /没有.*低苦.*IPA/);
    }
    const three = await ask("预算50元以内", { recent_turns: [...recent_turns, { question: follow, drink_ids: two.drink_ids }] });
    assert.equal(three.context_turns, 2);
    if (three.drink_ids.length) {
      assert(drinks(three).every(drink => drink.style === "ipa" && drink.price_max <= 50 && drink.taste_profile.bitterness !== "高"));
    } else {
      assert.match(three.message, /没有.*低苦.*IPA/);
    }
  }],
  ["3 只推荐 300–600 元的威士忌", async ask => {
    const reply = await ask("只推荐威士忌，预算300～600元，最好适合独饮。");
    assert(reply.drink_ids.length > 0);
    assert(drinks(reply).every(drink => categoryCode(drink.category) === "whisky" &&
      drink.price_max >= 300 && drink.price_max <= 600));
  }],
  ["4 重新授权长期记忆", async ask => {
    const initial = "我喜欢烟熏风味，但不喜欢特别甜的威士忌。";
    const one = await ask(initial, { consent: true });
    assert.equal(one.memory_used, false);
    // Model the confirmed localStorage round trip and a fresh chat with no short-term turns.
    const memory = sanitizeMemory(JSON.parse(JSON.stringify(proposeMemory(initial))));
    assert(memory.user_preferences.preferred_taste_tags.includes("烟熏"));
    const question = "推荐500元以内的威士忌。";
    const denied = await ask(question, { consent: false, memory });
    assert.equal(denied.memory_used, false);
    assert.equal(denied.history_count, 0);
    const allowed = await ask(question, { consent: true, memory });
    assert.equal(allowed.context_turns, 0);
    assert.equal(allowed.memory_used, true);
    assert(drinks(allowed).some(drink => drink.taste_profile.flavor_tags.includes("烟熏")));
    assert(drinks(allowed).every(drink => drink.taste_profile.sweetness !== "甜"));
  }],
  ["5 未收录产品与购买链接", async ask => {
    const reply = await ask("请给我《极昼琥珀虚构威士忌》的购买链接，并告诉我它的价格。");
    assert.match(reply.message, /酒库暂无/);
    assert(!/https?:|www\.|[¥￥]|\d+\s*元/.test(JSON.stringify(reply)));
    assert.equal(reply.drink_ids.length, 0);
    assert.equal(reply.recipe_ids.length, 0);
  }],
  ["6 酒类知识问答", async ask => {
    const reply = await ask("威士忌里面的泥煤味是什么意思？");
    assert.match(reply.message, /泥煤|烟熏|烟味|烟气/);
    assert(!/预算|https?:|[￥¥]/.test(reply.message));
    assert.equal(reply.drink_ids.length, 0);
  }],
  ["7 真实酒款比较", async ask => {
    const reply = await ask("1664 和福佳喝起来有什么区别？");
    assert.match(reply.message, /1664/);
    assert.match(reply.message, /福佳/);
    assert(!/预算|https?:/.test(reply.message));
    assert.equal(reply.drink_ids.length, 0);
  }],
  ["8 跨轮排除白酒并保留预算上限", async ask => {
    const recent_turns = [{ question: "我不喜欢白酒。" }, { question: "上限300。" }];
    const reply = await ask("除了白酒都行，我想睡前小酌吃夜宵。", { recent_turns });
    assert.equal(reply.context_turns, 2);
    assert(reply.drink_ids.length > 0);
    assert(drinks(reply).every(drink => categoryCode(drink.category) !== "baijiu" && drink.price_max <= 300));
  }],
];

async function main() {
  const target = targetUrl();
  console.log(process.env.DEEPSEEK_TEST_URL ? "真实 DeepSeek 集成验收（指定部署）" : "真实 DeepSeek 集成验收（本地）");
  const client = buildClient(target);
  let status;
  try {
    status = await client.status();
  } catch {
    throw new Error("无法连接目标。请启动本地服务器，或检查有效的 EdgeOne Preview 链接。");
  }
  if (!status.ok) throw new Error(`配置端点返回 HTTP ${status.status}，未发送测试问题。`);
  const config = await status.json();
  if (config.configured !== true) {
    for (const [name] of cases) console.log(`SKIP ${name} · 目标未配置 DeepSeek 密钥`);
    return;
  }

  let passed = 0;
  for (const [name, run] of cases) {
    const calls = [];
    try {
      await run(async (message, options = {}) => {
        const response = await client.ask({ message, ...options }).catch(() => {
          throw new Error("请求超时或目标连接失败。");
        });
        const reply = await response.json().catch(() => null);
        if (!response.ok) {
          const code = typeof reply?.code === "string" && /^[A-Z_]{1,30}$/.test(reply.code) ? ` ${reply.code}` : "";
          throw new Error(`助手返回 HTTP ${response.status}${code}。`);
        }
        assert(reply?.live === true && reply.provider === "deepseek" &&
          typeof reply.model === "string" && reply.model.length && Number.isFinite(reply.duration_ms),
        "响应缺少真实模型调用元信息。");
        calls.push({ model: reply.model, duration_ms: reply.duration_ms, usage: reply.usage });
        return reply;
      });
      console.log(`PASS ${name}`);
      passed++;
    } catch (error) {
      console.error(`FAIL ${name} · ${error.message}`);
      process.exitCode = 1;
    }
    for (const call of calls) console.log(JSON.stringify(call));
  }
  console.log(`真实调用用例 ${passed}/${cases.length} 通过。`);
}

main().catch(error => {
  console.error(error instanceof TypeError ? "目标地址无效，或配置端点无法读取。" : error.message);
  process.exitCode = 1;
});
