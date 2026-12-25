-- Draft listings researched from official pages on 25 Dec 2026.
-- All are HIDDEN. Verify each in Admin -> Opportunities, then publish.
-- Safe to run twice: existing slugs are skipped.
begin;

insert into public.organizations (name, website, country_iso2) select 'Tony Elumelu Foundation', 'https://www.tonyelumelufoundation.org', 'NG' where not exists (select 1 from public.organizations where name = 'Tony Elumelu Foundation');
insert into public.organizations (name, website, country_iso2) select 'Climate Curve', 'https://www.climatecurve.org', 'US' where not exists (select 1 from public.organizations where name = 'Climate Curve');
insert into public.organizations (name, website, country_iso2) select 'Microsoft', 'https://www.microsoft.com', 'US' where not exists (select 1 from public.organizations where name = 'Microsoft');
insert into public.organizations (name, website, country_iso2) select 'Catalyst Fund', 'https://www.thecatalystfund.com', null where not exists (select 1 from public.organizations where name = 'Catalyst Fund');
insert into public.organizations (name, website, country_iso2) select 'Villgro Africa', 'https://villgroafrica.org', 'KE' where not exists (select 1 from public.organizations where name = 'Villgro Africa');
insert into public.organizations (name, website, country_iso2) select 'Google', 'https://cloud.google.com/startup', 'US' where not exists (select 1 from public.organizations where name = 'Google');
insert into public.organizations (name, website, country_iso2) select 'Amazon Web Services', 'https://aws.amazon.com/startups', 'US' where not exists (select 1 from public.organizations where name = 'Amazon Web Services');
insert into public.organizations (name, website, country_iso2) select 'Mercatus Center at George Mason University', 'https://www.mercatus.org', 'US' where not exists (select 1 from public.organizations where name = 'Mercatus Center at George Mason University');
insert into public.organizations (name, website, country_iso2) select 'Fund for Innovation in Development (FID)', 'https://fundinnovation.dev', 'FR' where not exists (select 1 from public.organizations where name = 'Fund for Innovation in Development (FID)');
insert into public.organizations (name, website, country_iso2) select 'Open Technology Fund', 'https://www.opentech.fund', 'US' where not exists (select 1 from public.organizations where name = 'Open Technology Fund');
insert into public.organizations (name, website, country_iso2) select 'Microfinance and Small Loans Centre (MASLOC)', 'https://masloc.gov.gh', 'GH' where not exists (select 1 from public.organizations where name = 'Microfinance and Small Loans Centre (MASLOC)');
insert into public.organizations (name, website, country_iso2) select 'Root Capital', 'https://rootcapital.org', 'US' where not exists (select 1 from public.organizations where name = 'Root Capital');
insert into public.organizations (name, website, country_iso2) select 'Ghana Export-Import Bank (GEXIM)', 'https://ghanaeximbank.com', 'GH' where not exists (select 1 from public.organizations where name = 'Ghana Export-Import Bank (GEXIM)');
insert into public.organizations (name, website, country_iso2) select 'Y Combinator', 'https://www.ycombinator.com', 'US' where not exists (select 1 from public.organizations where name = 'Y Combinator');
insert into public.organizations (name, website, country_iso2) select 'Antler', 'https://www.antler.co', null where not exists (select 1 from public.organizations where name = 'Antler');
insert into public.organizations (name, website, country_iso2) select 'Accelerate Africa (part of Itana)', 'https://acceler8.africa', null where not exists (select 1 from public.organizations where name = 'Accelerate Africa (part of Itana)');
insert into public.organizations (name, website, country_iso2) select 'Madica', 'https://www.madica.vc', null where not exists (select 1 from public.organizations where name = 'Madica');
insert into public.organizations (name, website, country_iso2) select 'Hult Prize Foundation', 'https://www.hultprize.org', null where not exists (select 1 from public.organizations where name = 'Hult Prize Foundation');
insert into public.organizations (name, website, country_iso2) select 'Cassava Technologies & AI Skills and Compute Africa (AISCA)', 'https://aiscafrica.org', null where not exists (select 1 from public.organizations where name = 'Cassava Technologies & AI Skills and Compute Africa (AISCA)');
insert into public.organizations (name, website, country_iso2) select 'VivaTech with RFI and France 24', 'https://vivatech.com', 'FR' where not exists (select 1 from public.organizations where name = 'VivaTech with RFI and France 24');
insert into public.organizations (name, website, country_iso2) select 'Echoing Green', 'https://echoinggreen.org', 'US' where not exists (select 1 from public.organizations where name = 'Echoing Green');
insert into public.organizations (name, website, country_iso2) select 'Westerwelle Foundation', 'https://westerwelle-foundation.com', 'DE' where not exists (select 1 from public.organizations where name = 'Westerwelle Foundation');
insert into public.organizations (name, website, country_iso2) select 'Halcyon', 'https://halcyonaccelerator.org', 'US' where not exists (select 1 from public.organizations where name = 'Halcyon');
insert into public.organizations (name, website, country_iso2) select 'Ventures Platform', 'https://www.venturesplatform.com', 'NG' where not exists (select 1 from public.organizations where name = 'Ventures Platform');
insert into public.organizations (name, website, country_iso2) select 'TLcom Capital', 'https://tlcomcapital.com', null where not exists (select 1 from public.organizations where name = 'TLcom Capital');
insert into public.organizations (name, website, country_iso2) select 'Launch Africa Ventures', 'https://launchafrica.vc', null where not exists (select 1 from public.organizations where name = 'Launch Africa Ventures');
insert into public.organizations (name, website, country_iso2) select 'Microtraction', 'https://www.microtraction.com', null where not exists (select 1 from public.organizations where name = 'Microtraction');
insert into public.organizations (name, website, country_iso2) select 'Ingressive Capital', 'https://ingressivecapital.com', null where not exists (select 1 from public.organizations where name = 'Ingressive Capital');

