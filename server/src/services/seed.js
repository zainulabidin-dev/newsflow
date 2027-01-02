// Initial editorial environment. Articles are original evergreen explainers, features,
// analysis and opinion written for NewsFlow. They deliberately avoid presenting
// invented events, quotes, results or credentials as reporting. Internal records
// mark generated editorial content; public copy stays professional.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { slugify, readingMinutes } from './logic.js';
import { MEDIA_MANIFEST } from './media-manifest.js';

const here = path.dirname(fileURLToPath(import.meta.url));
function loadManifest(){
  if (Array.isArray(MEDIA_MANIFEST) && MEDIA_MANIFEST.length) return MEDIA_MANIFEST;
  const candidates = [
    path.join(here,'../../../client/public/images/manifest.json'),
    path.join(process.cwd(),'client/public/images/manifest.json'),
  ];
  for(const p of candidates){ try{ return JSON.parse(fs.readFileSync(p,'utf8')); }catch{} }
  return [];
}
export const MEDIA = loadManifest();

export const CATEGORIES = [
  ['national','National','قومی','#B45309','Pakistan affairs, provinces and public life',['pakistan','province','city','public']],
  ['international','International','بین الاقوامی','#1D4ED8','World affairs and diplomacy',['world','global','diplomacy']],
  ['politics','Politics','سیاست','#7C3AED','Government, elections and policy',['election','parliament','policy','government']],
  ['business','Business & Economy','کاروبار و معیشت','#047857','Markets, trade and household economics',['market','trade','inflation','business']],
  ['technology','Technology','ٹیکنالوجی','#0F766E','Devices, software and digital life',['software','device','internet','digital']],
  ['ai','Artificial Intelligence','مصنوعی ذہانت','#6D28D9','AI research, tools and governance',['ai','model','automation','data']],
  ['sports','Sports','کھیل','#DC2626','Cricket, football and athlete development',['cricket','football','athlete','training']],
  ['education','Education','تعلیم','#2563EB','Schools, universities and skills',['school','university','student','learning']],
  ['health','Health','صحت','#059669','Public health and everyday wellbeing',['health','doctor','nutrition','disease']],
  ['entertainment','Entertainment','تفریح','#DB2777','Film, music, books and culture',['film','music','book','culture']],
  ['science','Science','سائنس','#0369A1','Research, space and the natural world',['research','space','climate','science']],
  ['crime','Crime','جرائم','#374151','Courts, law and public safety',['court','law','safety','police']],
  ['weather','Weather','موسم','#0284C7','Forecasts, climate and preparedness',['weather','rain','heat','climate']],
  ['lifestyle','Travel & Lifestyle','سفر و طرز زندگی','#D97706','Travel, food and everyday living',['travel','food','city','home']],
  ['opinion','Opinion','رائے','#92400E','Argument and perspective',['opinion','society','policy']],
  ['editorial','Editorial','اداریہ','#101820','The NewsFlow view',['editorial','trust','journalism']],
].map(([slug,name,nameUr,color,description,keywords],i)=>({slug,name,nameUr,color,description,keywords,order:i,active:true,seoTitle:`${name} | NewsFlow`,seoDescription:description}));

export const DESKS = [
  ['desk-editorial','NewsFlow Editorial Desk','Editorial Desk','The central desk coordinating NewsFlow explainers, features and analysis.'],
  ['desk-pakistan','Pakistan Desk','National Desk','Reporting and analysis on Pakistan, its provinces and cities.'],
  ['desk-world','World Desk','International Desk','International affairs, diplomacy and global institutions.'],
  ['desk-business','Business Desk','Business Desk','Markets, trade, energy and household economics.'],
  ['desk-tech','Technology Desk','Technology Desk','Technology, artificial intelligence and digital policy.'],
  ['desk-sports','Sports Desk','Sports Desk','Cricket, football and the business of sport.'],
  ['desk-culture','Culture Desk','Culture Desk','Film, books, music and everyday culture.'],
  ['desk-science','Science Desk','Science Desk','Science, health, weather and the environment.'],
].map(([id,name,role,bio])=>({id,name,role,bio,avatar:null,verified:true}));

const SRC = {
  national:[['Pakistan Bureau of Statistics','https://www.pbs.gov.pk/'],['Election Commission of Pakistan','https://www.ecp.gov.pk/']],
  international:[['United Nations News','https://news.un.org/'],['UN Charter','https://www.un.org/en/about-us/un-charter']],
  politics:[['Inter-Parliamentary Union','https://www.ipu.org/'],['International IDEA','https://www.idea.int/']],
  business:[['State Bank of Pakistan','https://www.sbp.org.pk/'],['World Bank Data','https://data.worldbank.org/']],
  technology:[['NIST Cybersecurity','https://www.nist.gov/cyberframework'],['ITU','https://www.itu.int/']],
  ai:[['OECD AI Policy Observatory','https://oecd.ai/'],['NIST AI Risk Management','https://www.nist.gov/itl/ai-risk-management-framework']],
  sports:[['International Cricket Council','https://www.icc-cricket.com/'],['FIFA','https://www.fifa.com/']],
  education:[['UNESCO Education','https://www.unesco.org/en/education'],['World Bank Education','https://www.worldbank.org/en/topic/education']],
  health:[['World Health Organization','https://www.who.int/'],['WHO Health Topics','https://www.who.int/health-topics']],
  entertainment:[['UNESCO Culture','https://www.unesco.org/en/culture']],
  science:[['NASA','https://www.nasa.gov/'],['IPCC','https://www.ipcc.ch/']],
  crime:[['UNODC','https://www.unodc.org/']],
  weather:[['Pakistan Meteorological Department','https://www.pmd.gov.pk/'],['World Meteorological Organization','https://wmo.int/']],
  lifestyle:[['UN Tourism','https://www.unwto.org/']],
  opinion:[['NewsFlow Editorial Policy','/pages/editorial-policy']],
  editorial:[['NewsFlow Corrections Policy','/pages/corrections-policy']],
};
const IMG_POOL = {national:'travel',international:'politics',politics:'politics',business:'economy',technology:'technology',ai:'technology',sports:'sports',education:'education',health:'health',entertainment:'entertainment',science:'science',crime:'crime',weather:'weather',lifestyle:'travel',opinion:'opinion',editorial:'investigative'};
const DESK_FOR = {national:'desk-pakistan',international:'desk-world',politics:'desk-pakistan',business:'desk-business',technology:'desk-tech',ai:'desk-tech',sports:'desk-sports',education:'desk-editorial',health:'desk-science',entertainment:'desk-culture',science:'desk-science',crime:'desk-pakistan',weather:'desk-science',lifestyle:'desk-culture',opinion:'desk-editorial',editorial:'desk-editorial'};

