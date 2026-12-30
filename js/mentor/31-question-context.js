  // ─── Question context — why Kaiso asks, and other ways to hear it ──
  // Every node in the plan has one question. This module carries what
  // sits behind it: why it is being asked, and two other ways of asking
  // the same thing. A founder who cannot answer a question is usually
  // not short of information — they have not understood what is being
  // asked for. The rephrasing is the thing that unblocks them; the why
  // is what stops the question feeling like a form.
  //
  // One source, three surfaces. The scribe gets a disclosure under the
  // question, the live caption gets one anchored above the stage, and
  // the company overview cards read the same entries. Written once so
  // the three cannot drift, and so the copy below is the only thing
  // anyone has to edit.
  //
  // Prototype: the copy is a first pass. It is the shape of the card,
  // not the final wording.
  (function questionContext() {

    /* ── The catalogue ──────────────────────────────────────────────
       q     the question as Kaiso asks it by default
       why   one line on what the answer is for — never a restatement
             of the question, which is the failure mode here
       alts  two other ways in, deliberately at different angles rather
             than synonyms. These are also the matching corpus: Kaiso
             rephrases in conversation, so a catalogue of one phrasing
             per node would recognise about half of what it says.
       says  optional, and never shown to anyone. Phrasings that exist
             only so the matcher recognises them. Keeping them apart
             from `alts` matters: the moment recognition and copy share
             a list, somebody adds a clumsy line to fix a miss and it
             turns up in front of a founder. In production this is where
             the phrasings the agent actually uses would be collected. */
    const Q = {
      // ── Company ──
      'company:Mission': {
        q: 'If this worked perfectly, what would be different in the world?',
        why: 'This answer becomes the first line of almost everything Kaiso forges, so a vague one makes every document downstream vague too.',
        alts: ['What breaks, or stays broken, if you do not build this?',
               'Finish the sentence: we exist so that\u2026'],
      },
      'company:Vision': {
        q: 'Five years from now, what does the company look like?',
        why: 'Investors fund the gap between today and this answer. Without it the raise has no size to it.',
        alts: ['What is true in five years that is not true today?',
               'Describe the company on the day you would be happy to hand it over.'],
      },
      'company:Wedge': {
        q: 'What is the one thing you do that nobody else does well?',
        why: 'This is the sentence that makes a stranger keep listening, and the one part of a deck that cannot be borrowed.',
        alts: ['What would a competitor have to rebuild from scratch to match you?',
               'Why would someone switch to you rather than to the obvious alternative?'],
      },
      'company:Moat': {
        q: 'What gets harder for someone else to copy the longer you run?',
        why: 'Anything can be copied on day one. This is about what compounds while you are not looking.',
        alts: ['What do you have in year three that a well-funded copy would not?',
               'What gets cheaper for you over time and stays expensive for everyone else?'],
      },
      'company:Why Now': {
        q: 'Why could this not have been built before?',
        why: 'Most good ideas were tried early and failed. The timing argument is what separates a company from a wish.',
        alts: ['What changed recently that makes this possible now?',
               'Someone tried this before. Why did it not work then?'],
        // "built five years ago" and Vision's "five years from now" share
        // their only rare words and mean opposite things. No amount of
        // weighting separates them; the catalogue has to.
        says: ['Why could this not have been built five years ago?',
               'Why did nobody build this earlier?'],
      },
      'company:BHAG': {
        q: 'What would make this a company people write about?',
        why: 'The ceiling on your ambition sets the ceiling on who will join you and who will fund you.',
        alts: ['What is the version of this that ends up on a front page?',
               'What would have to be true for this to be the biggest thing you ever do?'],
      },

      // ── People ──
      'people:Founder Edge': {
        q: 'What do you know about this problem that most people get wrong?',
        why: 'Early investors back the founder\u2019s unfair insight before they back the market.',
        alts: ['What have you seen up close that most people in this space have not?',
               'What do you believe about this problem that would start an argument?'],
      },
      'people:Co-founders': {
        q: 'Who else is in this with you, and what do they own?',
        why: 'Unclear ownership between founders is one of the most common ways an otherwise good company dies.',
        alts: ['Who is accountable for an outcome here, not just for tasks?',
               'If you disappeared for a month, who runs what?'],
      },
      'people:Culture Code': {
        q: 'What behaviour would get someone quietly pushed out of your team?',
        why: 'Culture is defined by what gets someone removed, not by what goes on a wall.',
        alts: ['What is a dealbreaker here, however good the work is?',
               'What have you tolerated once and decided you would not tolerate again?'],
      },
      'people:First 5 Hires': {
        q: 'If you could only hire five people this year, who are they?',
        why: 'The first five set the shape of the next fifty, because they are the ones who hire them.',
        alts: ['What are the five jobs you cannot keep doing yourself?',
               'Which roles would unblock the most if they started tomorrow?'],
      },
      'people:Advisors': {
        q: 'Who do you call when you are stuck, and why do they pick up?',
        why: 'This is really a question about what you have decided not to work out alone.',
        alts: ['Who has already solved the problem you are about to hit?',
               'Whose judgement do you trust more than your own, and on what?'],
      },
      'people:Org Shape': {
        q: 'What does the team look like at twenty people?',
        why: 'Where you intend to put twenty people says what you actually think the business is.',
        alts: ['Which team is the biggest at twenty people, and why that one?',
               'What does the org chart look like after this round?'],
      },

      // ── Product ──
      'product:What it Is': {
        q: 'Describe the product to me as if I had never seen software.',
        why: 'If it cannot be said without jargon it cannot be sold, and it cannot be forged into a landing page.',
        alts: ['What does somebody actually do with it on a Tuesday morning?',
               'Explain it the way you would to a friend who does not work in tech.'],
      },
      'product:Problem': {
        q: 'What is the pain, and how are people getting around it today?',
        why: 'The workaround people already use is your real competitor, not the company you think you are up against.',
        alts: ['What are people doing right now instead of using you?',
               'What does this cost somebody if nothing changes?'],
      },
      'product:Magic Moment': {
        q: 'When does a new user first think, "oh \u2014 this is different"?',
        why: 'Naming this moment tells you what onboarding exists to reach, and therefore what can be cut from it.',
        alts: ['What is the first thing a user sees that they could not get anywhere else?',
               'At what point does someone stop evaluating it and start using it?'],
      },
      'product:Roadmap': {
        q: 'What ships in the next ninety days, and what deliberately does not?',
        why: 'What you refuse to build this quarter says more about the strategy than what you will.',
        alts: ['If only one thing shipped this quarter, what is it?',
               'What is on the list that you have decided to leave there?'],
      },
      'product:Traction': {
        q: 'What is the one number that proves people want this?',
        why: 'One honest number beats five flattering ones, and this is the number an investor opens with.',
        alts: ['What has moved most since you started?',
               'What is the evidence that this is more than interesting?'],
      },
      'product:Distribution': {
        q: 'How does the next hundred customers find out you exist?',
        why: 'Most startups die with a working product that nobody found.',
        alts: ['Where does the next customer come from, specifically?',
               'Which channel have you actually got to work \u2014 not the one you plan to try?'],
      },

      // ── Finance ──
      'finance:The Ask': {
        q: 'How much are you raising, and what does it buy?',
        why: 'Raising without naming what the money buys invites the investor to decide that for you.',
        alts: ['What does this round let you prove?',
               'How much, and what milestone does it reach?'],
      },
      'finance:Use of Funds': {
        q: 'Where does the first dollar go, and where does the last one go?',
        why: 'Where the first dollar goes shows what you actually believe the bottleneck is.',
        alts: ['What is the biggest line item, and why that one?',
               'What would you cut first if you raised half as much?'],
      },
      'finance:Milestones': {
        q: 'What has to be true before the next round makes sense?',
        why: 'The next round is priced on what is true by then, not on how hard the quarter was.',
        alts: ['What has to be proven before anyone would lead the next round?',
               'What is the one result that changes the conversation?'],
      },
      'finance:Unit Economics': {
        q: 'What does one customer cost you, and what do they pay you back?',
        why: 'A business that loses money on each customer gets worse, not better, as it grows.',
        alts: ['What does it cost to win one customer, and what do they return?',
               'At what point does one customer pay back what they cost to get?'],
      },
      'finance:Runway': {
        q: 'How many months until the money runs out at today\u2019s burn?',
        why: 'Runway decides which of your options are real and which are theoretical.',
        alts: ['What is the monthly burn, and when does the money run out?',
               'How long can you keep going if nothing new comes in?'],
      },
      'finance:Investor Returns': {
        q: 'If this works, what does an investor get back \u2014 and when?',
        why: 'An investor has to believe the outcome is big enough to matter to their fund, not just good for you.',
        alts: ['What does this look like as an exit, and roughly when?',
               'Why is this big enough to be worth somebody\u2019s fund?'],
      },

      // ── Goals ──
      'goals:North Star': {
        q: 'What one number, if it went up, would mean everything is working?',
        why: 'One number is what keeps a team from optimising in opposite directions in good faith.',
        alts: ['Which single number would you protect above all the others?',
               'What are you actually trying to make go up?'],
      },
      'goals:Quarterly OKRs': {
        q: 'What are you committing to finish by the end of this quarter?',
        why: 'A commitment with a date on it is the difference between a plan and an intention.',
        alts: ['What will be finished, not started, by the end of the quarter?',
               'What would make this quarter a failure?'],
      },
      'goals:KPIs': {
        q: 'Which three numbers do you look at every Monday morning?',
        why: 'What you check weekly is what you are actually managing, whatever the strategy deck says.',
        alts: ['What do you look at before anything else on a Monday?',
               'Which numbers tell you something is wrong before a customer does?'],
      },
      'goals:Review Cadence': {
        q: 'How often do you stop and check whether the plan is still right?',
        why: 'Plans decay quietly. The cadence is how long it takes you to notice.',
        alts: ['When do you next look at whether this plan still holds?',
               'What would make you change the plan mid-quarter?'],
      },
      'goals:Top 3 Priorities': {
        q: 'If you could only do three things this month, what are they?',
        why: 'Three is the test. Anything longer is a wish list with a deadline attached.',
        alts: ['What are you saying no to this month?',
               'If only one of these got done, which one?'],
      },

      // ── Systems ──
      'systems:Core Process': {
        q: 'Walk me through how work goes from an idea to a customer.',
        why: 'The handoffs in this answer are where the company leaks most of its time.',
        alts: ['What happens between a customer asking and a customer getting?',
               'Where does an idea go after somebody has it?'],
      },
      'systems:SOPs': {
        q: 'What do you do the same way every time, and is it written down?',
        why: 'Anything done the same way twice and never written down gets done differently the third time.',
        alts: ['What do new people have to be shown rather than read?',
               'Which repeated task still depends on one person\u2019s memory?'],
      },
      'systems:Operating Rituals': {
        q: 'What meetings would the company fall apart without?',
        why: 'The meetings you would not cancel are the real operating system. The rest are habit.',
        alts: ['Which recurring meeting earns its time?',
               'What would stop working if you cancelled everything next week?'],
      },
      'systems:Tooling Stack': {
        q: 'What tools does the team live in, and which one would you not give up?',
        why: 'The stack is where process and cost quietly accumulate without anyone deciding.',
        alts: ['Where does the team\u2019s work actually live day to day?',
               'Which tool would hurt most to lose tomorrow?'],
      },
      'systems:Bottleneck': {
        q: 'Where does work pile up, and whose desk is it on?',
        why: 'Every system has one real constraint. Improving anything else changes nothing.',
        alts: ['Where does work wait the longest?',
               'Who is the person that everything has to go through?'],
      },

      // ── Technology ──
      'technology:Tech Stack': {
        q: 'What is the product built on, and why those choices?',
        why: 'These choices set your hiring pool, your speed and your running costs for years.',
        alts: ['What is it built on, and what did you rule out?',
               'What would a new engineer need to know on day one?'],
      },
      'technology:Architecture Bet': {
        q: 'What technical decision would be painful to reverse?',
        why: 'Every system has one or two decisions that are expensive to undo. Naming them early is cheaper than discovering them.',
        alts: ['What would be a rewrite rather than a refactor?',
               'Which decision are you most locked into?'],
      },
      'technology:AI Posture': {
        q: 'Where does AI sit in the product \u2014 core, feature, or not yet?',
        why: 'An AI product and a product with an AI feature are built differently and raise differently.',
        alts: ['Would the product still work with the model removed?',
               'Is the model the product, or part of it?'],
      },
      'technology:Security': {
        q: 'What is the worst thing that could leak, and how is it protected?',
        why: 'The answer decides which customers you are allowed to sell to.',
        alts: ['What data would be worst to lose, and who can reach it?',
               'What would a customer\u2019s security review ask you first?'],
      },
      'technology:Tech Debt': {
        q: 'What did you build fast that you already know you will rebuild?',
        why: 'Debt you have named is a plan. Debt you have not named is a surprise with a date on it.',
        alts: ['What did you ship knowing you would redo it?',
               'What slows the team down most that is your own doing?'],
      },

      // ── Playbooks ──
      'playbooks:GTM Playbook': {
        q: 'What is the repeatable sequence that turns a stranger into a customer?',
        why: 'If it is not a sequence it is not repeatable, and it cannot be handed to anybody else.',
        alts: ['What are the steps between a stranger and a signature?',
               'What happened the last five times somebody bought?'],
      },
      'playbooks:Sales Motion': {
        q: 'Who sells, to whom, and how long does it take?',
        why: 'Who sells and how long it takes decides what the team has to look like a year from now.',
        alts: ['Who closes, and what does the cycle actually look like?',
               'This is founder-led today. What changes when it is not?'],
      },
      'playbooks:Onboarding': {
        q: 'What happens in a customer\u2019s first hour, and where do they get lost?',
        why: 'The first hour decides retention more than anything you do in the months after it.',
        alts: ['Where do new customers get stuck?',
               'What has to happen before somebody is properly set up?'],
      },
      'playbooks:Retention': {
        q: 'Why does a customer stay in month six?',
        why: 'Month one is novelty. Month six is the honest test of whether it is needed.',
        alts: ['What would make a customer leave?',
               'The ones who stay \u2014 why do they stay?'],
      },
      'playbooks:Expansion': {
        q: 'How does a small customer become a big one?',
        why: 'Growing a customer you already have is almost always cheaper than finding another one.',
        alts: ['What does a customer buy second?',
               'What makes an account grow without a new sale?'],
      },

      // ── Data ──
      'data:Data Model': {
        q: 'What are the five things your system knows about, and how do they relate?',
        why: 'The nouns in your system quietly decide which features are easy later and which are impossible.',
        alts: ['What are the main objects, and what connects them?',
               'What does one record look like?'],
      },
      'data:Data Moat': {
        q: 'What data do you collect that competitors cannot buy?',
        why: 'Data you accumulate by operating is the one kind a funded competitor cannot simply purchase.',
        alts: ['What do you learn by running that nobody can buy?',
               'What gets more valuable the longer you operate?'],
      },
      'data:Dashboards': {
        q: 'What does the company look at to know how it is doing?',
        why: 'What is on the dashboard is what the company pays attention to, whatever anyone intended.',
        alts: ['What is on screen when you want to know how things are going?',
               'What would you put in front of the team on a Monday?'],
      },
      'data:Experiment Engine': {
        q: 'How do you decide whether an idea worked?',
        why: 'Without a rule agreed in advance, every result gets argued about afterwards.',
        alts: ['How do you know whether a change actually worked?',
               'Who decides when to kill an experiment, and on what?'],
      },
      'data:Governance': {
        q: 'Who owns the data, who can see it, and how do you know?',
        why: 'Every enterprise deal and every privacy regime eventually asks this in writing.',
        alts: ['Who can see customer data, and how would you prove it?',
               'What happens when somebody asks you to delete their data?'],
      },
    };

    /* ── Matching ───────────────────────────────────────────────────
       Kaiso rephrases. In the seeded sessions alone it asks "Five years
       out." for a question catalogued as "Five years from now", and
       opens another with "And\u2026". Exact matching finds about half of
       them, so this scores on content words instead.

       It also has to stay quiet. "Say that back to me as the reason the
       company exists" is a follow-up, not a catalogued question, and a
       card on it would be wrong rather than merely unhelpful. The score
       is an F1 over content words, which punishes both a line that
       misses most of the question and a question that covers only part
       of a long line \u2014 either way it falls under the threshold. */
    /* Function words, plus the things people say while thinking. A filler
       like `right` or `actually` is not in any question, so without this
       the weighting below treats it as the rarest word in the line and
       lets it drown out the one word that matters. */
    const STOP = new Set((
      'a an and are as at be been but by can could did do does doing for from had has have how i if in into is it its just me my of on once only or other our so than that the their them then there these they this those through to too up us was we were what when where which while who whom why will with would you your yours'
      + ' about actually again alright also back bit good got great hmm im ive keep kind let lets like look maybe mean more much really right said say says see sort sure tell tells thing things think thought us very want well yeah yes ok okay okey now going go goes gone'
    ).split(' '));

    function words(s) {
      return String(s || '')
        .toLowerCase()
        .replace(/[\u2018\u2019']/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
        .split(' ')
        .filter((w) => w && !STOP.has(w))
        .map(stem);
    }

    /* Just enough to make a plural meet its singular. Kaiso asked "what
       is on the dashboard" and the node is called Dashboards, which was
       a miss on nothing more than the letter s. Crude on purpose — it is
       applied to both sides, so `process` becoming `proces` costs
       nothing, and a real stemmer would be a dependency and a new way
       for two words to wrongly collide. */
    function stem(w) {
      if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
      if (w.length > 3 && /[^s]s$/.test(w)) return w.slice(0, -1);
      return w;
    }
    const uniq = (a) => Array.from(new Set(a));

    /* Each node is indexed by every phrasing it has, plus its own name.
       The name matters more than it looks: Kaiso asked "how many months
       of runway have you got left", and the word `runway` appears in no
       phrasing of the Runway node at all. The label is often the one
       word a founder and Kaiso both reach for. */
    const INDEX = Object.keys(Q).map((k) => {
      const name = words(k.split(':')[1]);
      return {
        k,
        variants: [Q[k].q]
          .concat(Q[k].alts || [], Q[k].says || [])
          .map((p) => uniq(words(p).concat(name))),
      };
    });

    /* Words are not worth the same. `burn` and `moat` each belong to one
       question; `many` and `company` are spread across a dozen. Counting
       every shared word equally let a line share four vague words with
       the wrong node and beat the right one, so each word is weighted by
       how rare it is across the catalogue and the match is a cosine over
       those weights. */
    const DF = new Map();
    let NVAR = 0;
    INDEX.forEach((n) => n.variants.forEach((v) => {
      NVAR += 1;
      v.forEach((w) => DF.set(w, (DF.get(w) || 0) + 1));
    }));
    // A word the catalogue has never seen gets the top weight, so a line
    // that is mostly about something else cannot quietly score well on
    // the one word it happens to share.
    const idf = (w) => Math.log(1 + NVAR / (1 + (DF.get(w) || 0)));

    /* Two coverages rather than one symmetric score.

       `line` is how much of what Kaiso actually said this question
       accounts for; `cat` is how much of the catalogued question was
       said. Treating them as equal — which a plain cosine does — means
       a short real utterance can never score well against a long
       catalogue entry, and Kaiso is usually briefer than the catalogue.
       So the blend leans on line coverage, with catalogue coverage kept
       in to stop a single shared word carrying a whole match.

       What keeps the false positives out is not this number, it is the
       prompt gate below: most of what Kaiso says between questions is
       not shaped like one. */
    function score(a, b) {
      if (!a.length || !b.length) return 0;
      const B = new Set(b);
      let shared = 0, na = 0, nb = 0;
      uniq(a).forEach((w) => { const v = idf(w) ** 2; na += v; if (B.has(w)) shared += v; });
      uniq(b).forEach((w) => { nb += idf(w) ** 2; });
      if (!na || !nb) return 0;
      const line = shared / na;
      const cat = shared / nb;
      return Math.pow(line, 0.65) * Math.pow(cat, 0.35);
    }

    /* Kaiso says plenty that is not a catalogued question — "tell me
       more", "say that back to me", a reaction to an answer. A card on
       one of those is wrong rather than merely unhelpful, so a line has
       to look like a prompt before it is scored at all. Most are
       questions; the handful that are not all open with the same few
       verbs. This also throws out statements that happen to carry a node
       name, such as "I think that is the mission, not the vision." */
    const PROMPT_VERB = /^(walk|describe|tell|explain|finish|name|list|give)\b/;
    function isPrompt(text) {
      const t = String(text || '').trim();
      if (!t) return false;
      if (t.indexOf('?') !== -1) return true;
      return PROMPT_VERB.test(t.toLowerCase().replace(/^(and|so|ok|okay|right|good|now)[,\s]+/, ''));
    }

    const SCORE_MIN = 0.34;
    // How far clear of the runner-up the winner has to be. "Who else is in
    // this with you?" keeps one content word after the stop list — `else` —
    // and both Co-founders and Wedge contain it. One weak word cannot tell
    // them apart, and a confident wrong card is worse than no card: it
    // answers a question the founder was not asking and makes the feature
    // untrustworthy everywhere else. So a close call shows nothing.
    const MARGIN = 0.08;

    /** The node key this line is asking about, or null if it is not one
        of the catalogued questions. */
    function match(text) {
      if (!isPrompt(text)) return null;
      const a = words(text);
      if (!a.length) return null;
      let best = null, bestScore = 0;
      let rivalScore = 0;          // best score from a different node
      INDEX.forEach((n) => {
        let nodeBest = 0;
        n.variants.forEach((v) => { const s = score(a, v); if (s > nodeBest) nodeBest = s; });
        if (nodeBest > bestScore) { rivalScore = bestScore; bestScore = nodeBest; best = n.k; }
        else if (nodeBest > rivalScore) { rivalScore = nodeBest; }
      });
      if (bestScore < SCORE_MIN) return null;
      if (bestScore - rivalScore < MARGIN) return null;
      return best;
    }

    /** What the best candidate scored — for tuning, not for the UI. */
    function debug(text) {
      const a = words(text);
      const rows = [];
      INDEX.forEach((n) => n.variants.forEach((v) => rows.push({ k: n.k, s: score(a, v) })));
      rows.sort((x, y) => y.s - x.s);
      return { prompt: isPrompt(text), words: a, top: rows.slice(0, 3) };
    }

    /* ── The card ───────────────────────────────────────────────── */
    const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    /** `lead` decides which half comes first.

        In the scribe a founder is reading, has time, and is usually
        curious: why first. In a live session they are mid-sentence and
        stuck, and what gets them moving is hearing the question put a
        different way \u2014 the reasoning can wait. Same card, different
        thing at the top. */
    function html(k, lead) {
      const e = Q[k];
      if (!e) return '';
      const why = '<div class="qc-sec"><span class="qc-lbl">Why Kaiso asks</span><p>' + esc(e.why) + '</p></div>';
      const alts = '<div class="qc-sec"><span class="qc-lbl">Another way to hear it</span><ul>'
        + (e.alts || []).map((a) => '<li>' + esc(a) + '</li>').join('')
        + '</ul></div>';
      return '<div class="qc-panel-inner">' + (lead === 'alts' ? alts + why : why + alts) + '</div>';
    }

    window.KaisoQuestionContext = {
      questions: Q,
      has: (k) => !!Q[k],
      question: (k) => (Q[k] || {}).q || '',
      match,
      html,
      debug,         // exposed for the console check, not used by the UI
      words,
    };
  })();
