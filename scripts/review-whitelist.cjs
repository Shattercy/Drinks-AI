// Read-only check. Generate a proposed INSERT for review, never modify the database.
const fs = require("node:fs");
const path = require("node:path");
const data = require("../data/drinks.json");
const dir = path.join(__dirname, "../supabase/migrations");
const migrations = fs.readdirSync(dir).filter(f => /^\d+_drink_reviews(?:_\w+)?\.sql$/.test(f))
  .sort().map(name => ({ name, sql: fs.readFileSync(path.join(dir, name), "utf8") }));

function inspectWhitelist(rows = data, files = migrations) {
  const current = new Set(rows.map(d => d.id));
  if (current.size !== rows.length || rows.some(d => !/^[a-z0-9_-]+$/i.test(d.id))) throw Error("酒库 ID 重复或格式异常");
  const ids = new Set();
  for (const {sql,name} of files) {
    const code = sql.replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g,"");
    for (const insert of code.matchAll(/insert\s+into\s+review_private\.drinks\s*\(\s*id\s*\)\s*values\s+([^;]+);/gi)) {
      for (const [,id] of insert[1].matchAll(/\(\s*'([^']+)'\s*\)/g)) {
        if (ids.has(id)) throw Error(name+" 重复写入 "+id);
        ids.add(id);
      }
    }
  }
  const missing = [...current].filter(id => !ids.has(id));
  const extra = [...ids].filter(id => !current.has(id));
  const proposed = missing.length ? "insert into review_private.drinks(id) values\n"+
      missing.map(id=>"('"+id+"')").join(",\n")+";" : "";
  return {catalog: current.size, whitelist: ids.size, missing, extra, proposed};
}

if (require.main === module) {
  const result = inspectWhitelist();
  console.log(result);
  if (result.missing.length || result.extra.length) process.exitCode = 1;
}
module.exports = {inspectWhitelist,migrations};