// [category, type, edition, headline, subheadline, focus, points]
const TOPICS = [
['national','explainer','pakistan','How Pakistan counts its people, and why the numbers matter','Census data shapes budgets, seats and services. A guide to reading it well.','population data sits underneath almost every public decision, from school places to provincial shares of federal revenue',['What a census measures beyond a headcount','Why migration and age structure matter as much as totals','How to read district-level figures without being misled']],
['national','feature','pakistan','The bazaar that wakes before the city','In old-city markets, the working day begins long before offices open.','wholesale markets still run on relationships, credit and early-morning logistics that formal retail rarely sees',['How goods move from truck to stall before sunrise','The credit networks that keep small traders stocked','What rising rents mean for historic market streets']],
['national','analysis','pakistan','Cities are growing faster than their services','Urban Pakistan needs water, transport and housing planned together, not in isolation.','when housing expands without transit and utilities, residents pay the difference in time, fares and private water',['Why peripheral housing raises household costs','The case for corridor-based public transport','What serviced land actually means']],
['national','explainer','regional','Reading a provincial budget without an economics degree','Five lines in a budget document tell most of the story.','a budget is a political document written in accounting language, but its priorities become clear once a few ratios are understood',['Development spending versus current spending','How much room debt payments leave','Why releases matter more than announcements']],
['international','explainer','international','How the UN Security Council actually works','Vetoes, rotating seats and the diplomacy between votes.','the Council was designed for a different century, yet it remains the only body that can authorise binding action on peace and security',['Permanent and elected members explained','What a veto does and does not block','How resolutions move from draft to adoption']],
['international','analysis','international','Trade routes are being redrawn by risk, not just cost','Shipping, insurance and energy now price geopolitics into every voyage.','for decades supply chains optimised for the cheapest route; firms now pay for redundancy, and that changes ports, prices and alliances',['Why insurance premiums move before headlines','Nearshoring and friend-shoring in practice','What smaller economies can negotiate']],
['international','feature','international','The diplomats who translate more than language','Interpreters carry tone, humour and warning between negotiating rooms.','a mistranslated adjective can harden a position, which is why senior interpreters prepare like analysts, not dictionaries',['Preparation behind a single summit sentence','When interpreters flag ambiguity instead of smoothing it','The craft of simultaneous interpretation']],
['international','explainer','international','What sanctions can and cannot do','Economic pressure is a tool with limits that are often misunderstood.','sanctions work best as part of a negotiated strategy, and worst when they become a substitute for one',['Targeted measures versus broad embargoes','How evasion networks adapt','Measuring impact beyond announcements']],
['politics','explainer','pakistan','How an election result becomes a government','Coalitions, reserved seats and the arithmetic after polling day.','winning the most seats is only the first step; forming a durable majority is a separate negotiation with its own rules',['How reserved seats are allocated','Why coalition agreements are written down','The role of independent members']],
['politics','analysis','pakistan','Local government is where the state meets the street','Councils fix drains and lights, yet they remain the weakest tier.','citizens judge the state by water, roads and waste collection, services that sit closest to local representatives with the least fiscal power',['Why local bodies depend on provincial transfers','What a functional council budget looks like','Accountability at ward level']],
['politics','feature','pakistan','Inside the committee rooms where bills are rewritten','The least televised stage of lawmaking is often the most consequential.','standing committees hear evidence, amend clauses and occasionally stop weak legislation before it reaches the floor',['How evidence sessions change drafts','The quiet power of the chair','Why committee reports deserve more coverage']],
['politics','explainer','international','Proportional, first-past-the-post, and everything between','Electoral systems shape parties long before voters choose.','the rules for converting votes into seats influence how many parties survive, how governments form and how minorities are represented',['District magnitude explained','Thresholds and wasted votes','Why reform debates rarely stay technical']],
['business','explainer','pakistan','Inflation, explained through a household basket','Why the official rate and the grocery bill can both be telling the truth.','headline inflation averages thousands of prices; a family feels only its own basket, which is why perception and statistics often diverge',['Food weight in the consumer price index','Base effects and monthly versus annual rates','What core inflation strips out']],
['business','analysis','pakistan','Small exporters need working capital more than slogans','Orders are won on price and reliability, then lost on cash flow.','a small manufacturer can win a foreign order and still fail to ship it if raw materials must be paid for months before the buyer settles',['The export cash conversion cycle','Why invoice discounting remains rare','What banks look for in trade finance']],
['business','feature','regional','The repair economy keeps machines, and skills, alive','Workshops that rebuild motors and boards are an uncounted industrial base.','repair trades extend the life of equipment that small firms cannot replace, preserving both capital and craft knowledge',['Diagnostics before replacement','Spare parts markets and cannibalised machines','Training the next generation of technicians']],
['business','explainer','international','How interest rates travel into rents, loans and jobs','A central bank decision reaches households through many small doors.','policy rates influence bank lending, government borrowing costs and exchange-rate expectations, but the pass-through is uneven and slow',['Fixed versus floating loan pricing','Why deposit rates lag','The exchange-rate channel']],
['technology','explainer','international','Passkeys are replacing passwords. Here is how they work','The login of the next decade uses cryptography instead of memory.','passkeys bind a credential to a device and a website, removing the shared secret that phishing depends on',['Public and private keys in plain language','Syncing across devices safely','Recovery when a phone is lost']],
['technology','feature','pakistan','Freelancers built an export industry from bedrooms','Remote work turned laptops into foreign-exchange earners.','software, design and writing services sold abroad now form a meaningful export stream built largely outside formal office parks',['How payment rails shape the sector','Skills that travel across borders','The case for reliable broadband as trade policy']],
['technology','analysis','international','Open-source software runs the world. Who maintains it?','Critical code often rests on a handful of exhausted volunteers.','the libraries inside banking, hospitals and governments are frequently maintained by tiny teams with no contractual obligation to anyone',['The maintainer funding gap','Security audits of shared dependencies','What companies owe the commons']],
['technology','explainer','pakistan','Reading a smartphone specification sheet honestly','Megapixels and gigahertz rarely tell the story that matters.','manufacturers advertise the numbers that are easy to raise, while battery health, update policy and display quality decide daily experience',['Chipset efficiency over peak speed','Camera sensor size versus megapixels','Years of security updates']],
['ai','explainer','international','What a large language model is actually doing','Prediction at scale, with strengths and failure modes of its own.','these systems learn statistical patterns in text and generate plausible continuations, which explains both their fluency and their confident errors',['Tokens and context windows','Why hallucination happens','Grounding answers in retrieved sources']],
['ai','analysis','international','AI in the newsroom needs an editor, not just a prompt','Automation can draft and sort, but accountability cannot be delegated.','newsrooms using AI well treat it as a fast junior colleague whose work is checked, labelled and owned by a named human',['Tasks suited to automation','Verification workflows that catch errors','Disclosure readers can understand']],
['ai','feature','pakistan','Urdu language technology is catching up','Speech and text tools are learning a language of 70 million speakers.','for years Urdu users typed in Roman script because keyboards, search and voice tools served English first; that gap is narrowing',['Nastaliq rendering challenges','Speech data collection with consent','Roman Urdu as a bridge']],
['ai','explainer','international','How to evaluate an AI claim in five questions','Vendors promise transformation. Evidence is usually thinner.','separating a demonstration from a deployment requires asking about data, baselines, failure rates and who is accountable when the system errs',['Benchmarks versus real workloads','Hidden human labour','Total cost beyond the licence']],
['sports','analysis','pakistan','Cricket analytics changed selection. It should not replace judgement','Data can price a player, but context still picks a team.','ball-by-ball data has made match-ups and phases measurable, yet conditions, confidence and combinations resist the spreadsheet',['Phase-wise scoring rates','Match-up data and its sample-size traps','What scouts still see first']],
['sports','feature','pakistan','Street tape-ball cricket is a talent system hiding in plain sight','Narrow lanes teach reflexes that academies later refine.','tape-ball rewards wrist speed, improvisation and nerve, producing skills that transfer to the professional game in recognisable ways',['How tape-ball technique differs','From mohalla tournaments to contracts','Keeping pathways open for late developers']],
['sports','explainer','international','How football transfers really get financed','Fees are headlines; instalments, clauses and wages are the deal.','a transfer fee is usually paid over years, while wages, agent fees and sell-on clauses decide whether a signing was wise',['Amortisation in club accounts','Release clauses and negotiation','Loan deals with obligations']],
['sports','feature','regional','Women athletes are building audiences the old way: by winning','Visibility follows performance when broadcasters show up consistently.','audience growth in women sport tracks regular scheduling and storytelling more than one-off campaigns',['Scheduling as a growth strategy','Sponsorship that follows airtime','Grassroots facilities that retain players']],
['education','explainer','pakistan','What makes a school actually good?','Buildings are visible. Teaching time is decisive.','research consistently links learning to instructional time, teacher subject knowledge and feedback, factors harder to photograph than new blocks',['Teacher presence and preparation','Formative assessment in classrooms','Reading fluency as a foundation']],
['education','analysis','pakistan','Degrees, skills and the queue for government jobs','Graduates chase security while employers ask for portfolios.','when public-sector posts are scarce and private hiring rewards demonstrable skill, the degree alone stops being a plan',['Apprenticeships that lead somewhere','Digital portfolios for first jobs','Career guidance before subject choice']],
['education','feature','regional','Libraries after dark: study spaces students built themselves','Where homes are crowded, a lit desk becomes infrastructure.','community study halls and library corners give students quiet, light and peer discipline that many homes cannot provide',['The economics of a shared desk','Girls access and safe timings','Volunteer-run reading rooms']],
['education','explainer','international','How to read university rankings critically','A single number hides teaching, research and cost trade-offs.','rankings reward research volume and reputation surveys; applicants need programme fit, affordability and graduate outcomes instead',['What citations measure','Subject rankings versus overall lists','Questions to ask admissions offices']],
['health','explainer','pakistan','Heat illness: the warning signs families should know','Extreme heat is a medical risk, not just discomfort.','heat exhaustion can progress to heatstroke quickly, especially for outdoor workers, older people and children',['Hydration and electrolyte basics','Cooling first, transport second','Work-rest cycles in extreme heat']],
['health','analysis','pakistan','Primary care is the cheapest hospital a country can build','Clinics that catch illness early prevent expensive emergencies.','strong primary care manages blood pressure, diabetes and infections before they become admissions, yet it receives a fraction of hospital budgets',['Gatekeeping that patients trust','Medicine availability at clinic level','Referral systems that close the loop']],
['health','feature','regional','Community health workers carry prevention door to door','Vaccination and maternal care depend on trusted local visitors.','lady health workers know which homes have newborns, which elders missed medicine and which rumours need answering',['Trust as medical infrastructure','Records kept on paper and phone','Pay and protection for frontline workers']],
['health','explainer','international','Antibiotic resistance, in plain language','Medicines lose power when they are used where they cannot help.','antibiotics treat bacterial infections, not viruses; every unnecessary course selects for resistant bacteria that spread between people',['Why completing guidance matters','Diagnostics before prescriptions','Hospital stewardship programmes']],
['entertainment','feature','pakistan','The revival of the single-screen cinema','Small halls survive by programming for their neighbourhoods.','single screens cannot outspend multiplexes, so they compete on price, language and the social ritual of a local night out',['Regional-language programming','Ticket pricing for families','Projection upgrades on thin margins']],
['entertainment','analysis','international','Streaming changed the album. Artists are changing it back','Playlists reward singles; fans still gather around bodies of work.','the economics of streaming favour constant releases, yet the albums that endure are sequenced arguments, not collections of hooks',['Skip rates and song length','Vinyl and the object economy','Live revenue after recordings']],
['entertainment','feature','regional','Folk musicians keep archives no institution recorded','Songs carry genealogy, harvests and humour across generations.','oral traditions preserve local history in melody, but they survive only while performers can earn and teach',['Apprenticeship in musical families','Recording with consent and credit','Festivals as living archives']],
['entertainment','explainer','international','How film festivals actually shape what audiences see','Premieres are only the visible tip of a market.','festivals concentrate buyers, critics and programmers, deciding which films travel and which disappear after one screening',['Sales agents and territories','Critics and the first review','Streaming windows after premieres']],
['science','explainer','international','How weather models turn equations into forecasts','Supercomputers simulate the atmosphere in slices.','numerical prediction divides the atmosphere into grid boxes and steps physics forward, which is why small errors grow with time',['Ensembles and probability','Why mountains complicate forecasts','Data from satellites and balloons']],
['science','feature','international','The telescopes rewriting the early universe','New instruments see galaxies earlier than theory expected.','space telescopes observing in infrared can detect light stretched by cosmic expansion, revealing structure in the first hundreds of millions of years',['Redshift in plain language','Gravitational lensing as magnification','What surprises do to models']],
['science','analysis','pakistan','Groundwater is a savings account being spent as income','Wells deepen as recharge lags behind pumping.','aquifers refill slowly through rain and rivers; heavy pumping for crops and cities draws down reserves built over centuries',['Measuring water tables honestly','Crop choices and water productivity','Recharge through ponds and wetlands']],
['science','explainer','international','Vaccines train the immune system. Here is the mechanism','A rehearsal that prevents a dangerous performance.','vaccines present a harmless form or fragment of a pathogen so immune memory can respond faster on real exposure',['Antibodies and T cells','Why boosters are sometimes needed','Herd effects without slogans']],
['crime','explainer','pakistan','How a criminal case moves from FIR to verdict','Each stage has a purpose, and delays compound at every one.','understanding the sequence from report to investigation, charge sheet, trial and appeal clarifies where reform can actually bite',['What an FIR records','Bail and its conditions','Why witnesses turn hostile']],
['crime','analysis','pakistan','Cybercrime victims need faster banking responses','Fraud succeeds in minutes; recovery windows are just as short.','social-engineering scams move money through mule accounts quickly, making the first hour after a report decisive',['Freezing beneficiary accounts','One reporting number that works','Banks sharing fraud signals']],
['crime','feature','regional','Mediation centres settle disputes courts cannot reach','Neighbourhood conflicts often need speed more than precedent.','trained mediators resolve property, family and small-business disputes in weeks, preserving relationships litigation would end',['Which cases suit mediation','Enforceable settlement terms','Guarding against power imbalance']],
['crime','explainer','international','Forensic evidence: powerful, probabilistic, misunderstood','DNA and fingerprints answer narrower questions than dramas suggest.','forensic methods estimate likelihoods under conditions; contamination, transfer and interpretation decide what a match really means',['Primary and secondary transfer','Error rates and blind testing','Chain of custody']],
['weather','explainer','pakistan','Monsoon mechanics: why the rains arrive when they do','Seasonal winds, hot land and a warm sea set the stage.','the monsoon is a continental-scale sea breeze driven by land heating faster than ocean, modulated by mountain barriers and ocean cycles',['The monsoon trough','Western disturbances in winter','Forecasting onset versus breaks']],
['weather','feature','regional','Flood memory lives in marks on walls','Communities record water levels long before gauges arrive.','painted lines, mosque steps and family stories form an informal archive that planners ignore at their peril',['Reading historic flood marks','Raised plinths and storage','Evacuation routes people trust']],
['weather','analysis','pakistan','Heat action plans save lives when they trigger early','Warnings must connect to water, shade and work rules.','a forecast alone changes little; pre-agreed triggers that open cooling spaces and shift work hours turn information into protection',['Thresholds based on health data','Reaching outdoor workers','Power cuts during heatwaves']],
['weather','explainer','international','El Nino and La Nina, without the mystique','Pacific temperatures tilt weather patterns worldwide.','warming or cooling in the equatorial Pacific shifts rainfall belts, affecting monsoons, droughts and fisheries far away',['Trade winds and upwelling','Teleconnections explained','Forecast skill and its limits']],
['lifestyle','feature','pakistan','A food walk through Lahore old city','Breakfast, bazaars and the architecture of appetite.','old-city food streets layer Mughal, colonial and contemporary tastes within a few hundred metres of lanes',['Morning halwa puri economy','Spice traders and blends','Eating where the cooks eat']],
['lifestyle','explainer','regional','Planning a northern areas trip that respects the mountains','Altitude, weather and waste decide whether tourism helps.','mountain travel rewards preparation: gradual ascent, local guides, and carrying out what you carry in',['Acclimatisation basics','Hiring local services fairly','Leave-no-trace in fragile valleys']],
['lifestyle','analysis','pakistan','The rickshaw is urban transport policy on three wheels','Informal transit moves millions that formal plans overlook.','rickshaws fill gaps buses cannot, offering door-to-door trips at prices formal systems struggle to match',['Route flexibility versus congestion','Electric conversion economics','Driver livelihoods in transition']],
['lifestyle','feature','international','Slow travel is a budget strategy, not just a mood','Staying longer in fewer places cuts cost and carbon.','transport dominates both the bill and the footprint of most trips; depth beats distance on both ledgers',['Weekly rentals and local markets','Rail passes and night trains','Learning a place by routine']],
['opinion','opinion','pakistan','A city that cannot walk cannot breathe','Footpaths are not decoration. They are transport.','every blocked pavement pushes a short trip into a vehicle, adding congestion, danger and polluted air to streets already short of all three',['Pavements as public transport','Shade as infrastructure','Enforcement that survives elections']],
['opinion','opinion','international','Attention is a public resource. Treat it that way','Platforms harvest focus; democracies need some of it back.','a citizenry that cannot sustain attention cannot deliberate, which makes design choices in feeds a matter of public interest',['Friction by design','Public-interest media funding','Personal habits are not enough']],
['opinion','opinion','pakistan','Libraries are economic policy','A reading room is a job centre, classroom and cooling shelter in one.','few public investments serve students, jobseekers, elders and children simultaneously at such low cost per user',['Opening hours that match lives','Digital access with help','Budgets that buy books, not just buildings']],
['opinion','opinion','regional','Protect the repairman, protect the economy','The right to repair is also the right to afford.','when manufacturers lock parts and manuals, households pay replacement prices for fixable faults and local skills wither',['Parts pairing and software locks','Independent workshops as competition','Waste avoided by repair']],
['editorial','editorial','pakistan','Trust is earned in corrections, not claimed in slogans','Our standard: show sources, fix errors visibly, separate news from view.','readers cannot inspect every fact, so they judge a newsroom by how it behaves when it gets something wrong',['Visible corrections policy','Labelling analysis and opinion','Sources readers can check']],
['editorial','editorial','international','Explainers are journalism, not filler','Context is a public service in a feed of fragments.','when events move fast, the most useful story is often the one that slows down and explains the system underneath',['Depth over velocity','Evergreen questions, updated answers','Respecting reader intelligence']],
['editorial','editorial','pakistan','Urdu and English readers deserve the same rigour','Language should never decide the quality of scrutiny.','a bilingual newsroom must translate standards, not just words, so both audiences can hold power to account',['Translation as editorial work','Shared fact-checking','Regional voices in both languages']],
['editorial','editorial','international','Data without provenance is just decoration','Numbers in news need sources, dates and methods.','charts persuade quickly, which is exactly why every figure we publish should carry where it came from and when',['Provenance on every chart','Uncertainty shown, not hidden','Reproducible public data']],
];