-- TEF Entrepreneurship Programme  |  TO CHECK: The page states the 1 Jan – 1 Mar window as a yearly pattern, not 2027 dates. 'Midnight on 1 March' is ambiguous and no time zone is given. Fee and delivery format not stated.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('tef-entrepreneurship-programme', (select id from public.organizations where name = 'Tony Elumelu Foundation' limit 1), 'grant', 'TEF Entrepreneurship Programme', 'A yearly pan-African programme that gives selected early-stage entrepreneurs USD 5,000 in non-refundable seed capital, plus training and mentoring. Applications are made on the TEFConnect platform; the foundation says the window runs each year from 1 January to 1 March.', true,
    'https://www.tonyelumelufoundation.org/tef-entrepreneurship-programme', 'https://tefconnect.com', 'account', 'upcoming', ('2027-01-01 00:00'::timestamp at time zone 'UTC'), ('2027-03-01 23:59'::timestamp at time zone 'UTC'), null,
    false, 5000, 5000, 'USD', null, 'grant', 'unknown', 'unknown',
    '{}'::text[], '{africa}'::text[], '{idea,pre_seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.tonyelumelufoundation.org/tef-entrepreneurship-programme', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Applicant must be 18 or older', 'Applications from Africans who are 18 years and above.', true, 0),
  ('Applicant must be African, live in Africa and plan to build the business in Africa', 'Applications from Africans who reside in Africa and plan to establish their business in Africa.', true, 1),
  ('A business idea, or a business no older than 5 years', 'Applications from applicants who either have a business idea or have a business no older than 5 years.', true, 2)
) as r(t, qt, h, p);

-- Keeling Curve Prize  |  TO CHECK: The portal says the call may close early if it reaches 500 applications. Deadline is stated as 11:59 PM IDLW (UTC-12). Ghana is not named; confirm eligibility.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('keeling-curve-prize', (select id from public.organizations where name = 'Climate Curve' limit 1), 'prize', 'Keeling Curve Prize', 'A global climate prize that gives 10 winners USD 50,000 each for projects already running that can cut greenhouse gas emissions at scale. Entries are in five categories, including Energy, Finance and Transport & Mobility.', true,
    'https://www.climatecurve.org/kcp', 'https://kcp-conduit.org/apply/kcp/', 'form', 'open', null, ('2027-01-15 23:59'::timestamp at time zone 'Etc/GMT+12'), 'Etc/GMT+12',
    false, 50000, 50000, 'USD', '10 winners receive USD 50,000 each.', 'prize', 'unknown', 'remote',
    '{}'::text[], '{global}'::text[], '{}'::public.startup_stage[], '{climate,energy}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.climatecurve.org/kcp', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('The project must already be running; ideas are not accepted', 'The Keeling Curve Prize is awarded for current programs and projects only.', true, 0),
  ('Must show potential for scalable greenhouse gas reductions', 'All applications must demonstrate the potential for scalable GHG emissions reductions.', true, 1),
  ('Applicant must be somewhere Climate Curve may send funds', 'anywhere in the world where Climate Curve is permitted to distribute funds', true, 2)
) as r(t, qt, h, p);

-- Imagine Cup 2027  |  TO CHECK: Only the date is stated (no time or zone). Eligibility rules (student status, age, team, countries) could not be read: the rules page blocked our fetch. Check before publishing.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('imagine-cup-2027', (select id from public.organizations where name = 'Microsoft' limit 1), 'competition', 'Imagine Cup 2027', 'Microsoft''s global startup competition. The champion receives USD 250,000 in cash and USD 1M in startup credits, with smaller cash and credit awards for other top teams, including a top student-founded startup.', true,
    'https://imaginecup.microsoft.com/', 'https://2027.imaginecup.com/', 'account', 'open', null, ('2027-02-28 23:59'::timestamp at time zone 'UTC'), null,
    false, 25000, 250000, 'USD', 'Cash awards plus Microsoft startup credits.', 'mixed', 'unknown', 'unknown',
    '{}'::text[], '{global}'::text[], '{}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://imaginecup.microsoft.com/', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Includes a category for student-founded startups', 'Turn an ambitious student-founded venture into a startup with real-world potential.', false, 0)
) as r(t, qt, h, p);

-- Catalyst Fund pre-seed investment  |  TO CHECK: Amount differs between official pages. Equity terms not stated (it is a VC fund). The page does not say 'rolling'.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('catalyst-fund-pre-seed-investment', (select id from public.organizations where name = 'Catalyst Fund' limit 1), 'investor', 'Catalyst Fund pre-seed investment', 'Catalyst Fund invests in pre-seed African startups building climate adaptation and resilience technology, with venture-building support. Founders submit interest through the ''Pitch to Us'' form and are contacted if there is a fit.', true,
    'https://www.thecatalystfund.com/pitch-to-us', 'https://www.thecatalystfund.com/apply', 'form', 'rolling', null, null, null,
    true, null, null, null, 'The official pages differ: the homepage says USD 200K; the Pitch to Us page says USD 150k in cash plus up to USD 175k in perks.', 'mixed', 'unknown', 'unknown',
    '{}'::text[], '{africa}'::text[], '{pre_seed}'::public.startup_stage[], '{climate,agritech,fintech,insurtech,energy}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.thecatalystfund.com/pitch-to-us', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Building climate adaptation or resilience technology', 'Climate adaptation and resilience tech startups', true, 0),
  ('Local founders or co-founders and a gender-balanced leadership team', 'Local founders or co-founders, gender-balanced leadership teams', true, 1),
  ('Product in market with some customers', 'Product in market, some customers and working toward product-market fit', true, 2)
) as r(t, qt, h, p);

