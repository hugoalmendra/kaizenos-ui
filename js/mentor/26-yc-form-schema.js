// ─── The YC form, as data ────────────────────────────────────
// Every field Y Combinator actually asks for, in YC's own sections and
// YC's own order, transcribed from the Winter 2027 application and the
// Founder Profile that hangs off it. Two forms, not one: the
// application is about the company, the profile is per founder and YC
// blocks submission until every founder's profile is complete.
//
// `from` is the part that matters to us. It says where KaizenOS gets
// each answer, and it is the honest answer to "do we collect this?":
//
//   session  Kaiso drafts it from what the founder said out loud.
//   intake   The founder typed it before the session; we read it back.
//   ask      Nothing can derive it — a date of birth, an equity split,
//            a GitHub handle. The founder types it, once, here.
//   record   A video. Nothing but a camera produces it.
//
// Keeping the form as data rather than as markup means the coverage
// meter counts against what YC requires rather than against what we
// happen to have built, so a field we have not collected shows up as a
// hole instead of being invisible.
(function ycFormSchema() {
  'use strict';

  function txt(v) { return (v == null ? '' : String(v)).trim(); }

  // ── Reading the intake ───────────────────────────────────────
  // The pre-session intake form writes a draft to localStorage. It
  // already holds a good third of what YC wants, and asking for any of
  // it twice would be the rudest thing this screen could do.
  //
  // With no draft the prototype falls back to the same Founders
  // Unscripted fiction the rest of this page runs on, so the screen
  // shows what coverage looks like rather than forty empty boxes. A
  // real draft always wins; this is never merged into one.
  var DEMO_INTAKE = {
    company_name: 'Founders Unscripted',
    company_url: 'https://foundersunscripted.tv',
    company_category: 'Media · Founder education',
    core_technology: ['Next.js', 'Postgres', 'Mux', 'Whisper', 'Claude'],
    demo_url: 'https://foundersunscripted.tv/episodes',
    progress_stage: 'Twenty-two episodes shipped, two sponsor slots sold a quarter ahead.',
    founder_location: 'Lisbon, Portugal',
    hq_location: 'San Francisco, USA',
    founder_count: 1,
    time_commitment_duration: '14',
    team_fulltime: '2', team_parttime: '3', team_technical: '1',
    has_users: true,
    users_paying: '2 sponsors',
    top_customer: 'Sponsor slot',
    top_customer_amount: '$3,500 per episode',
    engagement_retention: '42K monthly downloads and views, 11.4K on YouTube, 6,800 on the newsletter.',
    is_incorporated: true,
    entity_type: 'LDA',
    jurisdiction: 'Portugal',
    prior_accelerators_flag: false,
    prior_accelerators_detail: '',
    founders: [{
      founder_name: 'Terry Kim',
      founder_email: 'terry@foundersunscripted.tv',
      founder_phone: '+1 415 555 0137',
      linkedin_url: 'https://www.linkedin.com/in/terrykim',
      time_commitment_fulltime: true,
      founder_education: [
        { school: 'University of Washington', degree: 'BA', grad_year: '2009' },
      ],
      founder_employment_history: [
        { employer: 'NexGenT', title: 'Co-founder & CEO', dates: '2016–2024' },
        { employer: 'US Air Force', title: 'Network engineer', dates: '2005–2011' },
      ],
    }],
  };

  function intake() {
    try {
      var raw = localStorage.getItem('kaiso:intake-draft');
      if (!raw) return DEMO_INTAKE;
      var d = JSON.parse(raw);
      var st = d && d.state;
      return st && Object.keys(st).length ? st : DEMO_INTAKE;
    } catch (e) { return DEMO_INTAKE; }
  }

  function founder(n) {
    var f = intake().founders;
    return (Array.isArray(f) && f[n || 0]) || {};
  }

  function yn(v) { return v === true ? 'Yes' : v === false ? 'No' : ''; }

  function list(arr, fmt) {
    if (!Array.isArray(arr) || !arr.length) return '';
    return arr.map(fmt).filter(Boolean).join('\n');
  }

  function schooling() {
    return list(founder().founder_education, function (e) {
      return [txt(e.school), txt(e.degree), txt(e.grad_year)].filter(Boolean).join(' · ');
    });
  }

  function work() {
    return list(founder().founder_employment_history, function (e) {
      return [txt(e.employer), txt(e.title), txt(e.dates)].filter(Boolean).join(' · ');
    });
  }

  function duration() {
    var s = intake();
    var months = txt(s.time_commitment_duration);
    var ft = founder().time_commitment_fulltime;
    if (!months && ft == null) return '';
    return [
      months ? months + ' months on this project so far.' : '',
      ft === true ? 'Full-time on the venture.' : ft === false ? 'Not yet full-time.' : '',
    ].filter(Boolean).join(' ');
  }

  function headcount() {
    var s = intake();
    var bits = [];
    if (txt(s.team_fulltime)) bits.push(txt(s.team_fulltime) + ' full-time');
    if (txt(s.team_parttime)) bits.push(txt(s.team_parttime) + ' part-time');
    if (txt(s.team_technical)) bits.push(txt(s.team_technical) + ' technical');
    return bits.length ? 'Team beyond the founders: ' + bits.join(', ') + '.' : '';
  }

  function locations() {
    var s = intake();
    var now = txt(s.founder_location);
    var after = txt(s.hq_location);
    if (!now && !after) return '';
    return (now || '—') + ' / ' + (after || '—');
  }

  function customers() {
    var s = intake();
    var bits = [];
    if (txt(s.users_paying)) bits.push(txt(s.users_paying) + ' paying');
    if (txt(s.top_customer)) {
      bits.push('biggest: ' + txt(s.top_customer)
        + (txt(s.top_customer_amount) ? ' (' + txt(s.top_customer_amount) + ')' : ''));
    }
    if (txt(s.engagement_retention)) bits.push(txt(s.engagement_retention));
    return bits.join(' · ');
  }

  // ── The application ──────────────────────────────────────────
  // ctx is { exec, chat, video } — the Executive Summary scraped from
  // the forge, the founder's own messages, and whatever has been
  // recorded in this session.
  var APPLICATION = [
    {
      id: 'founders', name: 'Founders',
      fields: [
        {
          id: 'who_codes', yc: 'others2', required: false, type: 'long', from: 'intake',
          label: 'Who writes code, or does other technical work on your product? Was any of it done by a non-founder? Please explain.',
          get: function () {
            var s = intake();
            var stack = Array.isArray(s.core_technology) ? s.core_technology.join(', ') : '';
            var tech = txt(s.team_technical);
            if (!stack && !tech) return '';
            return [
              stack ? 'Built on ' + stack + '.' : '',
              tech ? tech + (Number(tech) === 1 ? ' technical person' : ' technical people') + ' beyond the founders.' : 'Built by the founders.',
            ].filter(Boolean).join(' ');
          },
          pushback: 'If a contractor or an agency wrote it, say so plainly. They find out at interview, and finding out then is worse.',
        },
        {
          id: 'seeking_cofounder', yc: 'cofounder', required: false, type: 'yesno', from: 'ask',
          label: 'Are you looking for a cofounder?',
        },
      ],
    },
    {
      id: 'founder_video', name: 'Founder Video',
      fields: [
        {
          id: 'founder_video', required: true, type: 'record', record: 'founder',
          from: 'record', limit: '1 minute · max 100 MB',
          label: 'Please record a one minute video introducing the founder(s).',
          hint: 'YC watches this before they read a word. Record it here with the script Kaiso wrote, then upload the file.',
          pushback: 'One take, a phone, good light, no slides. They are looking at you, not at production value.',
        },
        {
          id: 'founder_video_script', required: false, type: 'long', from: 'session',
          // Ours, not YC's. The teleprompter reads it while the founder
          // records; there is no box on YC's form it could ever go in.
          // Anything that walks these groups has to honour this, or it
          // ends up offering the script as an answer.
          ours: true,
          label: 'Script · 60 seconds',
          hint: 'Not a YC field. The teleprompter reads this while you record.',
          get: function (ctx) { return ctx.videoScript || ''; },
        },
      ],
    },
    {
      id: 'company', name: 'Company',
      fields: [
        {
          id: 'co_name', yc: 'name', required: true, type: 'text', from: 'intake',
          label: 'Company name',
          get: function (ctx) { return txt(intake().company_name) || txt(ctx.exec.company); },
        },
        {
          id: 'co_50', yc: 'describe', required: true, type: 'text', max: 50, from: 'session',
          label: 'Describe what your company does in 50 characters or less.',
          get: function (ctx) { return ctx.truncate50(ctx.exec.tagline); },
          pushback: 'If a stranger cannot repeat this back after one read, it is not done.',
        },
        {
          id: 'co_url', yc: 'url', required: false, type: 'url', from: 'intake',
          label: 'Company URL, if any',
          get: function (ctx) { return txt(intake().company_url) || txt(ctx.exec.companyUrl); },
        },
        {
          id: 'demo_video', required: false, type: 'record', record: 'demo',
          from: 'record', limit: '3 minutes · max 100 MB',
          label: 'If you have a demo, attach it below.',
          hint: 'Anything that shows how the product works. Record your screen here, then upload the file.',
          pushback: 'No intro, no slide, no logo. Open the product and do the thing it is for.',
        },
        {
          id: 'product_url', yc: 'productLink', required: false, type: 'url', from: 'intake',
          label: 'Please provide a link to the product, if any.',
          get: function () { return txt(intake().demo_url); },
        },
        {
          id: 'product_login', yc: 'productCreds', required: false, type: 'secret', from: 'ask',
          label: 'If login credentials are required for the link above, enter them here.',
          hint: 'Make a throwaway reviewer account. Never your own password.',
        },
        {
          id: 'what_make', yc: 'make', required: true, type: 'long', from: 'session',
          label: 'What is your company going to make? Please describe your product and what it does or will do.',
          get: function (ctx) {
            return [ctx.exec.problem, ctx.exec.solution].filter(Boolean).join('\n\n');
          },
          pushback: 'They look for the verb. What it does, not what it enables.',
        },
        {
          id: 'locations', yc: 'where', required: true, type: 'text', from: 'intake',
          label: 'Where do you live now, and where would the company be based after YC?',
          hint: 'Format: City A, Country A / City B, Country B',
          get: locations,
        },
        {
          id: 'location_why', yc: 'wherewhy', required: false, type: 'long', from: 'ask',
          label: 'Explain your decision regarding location.',
          pushback: '"We will move if you want us to" is an answer. A vague one is not.',
        },
      ],
    },
    {
      id: 'progress', name: 'Progress',
      fields: [
        {
          id: 'how_far', yc: 'howfar', required: false, type: 'long', from: 'intake',
          label: 'How far along are you?',
          get: function (ctx) {
            var stage = txt(intake().progress_stage);
            var tr = ctx.exec.traction && ctx.exec.traction.length ? ctx.exec.traction.join('; ') : '';
            return [stage, tr].filter(Boolean).join('\n\n');
          },
        },
        {
          id: 'how_long', yc: 'worked', required: false, type: 'long', from: 'intake',
          label: 'How long have each of you been working on this? How much of that has been full-time? Please explain.',
          get: function () { return [duration(), headcount()].filter(Boolean).join(' '); },
        },
        {
          id: 'tech_stack', yc: 'techstack', required: false, type: 'long', from: 'intake',
          label: 'What tech stack are you using, or planning to use, to build this product? Include AI models and AI coding tools you use.',
          get: function () {
            var s = intake();
            var stack = Array.isArray(s.core_technology) ? s.core_technology.join(', ') : '';
            return stack ? stack + '\n\n(Add the AI models and coding tools — YC asks for those by name.)' : '';
          },
          pushback: 'They added the AI line this cycle. Naming the models and the coding tools is the answer to it.',
        },
        {
          id: 'has_users', yc: false, required: false, type: 'yesno', from: 'intake',
          label: 'Are people using your product?',
          get: function () { return yn(intake().has_users); },
        },
        {
          id: 'has_revenue', yc: false, required: false, type: 'yesno', from: 'intake',
          label: 'Do you have revenue?',
          get: function (ctx) {
            var s = intake();
            if (txt(s.users_paying) || txt(s.top_customer_amount)) return 'Yes';
            var hit = (ctx.exec.traction || []).find(function (t) { return /mrr|revenue|\$/i.test(t); });
            return hit ? 'Yes' : '';
          },
          note: customers,
        },
        {
          id: 'prior_batch', yc: 'since', required: false, type: 'long', from: 'ask',
          label: 'If you are applying with the same idea as a previous batch, did anything change? If you applied with a different idea, why did you pivot and what did you learn from the last idea?',
          hint: 'Leave blank if this is your first application.',
        },
        {
          id: 'incubators', yc: 'acc', required: false, type: 'long', from: 'intake',
          label: 'If you have already participated or committed to participate in an incubator, "accelerator" or "pre-accelerator" program, please tell us about it.',
          get: function () {
            var s = intake();
            if (s.prior_accelerators_flag !== true) return '';
            return txt(s.prior_accelerators_detail);
          },
        },
      ],
    },
    {
      id: 'idea', name: 'Idea',
      fields: [
        {
          id: 'why_idea', yc: 'exp', required: false, type: 'long', from: 'session',
          label: 'Why did you pick this idea to work on? Do you have domain expertise in this area? How do you know people need what you\'re making?',
          get: function (ctx) { return ctx.chat.join('\n\n'); },
          pushback: 'The strongest version is a thing that happened to you, with a date on it.',
        },
        {
          id: 'competitors', yc: 'get', required: false, type: 'long', from: 'ask',
          label: 'Who are your competitors? What do you understand about your business that they don\'t?',
          pushback: 'Saying you have no competitors reads as not having looked. Name the status quo — the spreadsheet, the agency, the nothing-at-all.',
        },
        {
          id: 'money', yc: 'money', required: false, type: 'long', from: 'session',
          label: 'How do or will you make money? How much could you make?',
          hint: 'We realize you can\'t know precisely, but give your best estimate.',
          get: function (ctx) { return txt(ctx.exec.businessModel); },
          pushback: 'The second half is the half people skip. Give a number and show the arithmetic behind it.',
        },
        {
          id: 'other_ideas', yc: 'ideas', required: false, type: 'long', from: 'ask',
          label: 'If you had any other ideas you considered applying with, please list them.',
          hint: 'One may be something we\'ve been waiting for. Often when we fund people it\'s to do something they list here and not in the main application.',
          pushback: 'YC means this literally. Leaving it empty costs you a free shot.',
        },
      ],
    },
    {
      id: 'equity', name: 'Equity',
      fields: [
        {
          id: 'entity', yc: false, required: false, type: 'yesno', from: 'intake',
          label: 'Have you formed ANY legal entity yet?',
          hint: 'This may be in the United States, in your home country or in another country.',
          get: function () { return yn(intake().is_incorporated); },
          note: function () {
            var s = intake();
            return [txt(s.entity_type), txt(s.jurisdiction)].filter(Boolean).join(' · ');
          },
        },
        {
          id: 'investment', yc: false, required: false, type: 'yesno', from: 'ask',
          label: 'Have you taken any investment yet?',
        },
        {
          id: 'fundraising', yc: false, required: false, type: 'yesno', from: 'ask',
          label: 'Are you currently fundraising?',
          note: function (ctx) { return txt(ctx.exec.ask); },
        },
      ],
    },
    {
      id: 'curious', name: 'Curious',
      fields: [
        {
          id: 'why_yc', yc: 'whyapply', required: false, type: 'long', from: 'ask',
          label: 'What convinced you to apply to Y Combinator? Did someone encourage you to apply? Have you been to any YC events?',
        },
        {
          id: 'heard_how', yc: 'howhear', required: false, type: 'text', from: 'ask',
          label: 'How did you hear about Y Combinator?',
        },
      ],
    },
    {
      id: 'batch', name: 'Batch Preference',
      fields: [
        {
          id: 'batch', yc: false, required: false, type: 'choice', from: 'ask',
          label: 'What batch do you want to apply for?',
          choices: ['Winter 2027', 'A batch after Winter 2027'],
        },
      ],
    },
  ];

  // ── The founder profile ──────────────────────────────────────
  // One per founder. YC refuses the application while any of them is
  // incomplete, and it is the half founders forget, so it is a peer of
  // the application here rather than a footnote inside it.
  var PROFILE = [
    {
      id: 'basics', name: 'Basics',
      fields: [
        { id: 'p_name', yc: 'fname', required: true, type: 'text', from: 'intake', label: 'Name',
          get: function () { return txt(founder().founder_name); } },
        { id: 'p_email', yc: false, required: true, type: 'text', from: 'intake', label: 'Email',
          get: function () { return txt(founder().founder_email); } },
        { id: 'p_dob', manual: 'YC splits this across three boxes — type it yourself', required: true, type: 'date', from: 'ask', label: 'Date of birth' },
        { id: 'p_phone', yc: '[type=tel]', required: true, type: 'tel', from: 'intake', label: 'Phone number',
          hint: 'International numbers are called on WhatsApp.',
          get: function () { return txt(founder().founder_phone); } },
        { id: 'p_gender', yc: 'gender', required: false, type: 'text', from: 'ask', label: 'Gender' },
        { id: 'p_city', required: true, type: 'text', from: 'intake', label: 'City where you currently live',
          get: function () { return txt(intake().founder_location); } },
      ],
    },
    {
      id: 'role', name: 'Role & Responsibilities',
      fields: [
        { id: 'p_title', yc: 'frole', required: true, type: 'text', from: 'ask',
          label: 'What is your title, or if you haven\'t set it yet, main responsibility?',
          hint: 'CEO, CTO, Sales, Engineering, etc.' },
        { id: 'p_equity', yc: 'fequitypct', required: true, type: 'text', from: 'ask',
          label: 'What percent equity do you have?',
          hint: 'If you haven\'t incorporated yet, give the equity percent you expect to have.' },
        { id: 'p_technical', yc: false, required: true, type: 'yesno', from: 'ask',
          label: 'Are you a technical founder?',
          hint: 'You are a programmer, engineer, or scientist who can build the product without outside assistance.' },
        { id: 'p_school', yc: false, required: false, type: 'yesno', from: 'ask',
          label: 'Are you currently in school?' },
        { id: 'p_exclusive', yc: false, required: true, type: 'yesno', from: 'intake',
          label: 'If accepted to YC, will you commit to working exclusively on this project for the next year?',
          hint: 'I.e., you won\'t be in school or have another job.',
          get: function () { return yn(founder().time_commitment_fulltime); } },
      ],
    },
    {
      id: 'background', name: 'Background',
      fields: [
        { id: 'p_linkedin', yc: 'linkedin', required: true, type: 'url', from: 'intake', label: 'Your LinkedIn URL',
          get: function () { return txt(founder().linkedin_url); } },
        { id: 'p_education', yc: false, required: true, type: 'list', from: 'intake', label: 'Education',
          hint: 'College and any advanced degrees. If you didn\'t attend college, list the last school you attended.',
          get: schooling },
        { id: 'p_work', yc: false, required: true, type: 'list', from: 'intake', label: 'Work history',
          hint: 'Should you be accepted, we may ask for references.',
          get: work },
      ],
    },
    {
      id: 'social', name: 'Social Media',
      fields: [
        { id: 'p_site', yc: 'website', required: false, type: 'url', from: 'ask', label: 'Personal website' },
        { id: 'p_github', yc: 'github', required: false, type: 'text', from: 'ask', label: 'GitHub handle',
          hint: 'The last part of your profile link: github.com/username' },
        { id: 'p_x', yc: 'twitter', required: false, type: 'text', from: 'ask', label: 'X handle',
          hint: 'The last part of your profile link: x.com/username' },
      ],
    },
    {
      id: 'accomplishments', name: 'Accomplishments',
      fields: [
        { id: 'p_hack', yc: 'fhack', required: false, type: 'long', from: 'ask',
          label: 'Please tell us about a time you most successfully hacked some (non-computer) system to your advantage.',
          pushback: 'They mean a rule you bent, not a server you broke into. The best answers are small and slightly cheeky.' },
        { id: 'p_impressive', yc: 'fability', required: false, type: 'long', from: 'session',
          label: 'Please tell us in one or two sentences about the most impressive thing other than this startup that you have built or achieved.',
          get: function (ctx) { return txt(ctx.exec.team); },
          pushback: 'It does not have to be about startups. It has to be hard and verifiable.' },
        { id: 'p_built', yc: 'projects', required: false, type: 'long', from: 'ask',
          label: 'Tell us about things you\'ve built before. For example apps you\'ve built, websites, open source contributions. Include URLs if possible.' },
        { id: 'p_awards', yc: 'awards', required: false, type: 'long', from: 'ask',
          label: 'List any competitions/awards you have won, or papers you\'ve published.' },
      ],
    },
  ];

  function count(groups) {
    var all = 0, req = 0;
    groups.forEach(function (g) {
      g.fields.forEach(function (f) {
        if (f.ours) return;   // not a YC field
        all += 1;
        if (f.required) req += 1;
      });
    });
    return { all: all, required: req };
  }

  window.KaisoYcForm = {
    version: 'Winter 2027',
    APPLICATION: APPLICATION,
    PROFILE: PROFILE,
    intake: intake,
    founder: founder,
    counts: function () {
      return { application: count(APPLICATION), profile: count(PROFILE) };
    },
  };
})();