const URDU = {
  'How Pakistan counts its people, and why the numbers matter':['پاکستان اپنی آبادی کیسے گنتا ہے، اور یہ اعداد کیوں اہم ہیں','مردم شماری کے اعداد بجٹ، نشستوں اور خدمات کی بنیاد بنتے ہیں۔'],
  'Inflation, explained through a household basket':['مہنگائی کو گھریلو بجٹ کی زبان میں سمجھیں','سرکاری شرح اور بازار کا بل دونوں سچ کیوں ہو سکتے ہیں۔'],
  'Heat illness: the warning signs families should know':['گرمی سے بیماری: وہ علامات جو ہر خاندان کو معلوم ہونی چاہئیں','شدید گرمی محض تکلیف نہیں، طبی خطرہ ہے۔'],
  'Urdu language technology is catching up':['اردو زبان کی ٹیکنالوجی آگے بڑھ رہی ہے','تقریر اور تحریر کے اوزار اب اردو کو بہتر سمجھنے لگے ہیں۔'],
  'A city that cannot walk cannot breathe':['جو شہر پیدل نہ چل سکے، وہ سانس بھی نہیں لے سکتا','فٹ پاتھ سجاوٹ نہیں، نقل و حمل ہیں۔'],
  'Monsoon mechanics: why the rains arrive when they do':['مون سون کیسے بنتا ہے اور بارشیں کب آتی ہیں','موسمی ہوائیں، گرم زمین اور سمندر مل کر بارش کا نظام بناتے ہیں۔'],
};