-- Villgro Africa Incubation Program  |  TO CHECK: Ghana eligibility is not stated explicitly. Confirm how to submit (the form link did not show in our fetch).
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('villgro-africa-incubation-program', (select id from public.organizations where name = 'Villgro Africa' limit 1), 'incubator', 'Villgro Africa Incubation Program', 'Villgro Africa incubates early-stage healthcare and life-science startups across Africa and can provide seed funding. It reviews incubation applications on a rolling basis.', true,
    'https://villgroafrica.org/innovators/apply-now/', 'https://villgroafrica.org/innovators/apply-now/', 'form', 'rolling', null, null, null,
    true, null, 50000, 'USD', 'Grant or equity capital, depending on the funding call.', 'mixed', 'unknown', 'unknown',
    '{}'::text[], '{africa}'::text[], '{pre_seed,seed}'::public.startup_stage[], '{healthtech}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://villgroafrica.org/innovators/apply-now/', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('A minimum viable product is built', 'Minimum viable product built', true, 0),
  ('Market demand is validated', 'Validated market demand', true, 1),
  ('The team has a technical co-founder', 'One technical co-founder', true, 2)
) as r(t, qt, h, p);

-- Google for Startups Cloud Program  |  TO CHECK: Qualifications change annually. Confirm Ghana is a supported country.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('google-for-startups-cloud-program', (select id from public.organizations where name = 'Google' limit 1), 'program', 'Google for Startups Cloud Program', 'Google Cloud credits for startups: up to USD 350,000 over two years for funded AI startups, with smaller tiers for earlier teams. Most tiers need verifiable venture funding from pre-seed to Series A.', true,
    'https://cloud.google.com/startup', 'https://cloud.google.com/startup/apply', 'form', 'rolling', null, null, null,
    true, 2000, 350000, 'USD', 'Cloud credits, not cash.', 'credits', 'unknown', 'remote',
    '{}'::text[], '{global}'::text[], '{idea,pre_seed,seed,series_a}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://cloud.google.com/startup', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Most tiers need verifiable pre-seed to Series A funding from a known investor', 'Most tiers of the Google for Startups Cloud Program require verifiable Pre-Seed to Series A funding, from a known investor.', true, 0),
  ('The USD 2k Start tier needs a working MVP and a company founded in the last 2 years', 'Start ($2k) tier is designed for startups founded in the past 2 years, with a working MVP, a clear business model, and plans to seek venture funding soon.', false, 1)
) as r(t, qt, h, p);

-- AWS Activate  |  TO CHECK: The page does not say 'rolling'. Confirm Ghana eligibility. The second requirement has no verbatim quote.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('aws-activate', (select id from public.organizations where name = 'Amazon Web Services' limit 1), 'program', 'AWS Activate', 'AWS credits for startups: up to USD 5,000 for self-funded startups, and up to USD 200,000 for startups backed by an Activate Provider such as an accelerator or VC.', true,
    'https://aws.amazon.com/startups/credits', 'https://aws.amazon.com/startups/join?destination=/credits/apply', 'account', 'rolling', null, null, null,
    true, 1000, 200000, 'USD', 'Cloud credits, not cash.', 'credits', 'unknown', 'remote',
    '{}'::text[], '{global}'::text[], '{idea,pre_seed,seed,series_a}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://aws.amazon.com/startups/credits', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Pre-Series B, founded in the last 10 years, with an AWS account on a paid plan', 'Pre-series B, founded in the last 10 years, AWS Account on Paid Tier Plan.', true, 0),
  ('The higher tier needs an Organization ID from an Activate Provider (accelerator or VC)', null, false, 1)
) as r(t, qt, h, p);

-- Microsoft for Startups  |  TO CHECK: No labelled application link; find it on the page. Confirm Ghana eligibility and any company age limit.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('microsoft-for-startups', (select id from public.organizations where name = 'Microsoft' limit 1), 'program', 'Microsoft for Startups', 'Azure credits for early-stage software startups that unlock in stages, up to USD 150,000 in total, starting with up to USD 5,000 after business verification.', true,
    'https://www.microsoft.com/en-us/startups', null, 'account', 'rolling', null, null, null,
    true, 5000, 150000, 'USD', 'Cloud credits, not cash.', 'credits', 'unknown', 'remote',
    '{}'::text[], '{global}'::text[], '{idea,pre_seed,seed}'::public.startup_stage[], '{saas}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.microsoft.com/en-us/startups', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Aimed at early-stage startups building software products', 'designed for early-stage startups building software products', false, 0)
) as r(t, qt, h, p);

-- Emergent Ventures (incl. Africa & Caribbean tranche)  |  TO CHECK: Confirm that applications are rolling (the official page gives no deadline) and whether for-profit startup projects are funded; grant amounts are not published.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('emergent-ventures-incl-africa-caribbean-tranche', (select id from public.organizations where name = 'Mercatus Center at George Mason University' limit 1), 'grant', 'Emergent Ventures (incl. Africa & Caribbean tranche)', 'Emergent Ventures gives fellowships and grants to people anywhere in the world working on highly scalable ''zero to one'' ideas. It has a dedicated tranche for Africa and the Caribbean, and does not publish award amounts.', true,
    'https://www.mercatus.org/emergent-ventures', 'https://mercatus.tfaforms.net/5099527', 'form', 'rolling', null, null, null,
    true, null, null, null, 'Award sizes not published on the official page', 'grant', 'unknown', 'remote',
    '{}'::text[], '{global,africa}'::text[], '{idea,pre_seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.mercatus.org/emergent-ventures', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Applicant must be at least 13 years old', 'Applicants must be at least 13 years old.', true, 0),
  ('Application must not be written with AI (proofreading only)', 'Emergent Ventures no longer accepts AI-written applications.', true, 1)
) as r(t, qt, h, p);

