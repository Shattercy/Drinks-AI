// Match the object of a negative expression, rather than negating an entire
// sentence. “花香味，除了白酒” and “不要烟熏味的威士忌” each have two intents.
export function intentClauses(text: string) {
  return text
    .replace(/不是(?:不想喝|不喜欢|不要|不喝|不想要)/g, "可以接受")
    .replace(/不是(?:想要|想喝|想买|要喝|要买|要|让你推荐)/g, "并非")
    .replace(/(只要|只喝|只推荐|仅推荐|想找|想喝|想买|想要|喜欢|想试)/g,
      (word, _, offset: number, source: string) => /不(?:太|是很)?$/.test(source.slice(0, offset)) ? word : "，"+word)
    .replace(/(以外|之外|除外|都可以|都行)/g, "$1，")
    .replace(/(这次|这回|换成|改成|改喝|换为|改为|而是|但要|但是|不过|但(?!我只))/g, "，$1")
    .replace(/(酒|威士忌|啤|IPA|味)(?=要|是|喝|来点)/gi, "$1，")
    .split(/[，。；,;！!？?\n]/)
    .map(part=>part.trim()).filter(Boolean);
}

const negative = /除了?|排除|不(?:太|是很)?喜欢|讨厌|不喝|不想(?:要|喝|买|选|试)?|别(?:推荐|选|买|给我)|不选|不买|不推荐|不考虑|不接受|不要|不是|并非|不含/;
const joiner = /、|以及|或者|还有|和|跟|或|及/;

// Commas and corrections end the scope. An explicit list keeps it across 和、或、顿号.
export function negatedMention(clause: string, start: number, term: string) {
  const left = clause.slice(0,start).replace(/\s/g,"");
  const right = clause.slice(start+term.length).replace(/\s/g,"");
  const suffix = right.replace(/^(?:味道?|风味|型)?(?:的)?/, "");
  if (/^(?:除外|以外|之外|就算了|不要了|不考虑了)/.test(suffix) ||
      /^(?:(?:、|和|或|及|跟).{1,25}?)?(?:我|就|都|也|一律)*(?:不要|不喝|不考虑|不想喝|不想要|不喜欢|别推荐|除外|以外|之外)(?:了|吧|啊)?$/.test(suffix)) return true;
  const parts = left.split(negative);
  if (parts.length === 1) return false;
  // A modifier is not a blanket ban on the drink carrying it. For example,
  // "不要太甜的白酒" rejects sweetness, while "不要白酒" rejects the category.
  const modifier = parts.at(-1)!.split(joiner).at(-1)!;
  return /^(?:再|给我|帮我|为我|推荐|选|买|来|喝|考虑|包括|带|有|含|任何|那种|这种|一款|一瓶|的|是|很|特别|太|过于|那么|比较|国产|进口)*$/.test(modifier);
}