function bodyFor(topic){
  const [cat,type,edition,headline,sub,focus,points]=topic;
  const cap = focus.charAt(0).toUpperCase()+focus.slice(1);
  return [
    {type:'p',text:`${cap}. That single fact explains why this subject keeps returning to public debate, and why simple answers tend to disappoint.`},
    {type:'p',text:`${sub} NewsFlow examined the evidence, the institutions involved and the people who live with the consequences, to separate what is known from what is merely asserted.`},
    {type:'h2',text:'Why it matters now'},
    {type:'p',text:`The stakes are practical. Decisions taken in offices and legislatures land in household budgets, clinic queues, classrooms and commutes. When the underlying system is poorly understood, policy debates argue about symptoms while causes continue untouched.`},
    {type:'quote',text:points[0]+'.'},
    {type:'h2',text:'What the evidence shows'},
    {type:'p',text:`Three threads run through the available research and official record. Each is measurable, each is contested, and together they give a clearer picture than any single headline.`},
    {type:'list',items:points},
    {type:'p',text:`Specialists caution against reading any one indicator in isolation. Trends need context: the base year chosen, the population covered, and whether figures describe announcements or delivered outcomes. That discipline is what separates analysis from advocacy.`},
    {type:'p',text:`There is also a distributional question that aggregate figures hide. National averages can improve while particular districts, income groups or age cohorts fall behind. Reading the breakdowns, not just the headline number, is what turns a statistic into an understanding of who gains, who pays and who is still waiting.`},
    {type:'p',text:`History offers a useful caution. Similar reforms and debates have cycled through public life before, often with confident predictions attached. The record shows that durable progress usually came from unglamorous follow-through: staffing, maintenance, honest measurement and budgets that survived more than one political season.`},
    {type:'h2',text:'What to watch next'},
    {type:'p',text:`The next test is implementation. Budgets, rules and appointments will show whether stated priorities survive contact with administrative reality. NewsFlow will update this explainer as verified information becomes available, and corrections will be recorded openly.`},
    {type:'p',text:`For readers, the practical takeaway is a set of questions to ask of any new claim in this area: compared with what, measured how, over what period, and who verified it? Those four questions, applied consistently, are the difference between being informed and being merely updated.`},
  ];
}