-- Fund for Innovation in Development (FID) – year-round call for projects  |  TO CHECK: Confirm that for-profit startups are eligible (pages say 'all types of organisations' but list NGOs, public bodies and universities as examples), and get grant amounts per stage. A Q&A session is scheduled for 20 January 2027.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('fund-for-innovation-in-development-fid-year-round-call-for-projects', (select id from public.organizations where name = 'Fund for Innovation in Development (FID)' limit 1), 'grant', 'Fund for Innovation in Development (FID) – year-round call for projects', 'FID, hosted by the French development agency AFD, gives grants to organisations testing, evaluating or scaling innovations against poverty and inequality in low- and middle-income countries. Its call is open all year, with funding in stages that match a project''s maturity.', true,
    'https://fundinnovation.dev/en/launch-project', 'https://fundinnovation.wiin.io/en/', 'account', 'rolling', null, null, null,
    true, null, null, 'EUR', 'Seven grant stages; amounts not stated on the official pages fetched. Preparation grants are being overhauled, next window 2027.', 'grant', 'no', 'remote',
    '{}'::text[], '{global,africa}'::text[], '{idea,pre_seed,seed,series_a}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://fundinnovation.dev/en/launch-project', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Must apply as a legally constituted organisation, not as an individual', 'Applications from individuals (natural persons) are not accepted.', true, 0),
  ('Project must be in an OECD-DAC low/middle-income country (Ghana qualifies; Burkina Faso, Mali, Niger excluded)', null, true, 1),
  ('Any type of organisation may apply, alone or in a consortium', 'All types of organizations and collectives may apply, independently or within a consortium.', false, 2)
) as r(t, qt, h, p);

-- Open Technology Fund – Internet Freedom Fund  |  TO CHECK: OTF is funded by the US government; confirm the fund is currently making new awards given 2025–26 US funding changes. Confirm the project fits OTF's internet-freedom focus.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('open-technology-fund-internet-freedom-fund', (select id from public.organizations where name = 'Open Technology Fund' limit 1), 'grant', 'Open Technology Fund – Internet Freedom Fund', 'The Internet Freedom Fund backs technology and projects that advance internet freedom, with awards from USD 10,000 to USD 900,000 for up to 24 months. Individuals and both for-profit and nonprofit organisations can submit a concept note at any time.', true,
    'https://www.opentech.fund/funds/internet-freedom-fund/', 'https://apply.opentech.fund/internet-freedom-fund-concept-note/', 'form', 'rolling', null, null, null,
    true, 10000, 900000, 'USD', 'Ideal requests USD 50,000–200,000 for 6–12 months', 'grant', 'unknown', 'remote',
    '{}'::text[], '{global}'::text[], '{idea,pre_seed,seed,series_a}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.opentech.fund/funds/internet-freedom-fund/', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Open to individuals 18+ or for-profit/nonprofit organisations', 'Individuals ages 18+ or organizations (for-profit or nonprofit)', true, 0),
  ('Work must advance internet freedom (e.g. censorship circumvention, privacy, digital security)', null, true, 1),
  ('Not available in US-sanctioned (OFAC) countries; Ghana is not one', null, true, 2),
  ('Two-stage process: concept note, then full proposal', null, false, 3)
) as r(t, qt, h, p);

-- MASLOC Small / Project Loans  |  TO CHECK: Call or visit MASLOC (29 Third Circular Road, Cantonments, Accra; +233 302 782527) to confirm loans are being disbursed now, plus amounts, interest rate, collateral and whether an online application exists.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('masloc-small-project-loans', (select id from public.organizations where name = 'Microfinance and Small Loans Centre (MASLOC)' limit 1), 'loan', 'MASLOC Small / Project Loans', 'MASLOC is a Ghana government agency that lends to individuals, companies and groups running or starting viable businesses. Its products include group microcredit, small/project loans, and vehicle and equipment hire purchase, applied for through its regional offices.', true,
    'https://masloc.gov.gh/services.html', null, 'offline', 'rolling', null, null, null,
    true, null, null, 'GHS', 'Loan amounts and interest rates not published; contact a MASLOC regional office', 'loan', 'unknown', 'in_person',
    '{GH}'::text[], '{west_africa}'::text[], '{idea,pre_seed,seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://masloc.gov.gh/services.html', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Applicant may be an individual, company or group/cooperative aged 18–65', 'individuals, corporate entities, or groups, associations or cooperatives', true, 0),
  ('Must have an ongoing venture or a viable start-up able to create jobs; existing businesses favoured', null, true, 1),
  ('Group microcredit requires a group of 5–25 members', 'only applicants that have organized themselves into groups, associations or cooperatives are eligible.', false, 2),
  ('Full criteria are held at regional offices', 'The full range of eligibility criteria is available at any of our regional offices.', false, 3)
) as r(t, qt, h, p);

-- Root Capital Agricultural Business Loans  |  TO CHECK: The two official pages disagree on minimum operating history (1 year vs 3 years); confirm with Root Capital. Confirm current loan sizes and terms for Ghana.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('root-capital-agricultural-business-loans', (select id from public.organizations where name = 'Root Capital' limit 1), 'loan', 'Root Capital Agricultural Business Loans', 'Root Capital lends to agricultural businesses and producer organisations in its lending countries, which include Ghana, and pairs loans with advisory services. Businesses fill in an online inquiry form to check eligibility, and decisions generally take 4 to 8 weeks after a complete application.', true,
    'https://rootcapital.org/how-to-apply-for-a-loan/', 'https://rootcapital.org/for-clients/apply-for-services/', 'form', 'rolling', null, null, null,
    true, null, null, 'USD', 'Form offers request bands from up to USD 50,000 to above USD 2 million; no formal min/max stated', 'loan', 'unknown', 'hybrid',
    '{}'::text[], '{africa,west_africa}'::text[], '{seed,series_a,series_b_plus}'::public.startup_stage[], '{agritech}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://rootcapital.org/how-to-apply-for-a-loan/', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Agricultural business, cooperative or grower organisation legally established in a Root Capital lending country (Ghana is listed)', null, true, 0),
  ('Minimum annual revenue of USD 100,000', null, true, 1),
  ('Operating history: how-to page says at least 1 year, application form says at least 3 years', null, true, 2),
  ('Strong relationships with established buyers, plus 3 years of financial statements', null, true, 3)
) as r(t, qt, h, p);

