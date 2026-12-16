-- Apply once to a Supabase project. Never expose the review_private schema via PostgREST.
begin;
create schema review_private;
revoke all on schema review_private from public, anon, authenticated;

-- V4 uses string slugs, not the UUID keys of the prototype wines table.
create table review_private.drinks (id text primary key);
insert into review_private.drinks(id) values
('beer-tsingtao-1903'),
('tsingtao-pure'),
('tsingtao-augerta'),
('tsingtao-hongyun'),
('tsingtao-white'),
('tsingtao-black'),
('tsingtao-pi-erte'),
('tsingtao-ipa'),
('tsingtao-pilsner'),
('weihen-wheat'),
('weihen-dark-wheat'),
('weihen-light'),
('weihen-wheat-zero'),
('weihen-kristall'),
('weihen-vitus'),
('weihen-original'),
('weihen-original-zero'),
('weihen-pils'),
('weihen-tradition'),
('weihen-korbinian'),
('weihen-1516'),
('weihen-fest'),
('weihen-winter'),
('schlenkerla-marzen'),
('schlenkerla-weizen'),
('schlenkerla-urbock'),
('schlenkerla-eiche'),
('schlenkerla-weichsel'),
('schlenkerla-erle'),
('schlenkerla-fasten'),
('schlenkerla-krausen'),
('schlenkerla-hansla'),
('sierra-pale'),
('sierra-torpedo'),
('sierra-stout'),
('sierra-porter'),
('sierra-kellerweis'),
('sierra-narwhal'),
('sierra-narwhal-ba'),
('sierra-bigfoot'),
('sierra-otra-vez'),
('sierra-trail-golden'),
('sierra-trail-ipa'),
('sierra-lava'),
('brooklyn-lager'),
('brooklyn-pils'),
('brooklyn-east'),
('brooklyn-fonio'),
('brooklyn-brown'),
('brooklyn-summer'),
('brooklyn-oktober'),
('brooklyn-pumpkin'),
('brooklyn-chocolate'),
('brooklyn-blackops'),
('jinga-white'),
('jinga-dongbei'),
('jinga-worker'),
('jinga-tuhau'),
('jinga-moyu'),
('jinga-air'),
('jinga-geisha'),
('jinga-flying'),
('jinga-velvet'),
('jinga-banana'),
('lindemans-kriek'),
('lindemans-peach'),
('lindemans-raspberry'),
('lindemans-cassis'),
('lindemans-apple'),
('lindemans-strawberry'),
('hitachino-white'),
('hitachino-pale'),
('hitachino-espresso'),
('fullers-pride'),
('fullers-esb'),
('fullers-porter'),
('fullers-honey'),
('dupont-saison'),
('dupont-moinette'),
('dupont-bons'),
('chimay-red'),
('chimay-blue'),
('chimay-triple'),
('chimay-gold'),
('chimay-150'),
('duvel-original'),
('duvel-citra'),
('duvel-666'),
('beer-1664'),
('1664-zero'),
('1664-rose'),
('beer-hoegaarden'),
('beer-guinness'),
('beer-bud-zero'),
('beer-shark-ipa'),
('lostcoast-greatwhite'),
('beer-peanut-stout'),
('glenfiddich-12'),
('glenfiddich-14'),
('whisky-glenfiddich-15'),
('glenfiddich-18'),
('glenfiddich-21'),
('glenfiddich-projectxx'),
('glenfiddich-ipa'),
('glenfiddich-fire'),
('glenfiddich-orchard'),
('glenlivet-12'),
('glenlivet-15'),
('glenlivet-18'),
('glenlivet-founder'),
('glenlivet-caribbean'),
('glenlivet-21'),
('walker-red'),
('walker-black'),
('walker-double'),
('walker-green'),
('walker-gold'),
('walker-blue'),
('whisky-glendronach-12'),
('glendronach-15'),
('glendronach-18'),
('whisky-laphroaig-10'),
('laphroaig-quarter'),
('laphroaig-select'),
('laphroaig-sherry'),
('aberlour-12'),
('aberlour-16'),
('aberlour-abunadh'),
('jameson-original'),
('jameson-blackbarrel'),
('whisky-yamazaki-nv'),
('yamazaki-12'),
('hakushu-12'),
('hibiki-harmony'),
('toki'),
('fenjiu-20'),
('baijiu-fenjiu-30'),
('fenjiu-40'),
('fenjiu-laobai10'),
('fenjiu-laobai15'),
('fenjiu-chunrou'),
('fenjiu-panama'),
('fenjiu-panama10'),
('fenjiu-bofen'),
('fenjiu-rubo'),
('baijiu-wuliangye'),
('wuliangye-1618'),
('wuliangye-classic'),
('guojiao-1573'),
('luzhou-tequ60'),
('luzhou-jingcai'),
('luzhou-jiaoling30'),
('luzhou-jiaoling60'),
('luzhou-jiaoling90'),
('luzhou-touqu'),
('baijiu-moutai-1935'),
('spirit-hendricks'),
('hendricks-orbium'),
('hendricks-neptunia'),
('hennessy-vs'),
('hennessy-vsop'),
('hennessy-xo'),
('patron-silver'),
('patron-reposado'),
('patron-anejo'),
('absolut-original'),
('absolut-citron'),
('absolut-mandrin'),
('wine-cloudy-bay'),
('cloudybay-chardonnay'),
('cloudybay-tekoko'),
('cloudybay-pinot'),
('penfolds-koonunga'),
('penfolds-bin8'),
('penfolds-bin28'),
('penfolds-bin128'),
('penfolds-bin389'),
('other-dassai-23'),
('whisky-macallan-12'),
('macallan-sherry12'),
('beer-snow-superx'),
('beer-goose-ipa'),
('wine-lafite-legende'),
('beer-shancheng-light'),
('beer-laoshan-light'),
('beer-liquan-1998'),
('beer-yanjing-u8'),
('beer-yanjing-white'),
('beer-wusu-tianshan'),
('beer-wusu-red'),
('beer-snow-laoxue'),
('beer-snow-malt'),
('beer-zhujiang-97'),
('beer-harbin-chunshuang'),
('beer-snow-jingcui'),
('beer-yanjing-white-can'),
('beer-yisheng-dark'),
('beer-jinxing-tanghulu'),
('jim-beam-white'),
('ballantines-finest'),
('bulleit-rye'),
('tanqueray-london-dry'),
('bombay-sapphire'),
('bacardi-superior'),
('havana-club-3'),
('havana-club-7'),
('myers-dark'),
('arette-blanco'),
('arette-reposado'),
('grey-goose-original'),
('stoli-gold'),
('breuil-calvados-fine'),
('remy-martin-vsop'),
('cointreau-original'),
('campari-bitter'),
('kahlua-original'),
('martini-extra-dry'),
('martini-rosso');