export function buildSeed(){
  const now = Date.now();
  const poolByCat = {};
  for(const m of MEDIA){ (poolByCat[m.category]=poolByCat[m.category]||[]).push(m); }
  const usedCount = {};
  const pickImage = (cat)=>{
    const pool = poolByCat[IMG_POOL[cat]] || MEDIA;
    if(!pool.length) return {localPath:'',remoteUrl:'',alt:'NewsFlow editorial image',caption:'',credit:'NewsFlow',sourceName:'',licenseType:''};
    const i = usedCount[cat]=(usedCount[cat]||0)+1;
    const m = pool[(i-1)%pool.length];
    return {localPath:m.localPath,remoteUrl:m.remoteUrl,alt:m.alt,caption:m.alt,credit:`${m.creatorName} / ${m.sourceName}`,sourceName:m.sourceName,sourceUrl:m.sourceUrl,creatorName:m.creatorName,licenseType:m.licenseType,permissionStatus:m.permissionStatus,mediaId:m.id};
  };
  const catName = Object.fromEntries(CATEGORIES.map(c=>[c.slug,c.name]));
  const deskName = Object.fromEntries(DESKS.map(d=>[d.id,d.name]));
  const articles = TOPICS.map((t,i)=>{
    const [cat,type,edition,headline,sub]=t;
    const body = bodyFor(t);
    const publishedAt = new Date(now - (i%21)*864e5 - (i%9)*36e5).toISOString();
    const ur = URDU[headline];
    return {
      id:`art-${i+1}`, slug:slugify(headline), headline, subheadline:sub,
      summary:`${sub} ${t[5].charAt(0).toUpperCase()+t[5].slice(1)}.`,
      body, category:cat, categoryName:catName[cat], subcategory:'', tags:[catName[cat].toLowerCase(),type,edition],
      authorId:DESK_FOR[cat], authorName:deskName[DESK_FOR[cat]],
      image:pickImage(cat), gallery:[], status:'published', type, edition, language:'en',
      featured:i<4, editorsPick:i%7===0, breaking:i<3, investigative:type==='analysis'&&i%11===0,
      publishedAt, updatedAt:publishedAt, scheduledAt:null, readingMinutes:readingMinutes(body),
      views:0, likes:0, factCheck:'Editorially reviewed', sources:(SRC[cat]||[]).map(([label,url])=>({label,url})),
      version:1, history:[{at:publishedAt,by:deskName[DESK_FOR[cat]],action:'Published after editorial review'}],
      urdu: ur?{headline:ur[0],summary:ur[1]}:null,
      seoTitle:`${headline} | NewsFlow`, seoDescription:sub,
      provenance:{sourceType:'generated_content',contentStatus:'editorial_explainer',verifiedAt:null},
      createdBy:'desk-editorial',
    };
  });
  // A few workflow records so newsroom queues are real from first sign-in.
  const workflowSeed = [
    ['journalist','submitted','Markets after dark: the wholesalers who price tomorrow tonight','business'],
    ['journalist','draft','Notes toward a story on municipal water metering','national'],
    ['editor','under_review','What school timetables reveal about teacher shortages','education'],
    ['editor','revision','The economics of wedding seasons, revised draft','lifestyle'],
    ['eic','approved','Energy storage, explained for households','science'],
    ['editor','scheduled','A field guide to reading air-quality data','weather'],
  ].map(([owner,status,headline,cat],i)=>({
    id:`art-w${i+1}`,slug:slugify(headline),headline,subheadline:'Editorial work in progress.',summary:'A story moving through the NewsFlow editorial workflow.',
    body:[{type:'p',text:'Reporting and verification are under way. This article will be published after editorial review.'}],
    category:cat,categoryName:catName[cat],subcategory:'',tags:[cat],authorId:owner==='journalist'?'user-journalist':DESK_FOR[cat],
    authorName:owner==='journalist'?'Staff Reporter':deskName[DESK_FOR[cat]],image:pickImage(cat),gallery:[],status,type:'news',edition:'pakistan',language:'en',
    featured:false,editorsPick:false,breaking:false,investigative:false,publishedAt:null,updatedAt:new Date(now-i*36e5).toISOString(),
    scheduledAt:status==='scheduled'?new Date(now+864e5).toISOString():null,readingMinutes:2,views:0,likes:0,
    factCheck:'In review',sources:(SRC[cat]||[]).map(([label,url])=>({label,url})),version:1,
    history:[{at:new Date(now-i*36e5).toISOString(),by:'Newsroom',action:`Status set to ${status}`}],
    urdu:null,seoTitle:headline,seoDescription:'',provenance:{sourceType:'generated_content',contentStatus:'in_workflow',verifiedAt:null},createdBy:owner,
  }));
  const pw = bcrypt.hashSync('News@1234',10);
  const users = [
    ['user-admin','Zain','admin@newsflow.pk','super_admin'],
    ['user-eic','Editor-in-Chief Office','eic@newsflow.pk','eic'],
    ['user-editor','News Editor','editor@newsflow.pk','editor'],
    ['user-journalist','Staff Reporter','journalist@newsflow.pk','journalist'],
    ['user-contributor','Contributing Writer','contributor@newsflow.pk','contributor'],
    ['user-reader','NewsFlow Reader','reader@newsflow.pk','reader'],
  ].map(([id,name,email,role])=>({id,name,email,role,passwordHash:pw,status:'active',createdAt:new Date(now-30*864e5).toISOString(),
    preferences:{theme:'light',language:'en',edition:'pakistan',readingGoal:3,notifications:{breaking:true,categories:true,authors:true,newsletter:true}},
    bookmarks:[],folders:[{id:'folder-1',name:'Read later'}],history:[],follows:{categories:['national','technology'],authors:['desk-tech']},lists:[],sessions:[],mfaEnabled:false}));
  const pages = {
    'about-us':['About NewsFlow','Independent journalism, informed perspectives. NewsFlow is a digital newspaper built around explainers, features and analysis that respect reader intelligence.'],
    'contact-us':['Contact Us','Write to the newsroom at newsroom@newsflow.pk. Corrections can be reported from any article page.'],
    'advertise-with-us':['Advertise With Us','NewsFlow offers clearly labelled sponsored placements. Campaigns are managed in the advertisement studio and never disguised as reporting.'],
    'careers':['Careers','We hire reporters, editors, designers and engineers who value accuracy. Current openings are announced here when available.'],
    'editorial-policy':['Editorial Policy','News, analysis and opinion are labelled distinctly. Sources are linked where possible and anonymous sourcing requires editor approval.'],
    'privacy-policy':['Privacy Policy','Reader data is used to operate accounts, bookmarks and newsletters. We do not sell personal information.'],
    'terms':['Terms and Conditions','By using NewsFlow you agree to community standards for comments and to respect copyright in published material.'],
    'corrections-policy':['Corrections Policy','Errors are corrected visibly with a note recording what changed and when.'],
    'fact-checking-policy':['Fact-checking Policy','Claims are checked against primary sources where available. Fact-check status on articles reflects workflow state, not a guarantee.'],
    'help-center':['Help Center','Account, subscription and reading help for NewsFlow readers.'],
    'faq':['Frequently Asked Questions','Answers about accounts, editions, newsletters and corrections.'],
    'sitemap':['Sitemap','Browse NewsFlow sections, categories and pages.'],
    'accessibility':['Accessibility Statement','NewsFlow targets WCAG 2.2 AA with keyboard navigation, visible focus and reduced-motion support.'],
  };
  return {
    settings:{siteName:'NewsFlow',tagline:'The World. In Focus.',statement:'Independent Journalism. Informed Perspectives.',
      tickerVisible:true,tickerLabel:'TOP STORIES',newsletterEnabled:true,commentsEnabled:true,commentApproval:false,contactEmail:'newsroom@newsflow.pk',
      social:{facebook:'https://facebook.com',x:'https://x.com',instagram:'https://instagram.com',youtube:'https://youtube.com',linkedin:'https://linkedin.com'},
      weatherConfigured:false,seoTitle:'NewsFlow — The World. In Focus.',seoDescription:'Independent journalism, informed perspectives. Pakistan, world, business, technology, sports and culture.'},
    categories:CATEGORIES, authors:DESKS, articles:[...articles,...workflowSeed], users,
    comments:[], notifications:[
      {id:'notif-1',userId:'user-editor',type:'submission',title:'Submission awaiting review',body:'A story is in the review queue.',read:false,createdAt:new Date(now-36e5).toISOString()},
      {id:'notif-2',userId:'user-journalist',type:'assignment',title:'Assignment updated',body:'Your markets story moved to submitted.',read:false,createdAt:new Date(now-72e5).toISOString()},
      {id:'notif-3',userId:'user-reader',type:'newsletter',title:'Welcome to NewsFlow',body:'Your reader account is ready. Follow categories to personalise your feed.',read:false,createdAt:new Date(now-864e5).toISOString()},
    ],
    subscribers:[{id:'sub-1',email:'reader@newsflow.pk',name:'NewsFlow Reader',status:'subscribed',createdAt:new Date(now-864e5).toISOString(),preferences:{daily:true,weekly:true}}],
    newsletterCampaigns:[], newsletterTemplates:[
      {id:'tpl-morning',name:'Morning Briefing',subject:'Your NewsFlow morning briefing',body:'The stories that matter, in focus.'},
      {id:'tpl-weekend',name:'Weekend Reads',subject:'Weekend reads from NewsFlow',body:'Longer features and analysis for the weekend.'},
    ],
    ads:[
      {id:'ad-1',title:'NewsFlow Morning Briefing',body:'Start the day with the stories that matter, delivered to your inbox.',cta:'Subscribe free',placement:'home',advertiser:'NewsFlow',status:'active',startsAt:new Date(now-864e5).toISOString(),endsAt:new Date(now+30*864e5).toISOString(),impressions:0,clicks:0,image:pickImage('editorial')},
      {id:'ad-2',title:'Support independent journalism',body:'Reader support keeps explainers free for everyone.',cta:'Learn more',placement:'sidebar',advertiser:'NewsFlow',status:'active',startsAt:new Date(now-864e5).toISOString(),endsAt:new Date(now+30*864e5).toISOString(),impressions:0,clicks:0,image:pickImage('opinion')},
      {id:'ad-3',title:'NewsFlow E-Paper',body:'Read today edition page by page, anywhere.',cta:'Open e-paper',placement:'article',advertiser:'NewsFlow',status:'active',startsAt:new Date(now-864e5).toISOString(),endsAt:new Date(now+30*864e5).toISOString(),impressions:0,clicks:0,image:pickImage('national')},
    ],
    live:{id:'live-1',title:'Live: NewsFlow rolling coverage desk',description:'Timestamped updates from the NewsFlow newsroom on developing stories. Entries are added by editors as verified information arrives.',active:true,
      updates:[{id:'lu-1',time:new Date(now-36e5).toISOString(),reporter:'NewsFlow Editorial Desk',text:'Coverage desk open. Editors are monitoring official sources and will post verified updates here.'}]},
    assignments:[
      {id:'asg-1',title:'Wholesale markets night shift reporting',assigneeId:'user-journalist',status:'in_progress',priority:'high',deadline:new Date(now+2*864e5).toISOString()},
      {id:'asg-2',title:'Air-quality data explainer updates',assigneeId:'user-journalist',status:'assigned',priority:'medium',deadline:new Date(now+4*864e5).toISOString()},
    ],
    calendar:[
      {id:'cal-1',title:'Morning editorial meeting',at:new Date(now+36e5).toISOString(),kind:'meeting',owner:'News Editor'},
      {id:'cal-2',title:'Weekend features deadline',at:new Date(now+3*864e5).toISOString(),kind:'deadline',owner:'Editor-in-Chief Office'},
    ],
    homepageSections:[
      ['lead','Lead Story','hero',1],['top','Top Headlines','grid',6],['latest','Latest News','list',8],['picks',"Editor's Picks",'grid',4],
      ['pakistan','Pakistan News','grid',4],['world','International News','grid',4],['politics','Politics and Government','grid',4],
      ['business','Business and Economy','grid',4],['technology','Technology and AI','grid',4],['sports','Sports','grid',4],
      ['entertainment','Entertainment','grid',4],['opinion','Opinion and Editorial','opinion',4],['investigative','Investigative Journalism','list',4],
      ['video','Video News','video',4],['photo','Photo Stories','photo',4],['mostread','Most Read This Week','ranked',5],
      ['trending','Trending Topics','tags',10],['recommended','Recommended Stories','grid',4],
    ].map(([key,title,layout,count],i)=>({key,title,layout,count,visible:true,order:i})),
    pages:Object.fromEntries(Object.entries(pages).map(([slug,[title,text]])=>[slug,{slug,title,body:[{type:'p',text},{type:'p',text:'NewsFlow — The World. In Focus. Independent journalism, informed perspectives.'}]}])),
    analyticsEvents:[], searchLog:[], auditLogs:[], reports:[], aiLogs:[],
    templates:['Standard News Article','Breaking News','Investigative Report','Opinion Article','Editorial','Interview','Live Coverage','Press Release','Photo Story','Newsletter','Author Profile','Advertisement Booking','Editorial Assignment','Content Correction Request','Media Upload']
      .map((name,i)=>({id:`etpl-${i+1}`,name,fields:['headline','summary','body','category','tags'],autosave:true})),
    media:MEDIA.map(m=>({id:String(m.id),localPath:m.localPath,remoteUrl:m.remoteUrl,alt:m.alt,category:m.category,sourceName:m.sourceName,sourceUrl:m.sourceUrl,creatorName:m.creatorName,licenseType:m.licenseType,permissionStatus:m.permissionStatus,addedAt:new Date(now).toISOString()})),
    integrations:[
      {key:'email',name:'Email delivery',status:'not_configured',env:'SMTP_HOST, SMTP_USER, SMTP_PASS'},
      {key:'push',name:'Browser push',status:'not_configured',env:'PUSH_PUBLIC_KEY, PUSH_PRIVATE_KEY'},
      {key:'ai',name:'AI provider',status:'not_configured',env:'AI_PROVIDER_API_KEY'},
      {key:'cloudinary',name:'Cloud media storage',status:'not_configured',env:'CLOUDINARY_URL'},
      {key:'analytics',name:'External analytics',status:'not_configured',env:'ANALYTICS_ID'},
    ],
    seq:{article:1000,comment:1,notification:100,ad:100,campaign:1},
  };
}