-- Ghana EXIM Bank (GEXIM) SME Banking Facilities  |  TO CHECK: Read the SME brochure or call GEXIM (0302-234668) for loan sizes, rates, collateral and whether non-exporting startups qualify.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('ghana-exim-bank-gexim-sme-banking-facilities', (select id from public.organizations where name = 'Ghana Export-Import Bank (GEXIM)' limit 1), 'loan', 'Ghana EXIM Bank (GEXIM) SME Banking Facilities', 'Ghana EXIM Bank''s SME Banking Department offers financing to help Ghanaian SMEs grow, with a focus on export-led growth, plus guarantees for SMEs that lack collateral. SMEs can request a loan, credit or guarantee through an online facility form.', true,
    'https://ghanaeximbank.com/products/', 'https://ghanaeximbank.com/apply-for-facility/', 'form', 'rolling', null, null, null,
    true, null, null, 'GHS', 'Amounts and rates not published on the products page; see SME brochure (ghanaeximbank.com/wp-content/uploads/2024/09/SME-Brochure.pdf)', 'loan', 'unknown', 'hybrid',
    '{GH}'::text[], '{west_africa}'::text[], '{seed,series_a,series_b_plus}'::public.startup_stage[], '{agritech,manufacturing}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://ghanaeximbank.com/products/', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Must be a Ghanaian small or medium-sized enterprise', 'Products offered by the SME Banking Department are tailored to support the growth and expansion of Small and Medium-sized Enterprises (SMEs).', true, 0),
  ('Focus on export-led growth and the export value chain', 'These products aim to promote export-led growth and the overall development of SMEs in Ghana.', false, 1),
  ('Guarantees cover SMEs in agriculture, export, services, manufacturing and construction that lack collateral', null, false, 2)
) as r(t, qt, h, p);

-- Y Combinator – Spring 2027 Batch  |  TO CHECK: Deadline is the on-time deadline (8pm PT, 22 Feb 2027); later applications are considered without guaranteed timing. Stages are inferred, not stated; the no-fee status is because no fee is mentioned, not an explicit statement.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('y-combinator-spring-2027-batch', (select id from public.organizations where name = 'Y Combinator' limit 1), 'accelerator', 'Y Combinator – Spring 2027 Batch', 'Y Combinator runs a three-month, in-person startup batch in San Francisco, and the Spring 2027 batch is open to startups anywhere in the world. Accepted companies get YC''s standard investment of USD 500,000 plus help with visas and incorporation.', true,
    'https://www.ycombinator.com/apply', 'https://www.ycombinator.com/apply', 'account', 'open', null, ('2027-02-22 20:00'::timestamp at time zone 'America/Los_Angeles'), 'America/Los_Angeles',
    false, 500000, 500000, 'USD', 'USD 125,000 for a fixed 7% (post-money SAFE) + USD 375,000 on an uncapped MFN SAFE', 'equity_investment', 'no', 'in_person',
    '{}'::text[], '{global}'::text[], '{idea,pre_seed,seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.ycombinator.com/apply', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Open to startups from any country', 'any startup, anywhere in the world', false, 0),
  ('Non-US companies must set up a parent company in the US, Canada, Singapore or Cayman Islands if accepted', null, true, 1),
  ('Must attend the batch in person in San Francisco (March–June 2027)', null, true, 2)
) as r(t, qt, h, p);

-- Antler Nigeria Residency (Lagos) – March 2027 cohort  |  TO CHECK: The page gives a 1 March 2027 start date but no closing date or open/rolling status, so check that applications for this cohort are still being taken. Antler's HQ country (SG) is not stated on the fetched page; it is general knowledge.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('antler-nigeria-residency-lagos-march-2027-cohort', (select id from public.organizations where name = 'Antler' limit 1), 'accelerator', 'Antler Nigeria Residency (Lagos) – March 2027 cohort', 'Antler runs an eight-week in-person founder residency in Lagos for people from across Africa, with the next cohort starting on 1 March 2027. Selected teams can get up to USD 250,000 in pre-seed funding: USD 100,000 for 10% equity up front, plus USD 150,000 committed to their next VC-led round.', true,
    'https://africa.antler.co/nigeria', 'https://www.antler.co/pitch', 'form', 'upcoming', null, null, null,
    false, 100000, 250000, 'USD', 'USD 100,000 for 10% equity + USD 150,000 pre-committed to the next VC-led round; USD 850k+ in tech credits', 'equity_investment', 'unknown', 'in_person',
    '{}'::text[], '{africa}'::text[], '{idea,pre_seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://africa.antler.co/nigeria', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Must relocate to Lagos for the full 8 weeks', 'open to founders across Africa who are ready to relocate to Lagos and build here', true, 0),
  ('Individuals or teams can apply', null, false, 1)
) as r(t, qt, h, p);