-- Populated only by a trusted operator after checking eligibility, never by user metadata.
create table review_private.adults (
  user_id uuid primary key references auth.users on delete cascade,
  verified_at timestamptz not null default now()
);
create table review_private.entries (
  id uuid primary key default gen_random_uuid(),
  author uuid not null references auth.users on delete cascade,
  drink_id text not null references review_private.drinks,
  stars integer not null check (stars between 1 and 5),
  comment text not null check (char_length(btrim(comment)) between 1 and 140 and comment !~* '(https?://|www\.)'),
  tags text[] not null check (cardinality(tags) <= 6 and tags <@ array['果香','麦香','花香','清爽','烟熏','甜润','酒花','木桶','醇厚','微苦']),
  liked boolean not null, repurchase boolean not null, photo boolean not null,
  state text not null default 'pending' check (state in ('pending','approved','rejected','withdrawn')),
  created_at timestamptz not null default now(),
  moderated_at timestamptz, photo_checked boolean not null default false,
  check (state <> 'approved' or (moderated_at is not null and (not photo or photo_checked)))
);
create unique index one_active_review on review_private.entries(author,drink_id)
  where state in ('pending','approved');
create index by_drink on review_private.entries(drink_id,state,created_at desc);
create index by_author on review_private.entries(author,created_at);
create table review_private.reports (
  entry_id uuid references review_private.entries on delete cascade,
  reporter uuid references auth.users on delete cascade,
  reason text not null check(reason in ('广告','不当内容','图片侵权','其他')),
  created_at timestamptz not null default now(),
  primary key (entry_id, reporter)
);
alter table review_private.adults enable row level security;
alter table review_private.entries enable row level security;
alter table review_private.reports enable row level security;
alter table review_private.drinks enable row level security;
revoke all on all tables in schema review_private from public, anon, authenticated;

