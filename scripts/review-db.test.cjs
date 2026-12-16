// Offline integration. No connection to Supabase, personal data or real storage.
const { PGlite } = require("@electric-sql/pglite");
const {inspectWhitelist,migrations} = require("./review-whitelist.cjs");
const assert = require("node:assert/strict");
const test = require("node:test");
const drinks = require("../data/drinks.json");

test("V4.3.1 评价白名单双向一致，漏项生成待审核增量，不自动删除旧 ID",()=>{
  const comparison=inspectWhitelist();
  assert.equal(comparison.catalog,218);
  assert.deepEqual(comparison.missing,[]);
  assert.deepEqual(comparison.extra,[]);
  const mismatch=inspectWhitelist([...drinks.slice(1),{id:"test-only"}]);
  assert.deepEqual(mismatch.missing,["test-only"]);
  assert.deepEqual(mismatch.extra,[drinks[0].id]);
  assert.match(mismatch.proposed,/\('test-only'\)/);
  assert.doesNotMatch(mismatch.proposed,/delete/i);
});

test("V4.3 PostgreSQL 评价、身份、举报和图片隔离",async t=>{
  const pg = new PGlite();
  t.after(()=>pg.close());
  const exec = sql=>pg.exec(sql);
  const one = async sql=>Object.values((await pg.query(sql)).rows[0])[0];
  const uuid = i=>"00000000-0000-4000-8000-"+String(i).padStart(12,"0");
  const as = i=>exec("reset role; set role "+(i?"authenticated":"anon")+"; set request.actor='"+(i?uuid(i):"")+"'");
  await exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.actor',true),'')::uuid $$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text,primary key(bucket_id,name));
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon,authenticated;
    grant select,insert,update,delete on storage.objects to anon,authenticated;
  `);
  for (const migration of migrations) await exec(migration.sql);
  assert.deepEqual((await pg.query("select id from review_private.drinks")).rows.map(r=>r.id).sort(),drinks.map(d=>d.id).sort());
  for(let i=1;i<=6;i++) await exec("insert into auth.users values ('"+uuid(i)+"')");
  await exec("insert into review_private.adults(user_id) select id from auth.users where id<>'"+uuid(6)+"'");
  const submit=(id=drinks[0].id,photo=false,stars=4)=>one(`select public.submit_drink_review('${id}',${stars},'隔离测试',array['果香'],true,false,${photo})`);
  const visible=(id=drinks[0].id)=>one("select public.drink_reviews('"+id+"')");
  const approve=(id,photo=false)=>exec("select review_private.moderate('"+id+"',true,"+photo+")");
  await as(0);
  await assert.rejects(submit(),/permission denied/);
  await as(6);
  await assert.rejects(submit(),/adult_required/);
  await assert.rejects(exec("insert into review_private.adults(user_id) values ('"+uuid(6)+"')"),/permission denied/);
  await as(1);
  await assert.rejects(submit("not-a-product"),/foreign key/);
  await assert.rejects(submit(undefined,false,6),/check constraint/);
  const first=await submit(undefined,true,5);
  await assert.rejects(submit(),/duplicate key/);
  await assert.rejects(approve(first,true),/permission denied/);
  const upload="insert into storage.objects values ('review-photos','"+first+".image')";
  const countPhotos=()=>one("select count(*)::int from storage.objects");
  await as(2);
  await assert.rejects(exec(upload),/row-level security/);
  await exec("select public.withdraw_drink_review('"+drinks[0].id+"')");
  assert.equal((await visible()).count,0);
  await exec("reset role");
  await assert.rejects(approve(first,true),/unavailable/);
  await as(1); await exec(upload);
  await as(0); assert.equal(await countPhotos(),0);
  await exec("reset role"); await assert.rejects(approve(first),/unavailable/);
  await approve(first,true);
  await as(0);
  assert.equal(await countPhotos(),1);
  assert.equal((await visible()).count,1);
  assert.equal((await visible(drinks[1].id)).count,0);
  assert(!("author" in (await visible()).items[0]));
  for(let i=2;i<=5;i++){
    await as(i);
    const id=await submit();
    assert.equal((await visible()).average,null);
    await exec("reset role");await approve(id);
  }
  await as(0);
  assert.equal((await visible()).average,4.2);
  await as(2);
  // A signed-in non-owner cannot change reviewed photos or retract another author's review.
  await exec("update storage.objects set name='overwrite.image'; delete from storage.objects");
  assert.equal(await countPhotos(),1);
  await assert.rejects(exec("delete from review_private.entries"),/permission denied/);
  await as(6);
  await exec("select public.withdraw_drink_review('"+drinks[0].id+"')");
  assert.equal((await visible()).count,5);
  await as(2);
  const report="select public.report_drink_review('"+first+"','广告')";
  await exec(report);await assert.rejects(exec(report),/unavailable/);
  await assert.rejects(exec("select * from review_private.reports"),/permission denied/);
  await as(1);await exec("select public.withdraw_drink_review('"+drinks[0].id+"')");
  await as(0);
  assert.equal(await countPhotos(),0);
  assert.equal((await visible()).average,null);
  assert.equal((await visible()).count,4);
  await exec("reset role");
  assert.equal(await one("select state from review_private.entries where id='"+first+"'"),"withdrawn");
  assert.equal(await countPhotos(),1); // Private copy retained until a separate purge.
  await as(1);
  for(let i=1;i<=4;i++) await submit(drinks[i].id);
  await assert.rejects(submit(drinks[5].id),/review_limit/);
  console.log("PASS 218 IDs / guest / non-adult / 2 authors / review moderation / photo RLS / 4→5→4 / report / quota");
});