-- Accelerate Africa Accelerator – 2027 cohorts  |  TO CHECK: The page lists rolling applications but also an 8-week campaign per cohort, with no exact deadline for the March 2027 cohort. Investment, equity and fees are not stated. The org country is unknown.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('accelerate-africa-accelerator-2027-cohorts', (select id from public.organizations where name = 'Accelerate Africa (part of Itana)' limit 1), 'accelerator', 'Accelerate Africa Accelerator – 2027 cohorts', 'Accelerate Africa runs a roughly 12-week accelerator for very early-stage founders building for Africa, with an in-person welcome week, a virtual programme and a Demo Day. The 2027 cohorts run from 7 March to 29 May and from 5 September to 21 November.', true,
    'https://acceler8.africa/', 'https://acceler8.africa/', 'form', 'rolling', null, null, null,
    true, null, null, null, null, 'unknown', 'unknown', 'hybrid',
    '{}'::text[], '{africa}'::text[], '{idea,pre_seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://acceler8.africa/', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Building for Africa with global ambitions', 'Building for Africa with global ambitions', false, 0),
  ('Applications close 8 weeks after each cohort campaign opens', null, true, 1)
) as r(t, qt, h, p);

-- Madica Pre-Seed Investment Program  |  TO CHECK: The apply form is live, but the page does not say whether intake is open or rolling, and the investment instrument isn't confirmed. Ghana is not named, so confirm eligibility with hello@madica.vc. The 'equity_investment' kind is inferred.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('madica-pre-seed-investment-program', (select id from public.organizations where name = 'Madica' limit 1), 'accelerator', 'Madica Pre-Seed Investment Program', 'Madica is an 18-month investment and support programme for pre-seed startups made in Africa, with tailored mentorship and coaching instead of a fixed cohort. Each company can receive up to USD 200,000.', true,
    'https://www.madica.vc/', 'https://www.madica.vc/apply', 'form', 'unknown', null, null, null,
    false, null, 200000, 'USD', 'Up to USD 200,000; instrument and terms not stated on page', 'equity_investment', 'unknown', 'unknown',
    '{}'::text[], '{africa}'::text[], '{pre_seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.madica.vc/', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Venture must be made in Africa', 'seek ventures that are made in Africa', true, 0),
  ('Should have an MVP, ideally paying customers, and little or no institutional funding', null, false, 1),
  ('Founders should be local and full-time', null, false, 2)
) as r(t, qt, h, p);

-- Hult Prize 2026–27 Competition  |  TO CHECK: The official register page shows the form but no deadline; a Hult FAQ (Notion) reportedly says 28 Feb 2027 11:59 PM GMT, but it couldn't be loaded. Confirm the deadline and that registration is open. The format is inferred from the multi-round structure.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('hult-prize-2026-27-competition', (select id from public.organizations where name = 'Hult Prize Foundation' limit 1), 'competition', 'Hult Prize 2026–27 Competition', 'The Hult Prize is a global startup competition for university student teams pitching for-profit businesses that support the UN Sustainable Development Goals. One finalist wins USD 1 million in seed funding, and the Foundation typically takes about 10% equity.', true,
    'https://www.hultprize.org/how-it-works', 'https://www.hultprize.org/register', 'form', 'open', null, null, null,
    false, 1000000, 1000000, 'USD', 'USD 1M seed funding to the winner; Foundation typically takes ~10% equity', 'equity_investment', 'unknown', 'hybrid',
    '{}'::text[], '{global}'::text[], '{idea,pre_seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.hultprize.org/how-it-works', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Teams of 2–4 students enrolled in a degree-granting programme', null, true, 0),
  ('All members at least 18 by 28 February 2027', 'by February 28th, 2027', true, 1),
  ('Business must be for-profit and support at least one UN SDG', null, true, 2),
  ('Apply via a campus competition if your university hosts one, otherwise via the Open Application', null, false, 3)
) as r(t, qt, h, p);

-- Africa AiPreneur Prize 2027  |  TO CHECK: The only official source that loaded was the organiser's application form (Jotform); aiscafrica.org did not render. The page gives the deadline as 'Kigali time (GMT+2)', mapped to Africa/Kigali. Stages are inferred from the traction requirement.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('africa-aipreneur-prize-2027', (select id from public.organizations where name = 'Cassava Technologies & AI Skills and Compute Africa (AISCA)' limit 1), 'prize', 'Africa AiPreneur Prize 2027', 'The Africa AiPreneur Prize rewards African AI startups, with a USD 900,000 pool of cash, compute and Cassava tokens shared among ten finalists. The winner gets USD 200,000 in cash plus USD 100,000 in compute, and finalists pitch in Kigali in March 2027.', true,
    'https://form.jotform.com/263364313886060', 'https://form.jotform.com/263364313886060', 'form', 'open', null, ('2027-01-22 23:59'::timestamp at time zone 'Africa/Kigali'), 'Africa/Kigali',
    false, null, 300000, 'USD', 'Winner: USD 200,000 cash + USD 100,000 compute; total pool USD 900,000 incl. tokens', 'mixed', 'unknown', 'hybrid',
    '{}'::text[], '{africa}'::text[], '{pre_seed,seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://form.jotform.com/263364313886060', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Company must be legally registered in an African country', 'The AiPreneur Prize is open only to companies legally registered in an African country.', true, 0),
  ('AI must be central to the product', null, true, 1),
  ('Must have live traction', null, true, 2)
) as r(t, qt, h, p);