-- Return only display fields and aggregate over approved entries, independent of pagination.
create function public.drink_reviews(p_drink text, p_offset integer default 0)
returns jsonb language sql stable security definer set search_path = '' as $$
  with visible as (
    select id, stars, comment, tags, liked, repurchase, photo, created_at
    from review_private.entries where drink_id=p_drink and state='approved'
  ), page as (
    select * from visible order by created_at desc,id offset greatest(0,p_offset) limit 10
  )
  select jsonb_build_object(
    'count',count(*), 'average',case when count(*)>=5 then round(avg(stars),1) end,
    'items',coalesce((select jsonb_agg(page order by created_at desc,id) from page),'[]'::jsonb)
  ) from visible
$$;

create function public.review_status(p_drink text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'adult',exists(select from review_private.adults where user_id=auth.uid()),
    'state',(select state from review_private.entries where author=auth.uid() and drink_id=p_drink
      order by created_at desc limit 1))
$$;

create function public.submit_drink_review(p_drink text,p_stars integer,p_comment text,p_tags text[],
  p_liked boolean,p_repurchase boolean,p_photo boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); new_id uuid;
begin
  if uid is null or not exists(select from review_private.adults where user_id=uid for update)
    then raise exception 'adult_required'; end if;
  -- Lock the author's eligibility row so concurrent submissions cannot overspend the quota.
  if (select count(*) from review_private.entries where author=uid and created_at>now()-interval '24 hours')>=5
    then raise exception 'review_limit'; end if;
  insert into review_private.entries(author,drink_id,stars,comment,tags,liked,repurchase,photo)
    values(uid,p_drink,p_stars,btrim(p_comment),p_tags,p_liked,p_repurchase,p_photo) returning id into new_id;
  return new_id;
end $$;

create function public.withdraw_drink_review(p_drink text)
returns void language sql security definer set search_path = '' as $$
  update review_private.entries set state='withdrawn'
    where author=auth.uid() and drink_id=p_drink and state in ('pending','approved')
$$;
create function public.report_drink_review(p_entry uuid,p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'login_required'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  if (select count(*) from review_private.reports where reporter=uid and created_at>now()-interval '24 hours')>=10
    then raise exception 'report_limit'; end if;
  insert into review_private.reports(entry_id,reporter,reason)
    select id,uid,p_reason from review_private.entries where id=p_entry and state='approved' and author<>uid
    on conflict do nothing;
  if not found then raise exception 'report_unavailable'; end if;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('review-photos','review-photos',false,3145728,array['image/jpeg','image/png','image/webp']);

-- One immutable key per pending review, no client overwrite or delete policy.
create function public.review_photo_access(p_name text,p_write boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select from review_private.entries e where e.photo and p_name=e.id::text||'.image'
    and case when p_write then e.author=auth.uid() and e.state='pending'
         and exists(select from review_private.adults where user_id=auth.uid())
      else e.state='approved' and e.photo_checked end)
$$;
create policy review_upload on storage.objects for insert to authenticated
  with check (bucket_id='review-photos' and public.review_photo_access(name,true));
create policy reviewed_image on storage.objects for select to anon,authenticated
  using (bucket_id='review-photos' and public.review_photo_access(name,false));

-- SQL admin only. The operator checks text and original photo separately.
create function review_private.moderate(p_entry uuid,p_approve boolean,p_photo_checked boolean)
returns void language plpgsql set search_path = '' as $$
begin
  update review_private.entries e set state=case when p_approve then 'approved' else 'rejected' end,
    moderated_at=now(),photo_checked=p_photo_checked
  where e.id=p_entry and state in ('pending','approved')
    and (not p_approve or (exists(select from review_private.adults where user_id=e.author)
      and (not e.photo or (p_photo_checked and exists(select from storage.objects where
        bucket_id='review-photos' and name=e.id::text||'.image')))));
  if not found then raise exception 'review_or_photo_unavailable'; end if;
end $$;

revoke all on function review_private.moderate(uuid,boolean,boolean) from public,anon,authenticated;
revoke all on function public.drink_reviews(text,integer), public.review_photo_access(text,boolean),
  public.review_status(text),public.submit_drink_review(text,integer,text,text[],boolean,boolean,boolean),
  public.withdraw_drink_review(text),public.report_drink_review(uuid,text) from public,anon,authenticated;
grant execute on function public.drink_reviews(text,integer),public.review_photo_access(text,boolean) to anon,authenticated;
grant execute on function public.review_status(text),public.submit_drink_review(text,integer,text,text[],boolean,boolean,boolean),
  public.withdraw_drink_review(text),public.report_drink_review(uuid,text) to authenticated;
commit;