-- AfricaTech Prize 2027 (VivaTech × RFI × France 24)  |  TO CHECK: The source is co-organiser France 24's announcement; the VivaTech site couldn't be fetched. The deadline has no time of day or time zone (stored as a date only). Travel support for finalists appears only in aggregators, so it was left out. Stages are inferred from the over-USD-100k raised rule. The page gives the date only; the time shown is end of day.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('africatech-prize-2027-vivatech-rfi-france-24', (select id from public.organizations where name = 'VivaTech with RFI and France 24' limit 1), 'prize', 'AfricaTech Prize 2027 (VivaTech × RFI × France 24)', 'The AfricaTech Prize picks African startups to pitch on stage at VivaTech in Paris in June 2027, with the winner announced on 18 June 2027. The draw is international visibility; no cash prize is stated.', true,
    'https://www.france24.com/en/africa/20261212-africatech-prize-a-new-era-for-african-innovation', 'https://contesthub.vivatech.com/t/n9wnj53t', 'form', 'open', null, ('2027-02-10 23:59'::timestamp at time zone 'UTC'), null,
    false, null, null, null, 'Visibility and a pitch slot at VivaTech Paris; no cash prize stated', 'in_kind', 'unknown', 'hybrid',
    '{}'::text[], '{africa}'::text[], '{seed,series_a}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.france24.com/en/africa/20261212-africatech-prize-a-new-era-for-african-innovation', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Founded in 2017 or later and headquartered in an African country', 'headquartered in an African country', true, 0),
  ('Fewer than 100 employees', 'fewer than 100 employees', true, 1),
  ('Raised more than USD 100,000', 'raised more than $100,000 (US dollars)', true, 2),
  ('Markets, or plans to market, in at least one African market', null, true, 3)
) as r(t, qt, h, p);

-- Echoing Green Fellowship (via Talent Platform, first intake)  |  TO CHECK: Joining the Talent Platform is not a Fellowship application; 23:59 is assumed because the page gives no time or timezone for the 31 March 2027 cutoff. The USD 100,000 figure is from https://echoinggreen.org/fellowship/, not the Talent Platform page.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('echoing-green-fellowship-via-talent-platform-first-intake', (select id from public.organizations where name = 'Echoing Green' limit 1), 'fellowship', 'Echoing Green Fellowship (via Talent Platform, first intake)', 'Echoing Green backs early-stage social entrepreneurs worldwide; entry to its Fellowship now starts by requesting to join its free Talent Platform, from which members are later invited to apply. The Fellowship includes a stipend of USD 100,000 over 18 months (recoverable grants for for-profits).', true,
    'https://echoinggreen.org/fellowship/talent-platform/', 'https://eg1.my.site.com/forms/submit?formId=701Jw00001E16PNIAZ', 'form', 'open', null, ('2027-03-31 23:59'::timestamp at time zone 'UTC'), null,
    false, 100000, 100000, 'USD', 'Stipend over 18 months for Fellows only; joining the Talent Platform itself gives no money. For-profits receive recoverable grants.', 'grant', 'no', 'unknown',
    '{}'::text[], '{global}'::text[], '{idea,pre_seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://echoinggreen.org/fellowship/talent-platform/', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Open to social entrepreneurs of any nationality, in any country', 'We welcome social entrepreneurs of any nationality, working in any country.', true, 0),
  ('Work must already be started, though it can be unproven and unfunded', 'We back unproven, unfunded, and unfinished work, but not unstarted work.', true, 1),
  ('Must request to join the Talent Platform by 31 March 2027 for the first intake', 'Request to join the Talent Platform by March 31, 2027 to be included in this first submission period.', true, 2)
) as r(t, qt, h, p);

-- Westerwelle Young Founders Programme  |  TO CHECK: The page only says 'Applications will be open in January' with no year or dates; confirm the 2027 call, age limit and apply link. Africa eligibility comes from the foundation's programmes page, which lists 'Latin America, Africa, and Asia'.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('westerwelle-young-founders-programme', (select id from public.organizations where name = 'Westerwelle Foundation' limit 1), 'fellowship', 'Westerwelle Young Founders Programme', 'A six-month fellowship for 50 young founders from emerging markets, including Africa, combining remote mentoring, peer learning and investor introductions with a 5-day conference in Berlin. The Berlin conference is fully funded for the top 10 participants.', true,
    'https://westerwelle-foundation.com/programmes/young-founders-program/', null, 'unknown', 'upcoming', null, null, null,
    false, null, null, null, 'Berlin conference fully funded for top 10 participants only.', 'in_kind', 'unknown', 'hybrid',
    '{}'::text[], '{global}'::text[], '{}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://westerwelle-foundation.com/programmes/young-founders-program/', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Young founder from an emerging market', '50 young founders from emerging markets', true, 0)
) as r(t, qt, h, p);

-- Halcyon Open Application (accelerator/fellowship programmes)  |  TO CHECK: Aggregators say the Africa Innovation in Agriculture and Food Security 2027 cohort closed on 23 Oct 2026, so this is only the rolling eligibility form for future windows. Confirm which programmes are currently taking applications, the stipend amounts, and that the open-application form works.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('halcyon-open-application-accelerator-fellowship-programmes', (select id from public.organizations where name = 'Halcyon' limit 1), 'program', 'Halcyon Open Application (accelerator/fellowship programmes)', 'Halcyon runs hybrid fellowship-style accelerators for early-stage impact founders, with stipends and in-person residencies, and accepts a year-round eligibility form that feeds its programme windows. Its Africa agriculture and food security programme includes a residency in Accra.', true,
    'https://halcyonaccelerator.org/applicants/', 'https://halcyon.acceleratorapp.co/apply/program/halcyon-open-application', 'form', 'rolling', null, null, null,
    true, null, null, null, 'Stipends paid at several points; amount not stated on the applicants page.', 'unknown', 'unknown', 'hybrid',
    '{}'::text[], '{global,africa}'::text[], '{pre_seed,seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://halcyonaccelerator.org/applicants/', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Eligibility by location varies per programme', 'Many of Halcyon''s programs are open to global candidates and/or are based in specific regions outside the United States.', false, 0)
) as r(t, qt, h, p);

-- Ventures Platform – pitch for investment  |  TO CHECK: Stage and cheque size are not stated on the homepage; confirm them and that the Typeform is still active.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('ventures-platform-pitch-for-investment', (select id from public.organizations where name = 'Ventures Platform' limit 1), 'investor', 'Ventures Platform – pitch for investment', 'Ventures Platform is a pan-African venture fund that takes startup applications through an online form on its website. It invests in companies tackling non-consumption and infrastructure gaps in Africa.', true,
    'https://www.venturesplatform.com', 'https://it1j673lesy.typeform.com/to/piDzHmqS', 'form', 'rolling', null, null, null,
    true, null, null, null, null, 'equity_investment', 'unknown', 'unknown',
    '{}'::text[], '{africa}'::text[], '{}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.venturesplatform.com', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Company solving non-consumption or infrastructure gaps in Africa', 'We invest in companies that solve for non-consumption, plug infrastructural gaps and democratise prosperity in Africa', false, 0)
) as r(t, qt, h, p);

-- TLcom Capital – pitch us  |  TO CHECK: Ticket size is not on the homepage; confirm the pitch form works. Org country is left null because it wasn't checked.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('tlcom-capital-pitch-us', (select id from public.organizations where name = 'TLcom Capital' limit 1), 'investor', 'TLcom Capital – pitch us', 'TLcom Capital is an Africa-focused venture capital firm that takes inbound pitches through a form on its website. It invests from seed through growth stage.', true,
    'https://tlcomcapital.com', 'https://eu-dealflow.edda.co/form/form-widget/embed/GYSJwusysUSDIQCbQE1y/t_lcom', 'form', 'rolling', null, null, null,
    true, null, null, null, null, 'equity_investment', 'unknown', 'unknown',
    '{}'::text[], '{africa}'::text[], '{seed,series_a,series_b_plus}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://tlcomcapital.com', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('African startup, seed to growth stage', 'From early conviction at seed to potential at growth', false, 0)
) as r(t, qt, h, p);

-- Launch Africa Ventures – pitch  |  TO CHECK: Ticket size is not stated; check the pitch form's own criteria and that the fund is still deploying.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('launch-africa-ventures-pitch', (select id from public.organizations where name = 'Launch Africa Ventures' limit 1), 'investor', 'Launch Africa Ventures – pitch', 'Launch Africa is a pan-African VC fund investing at seed and pre-Series A, and it takes pitches through a form on its website. It has invested in startups across 22 African countries.', true,
    'https://launchafrica.vc', 'https://v7ssvh9rrnd.typeform.com/to/pjBZX4SM', 'form', 'rolling', null, null, null,
    true, null, null, null, null, 'equity_investment', 'unknown', 'unknown',
    '{}'::text[], '{africa}'::text[], '{seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://launchafrica.vc', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Seed or pre-Series A stage', 'solving the significant funding gap in the Seed and pre-Series A investment landscape', false, 0)
) as r(t, qt, h, p);

-- Microtraction – pre-seed funding application  |  TO CHECK: Equity terms are not stated; confirm the Typeform is live and whether applications are rolling or batched.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('microtraction-pre-seed-funding-application', (select id from public.organizations where name = 'Microtraction' limit 1), 'investor', 'Microtraction – pre-seed funding application', 'Microtraction gives pre-seed funding of USD 100,000 to African tech startups with technical founders at the earliest stage. Founders apply through an online form.', true,
    'https://www.microtraction.com', 'https://microtraction.typeform.com/to/XxhWNJ', 'form', 'rolling', null, null, null,
    true, 100000, 100000, 'USD', 'Investment terms not stated on the page.', 'equity_investment', 'unknown', 'unknown',
    '{}'::text[], '{africa}'::text[], '{idea,pre_seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://www.microtraction.com', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('African tech startup', 'Pre-seed funding for African technology entrepreneurs', true, 0),
  ('Technical founders at the earliest stage', 'with technical founders at the earliest stage of their venture.', true, 1)
) as r(t, qt, h, p);

-- Ingressive Capital – apply for investment  |  TO CHECK: The application page lists criteria, but no form fields were visible when fetched; confirm the form loads and accepts submissions, and that the fund is still deploying.
with opp as (
  insert into public.opportunities (slug, organization_id, type, title, summary, summary_is_ai, official_url, apply_url, apply_path,
    window_status, opens_at, deadline, deadline_tz, is_rolling, amount_min, amount_max, currency, amount_note, amount_kind, fee, format,
    eligible_country_iso2, eligible_region_codes, stages, sector_slugs, visibility)
  values ('ingressive-capital-apply-for-investment', (select id from public.organizations where name = 'Ingressive Capital' limit 1), 'investor', 'Ingressive Capital – apply for investment', 'Ingressive Capital invests up to USD 500,000 in pre-seed and seed African tech startups, targeting about 10% ownership. It focuses on Sub-Saharan and North Africa and lists Ghana among its markets.', true,
    'https://ingressivecapital.com', 'https://ingressivecapital.com/application/', 'form', 'rolling', null, null, null,
    true, null, 500000, 'USD', 'Targets 10% ownership.', 'equity_investment', 'unknown', 'unknown',
    '{}'::text[], '{africa}'::text[], '{pre_seed,seed}'::public.startup_stage[], '{}'::text[], 'hidden')
  on conflict (slug) do nothing
  returning id
), src as (
  insert into public.opportunity_sources (opportunity_id, url, is_primary) select id, 'https://ingressivecapital.com', true from opp
)
insert into public.eligibility_requirements (opportunity_id, kind, value, quote, is_hard, position)
select opp.id, 'other', to_jsonb(r.t), r.qt, r.h, r.p from opp, (values
  ('Pre-seed or seed African tech startup', 'We target 10% ownership & invest up to $500k in pre-seed and seed-stage African tech.', true, 0),
  ('Launched, with early traction', 'You have launched your startup, and have initial traction in core metrics', true, 1),
  ('At least one technical founder', 'At least one founder is technical', true, 2),
  ('Founders have known each other at least 6 months', 'Founders have known each other for 6 months or more', false, 3)
) as r(t, qt, h, p);

commit;
