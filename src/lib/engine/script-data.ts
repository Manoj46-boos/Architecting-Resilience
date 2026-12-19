/**
 * THE SCRIPT — "Wealth Resilience in an Unstable World: What You Can Control"
 * The complete premium script (Wealth_Resilience_Premium_Script.docx),
 * structured as chapters → beats. Every beat carries the exact voiceover
 * text plus the on-screen scene direction from the script's [VISUAL],
 * [DIRECTION] and [SOURCE] notes.
 *
 * WR scene families (scenes-wealth.ts):
 *   portfolioQuestions · fourLayers · threeColumns · currencyMatch ·
 *   complianceStack · vccUmbrella · custodySplit · productLayers ·
 *   at1Timeline · controlChecklist · exposureTriage · protectionLadder ·
 *   legitLine · caseFile · counselQuestions · liquidityCalendar ·
 *   gatedExit · ltvMath · liquidityBuckets · cashLike · netLiquid ·
 *   stressTest · exposureMap
 * Reused generic scenes: host · bigText · statCards · chartJourney ·
 *   pieChart · quoteCard · commentPrompt · endScreen
 */

export interface BeatSpec {
  /** Voiceover text (verbatim from the script) */
  vo: string;
  /** ms of silence after this beat */
  pauseAfter?: number;
  /** scene props; `sceneKey` groups consecutive beats into one continuous scene */
  scene: { type: string; sceneKey: string; [k: string]: unknown };
  /** per-beat vocal direction → TTS rate/pitch offsets */
  voStyle?: 'calm' | 'neutral' | 'urgent' | 'reveal' | 'quote';
  /** a completely different Edge voice for this beat */
  voice?: string;
  /** duck the BGM to near-silence just before this beat's payoff line */
  dropOut?: boolean;
}

export interface ChapterSpec {
  id: string;
  title: string;
  beats: BeatSpec[];
  /** U7: the VO-cache key namespace this chapter occupies (defaults to
   *  its cut-array position). The reorder keeps every cached mp3/sidecar
   *  key stable. */
  voiceKeyCi?: number;
}

const P = (type: string, sceneKey: string, props: Record<string, unknown> = {}) => ({
  type,
  sceneKey,
  ...props,
});

export const SCRIPT: ChapterSpec[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // 01 | THE COLD OPEN — 00:00–01:25
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch1',
    title: 'Owned is not accessible',
    // U8 (Part 3 — the hook's payoff inside 15s, the market standard): the
    // Bernstein stat (the film's strongest number) moves to beat 2 (~0:08)
    // and the OWNED≠ACCESSIBLE slam to ~0:20; the portfolio wide becomes
    // the SETUP (beats 4-5) instead of the opener. Same voiceover, same
    // scenes, market-standard order.
    beats: [
      // U8b (Part 3 — the cold open's strongest frames first): the beats
      // array re-sequenced — beat 1 is the OWNED ≠ ACCESSIBLE slam, beat 2
      // the Bernstein statCards; the portfolio wide follows as the setup.
      // Same voiceover, same scenes, market-standard order: the film's two
      // strongest frames land inside the first 20 seconds, where the
      // retention curve is decided.
      // U3 (market review C1.1 — the 16.3-second cold-open beat splits at
      // its sentence seam): beat A carries the OWNED ≠ ACCESSIBLE slam on
      // the first sentence (the 55% re-ignite kick stays inside it); beat
      // B opens on the distinction sentence and PULLS THE FILM'S STRONGEST
      // STAT FORWARD — the "2 in 3" lands inside the hook as a fresh
      // content event instead of 12 seconds of caption-only hold. The
      // opening flag moves to BOTH beats so the cap machinery leaves the
      // choreography alone.
      {
        // SB-4 (Part 2 §2.3 — A STANDALONE FIRST LINE): the film opened
        // mid-thought ('But this is…') — grammatically odd as an absolute
        // first line. The contrarian framing stays; the conjunction goes.
        vo:
          'This is not a story about wealthy families simply moving money overseas.',
        pauseAfter: 300,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c1-distinction', {
          lines: ['OWNED', '≠ ACCESSIBLE'],
          opening: true,
        }),
      },
      {
        vo:
          'It is about a more useful distinction: the difference between owning something valuable and being able to rely on it when conditions change.',
        pauseAfter: 800,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c1-distinction', {
          lines: ['OWNED', '≠ ACCESSIBLE'],
          opening: true,
          stat: {
            big: '2 in 3',
            label: 'cite instability as a major concern',
            source: 'Bernstein · June 2026',
          },
        }),
      },
      {
        vo:
          'In June 2026, Bernstein reported findings from 107 ultra-high-net-worth participants with an average net worth of 200 million dollars. Nearly two-thirds identified geopolitical and economic instability as major concerns.',
        pauseAfter: 560,
        scene: P('statCards', 'c1-bernstein', {
          // U9 (December 2026 review): each stat beat owns its title —
          // no more triple-shipped 'The numbers, plainly'.
          sceneTitle: 'The survey, plainly',
          source: 'Bernstein Private Wealth Management · June 2026',
          cards: [
            { big: '107', label: 'UHNW participants', tone: 'gold' },
            { big: '$200M', label: 'average net worth', tone: 'up' },
            { big: '2 in 3', label: 'cite instability as a concern', tone: 'down' },
          ],
        }),
      },
      {
        vo:
          'You can own excellent assets — and still have a fragile balance sheet.',
        pauseAfter: 620,
        voStyle: 'urgent',
        scene: P('portfolioQuestions', 'c1-portfolio', {
          opening: true,
          chartTitle: 'A CLEAN PORTFOLIO',
        }),
      },
      {
        vo:
          'Not because the investments are bad. Because too much depends on one custodian, one currency, one legal assumption… or one person knowing how everything works.',
        pauseAfter: 520,
        scene: P('portfolioQuestions', 'c1-portfolio', {
          dependencies: true,
        }),
      },
      {
        vo:
          'That is the part of wealth management a portfolio chart usually leaves out.',
        pauseAfter: 620,
        voStyle: 'reveal',
        scene: P('portfolioQuestions', 'c1-portfolio', {
          leavesOut: true,
        }),
      },
      {
        vo:
          'You cannot control the next crisis. You can control more of your exposure to its consequences.',
        pauseAfter: 560,
        voStyle: 'calm',
        scene: P('host', 'c1-control', {
          stage: 'spot',
          expression: 'warm', gesture: 'heroPresent', // UP-D: the brow-warm cold-open presenter
          entrance: 'walk',
          headline: 'You cannot control the crisis.\nYou can control the exposure.',
          sub: 'Engineered on the balance sheet \u2014 not predicted.',
          kicker: 'WEALTH RESILIENCE \u00b7 THE COLD OPEN',
        }),
      },
      {
        vo:
          'Today, we are examining four layers: jurisdiction and currency; custody and counterparties; legal protection; and liquidity.',
        pauseAfter: 480,
        scene: P('fourLayers', 'c1-layers', {}),
      },
      {
        vo:
          'Then we will put them through one combined stress test. Because a structure that works only when everything else is working is not resilience.',
        pauseAfter: 700,
        voStyle: 'reveal',
        scene: P('fourLayers', 'c1-layers', {
          tease: true,
        }),
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 02 | JURISDICTION AND CURRENCY — 01:25–05:20
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch2',
    title: 'Jurisdiction and currency',
    beats: [
      {
        vo: 'Start with jurisdiction.',
        pauseAfter: 340,
        scene: P('host', 'c2-lead', {
          stage: 'spot',
          gesture: 'count2',
          entrance: 'walk',
          headline: 'Diversify the exposure \u2014\nnot just the address.',
          sub: 'A global portfolio is not necessarily a resilient one.',
          kicker: 'LAYER ONE \u00b7 JURISDICTION & CURRENCY',
        }),
      },
      {
        vo:
          'A global portfolio is not necessarily a globally resilient portfolio. You can own an international equity fund through one domestic brokerage account. The companies may be overseas. Your custody arrangement may not be.',
        pauseAfter: 520,
        scene: P('threeColumns', 'c2-columns', {
          example: 'domestic',
        }),
      },
      {
        vo:
          'Conversely, you can hold American shares in a Swiss account. That changes part of the custody and legal framework. It does not turn those shares into Swiss assets economically.',
        pauseAfter: 520,
        scene: P('threeColumns', 'c2-columns', {
          example: 'swiss',
        }),
      },
      {
        vo:
          'So separate three questions. Where is the entity that owns the asset governed? Where and through whom is the asset held? And in which currency will its value ultimately be spent?',
        pauseAfter: 640,
        scene: P('threeColumns', 'c2-columns', {
          questions: true,
        }),
      },
      {
        vo:
          'Those answers can be different. Treating them as one answer is where diversification becomes superficial.',
        pauseAfter: 700,
        voStyle: 'reveal',
        scene: P('bigText', 'c2-superficial', {
          lines: ['THREE QUESTIONS.', 'ONE ANSWER.'],
        }),
      },
      {
        vo:
          'The sensible starting point is not: \u201cWhich country is safest?\u201d It is: \u201cWhich specific dependency am I trying to reduce — and what new dependency would replace it?\u201d',
        pauseAfter: 700,
        voStyle: 'quote',
        scene: P('quoteCard', 'c2-quote', {
          kicker: 'THE STARTING POINT',
          lines: [
            'Which specific dependency am I trying to reduce \u2014 and what new dependency would replace it?',
          ],
          icon: 'shield',
        }),
      },
      {
        vo:
          'A second jurisdiction may reduce concentration in one legal or banking system. It also introduces another tax regime, another compliance process, another set of operating rules and potentially another language for legal documents.',
        pauseAfter: 520,
        scene: P('threeColumns', 'c2-columns', {
          costs: true,
        }),
      },
      {
        vo:
          'More jurisdictions do not automatically mean more resilience. Sometimes they mean more things that must be administered correctly.',
        pauseAfter: 760,
        voStyle: 'reveal',
        scene: P('bigText', 'c2-more', {
          lines: ['MORE JURISDICTIONS', '≠ RESILIENCE'],
        }),
      },
      {
        vo:
          'Currency works the same way. A dollar investor with dollar expenses has a different problem from a dollar investor expecting to buy property in euros or fund retirement in sterling.',
        pauseAfter: 500,
        scene: P('currencyMatch', 'c2-currency', {}),
      },
      {
        vo:
          'For the second investor, holding everything in dollars introduces a mismatch. The issue is not whether the dollar will rise next month. It is whether the assets will still fund the liability when the exchange rate moves.',
        pauseAfter: 560,
        scene: P('currencyMatch', 'c2-currency', {
          mismatch: true,
        }),
      },
      {
        vo:
          'That is a stronger basis for currency diversification than a headline about de-dollarization. And the evidence does not support treating the dollar as already displaced. In the IMF\u2019s second-quarter 2026 data, dollars represented 56.7 percent of allocated official foreign-exchange reserves. That is a dominant share — not a prediction of future returns, and not a target allocation for a private portfolio.',
        pauseAfter: 640,
        scene: P('pieChart', 'c2-imf', {
          title: 'Allocated official FX reserves \u00b7 Q2 2026',
          source: 'IMF COFER \u00b7 published 30 September 2026',
          donut: true,
          centerBig: '56.7%',
          slices: [
            { label: 'U.S. dollars', value: 56.7, tone: 'gold' },
            { label: 'all other currencies', value: 43.3, tone: 'muted' },
          ],
        }),
      },
      {
        vo:
          'The balanced conclusion is this: dollar concentration is a real exposure, but abandoning dollar assets because of a collapse narrative is still a market forecast. Match currency to obligations. Evaluate hedging costs. Recognize that a foreign company\u2019s listing currency does not fully describe its economic currency exposure.',
        pauseAfter: 640,
        voStyle: 'calm',
        scene: P('host', 'c2-balance', {
          stage: 'chartstand',
          gesture: 'think',
          headline: 'Match the currency\nto the obligation.',
          sub: 'A collapse narrative is still a market forecast.',
          kicker: 'LAYER ONE \u00b7 THE BALANCED READ',
        }),
      },
      {
        vo:
          'And for Americans, international diversification is not the end of U.S. tax obligations. Foreign accounts can trigger FBAR reporting when the aggregate value exceeds 10,000 dollars at any point in the year. FATCA and Form 8938 have separate requirements. Some foreign funds can fall under the PFIC rules, with additional reporting and potentially adverse tax treatment.',
        pauseAfter: 620,
        scene: P('complianceStack', 'c2-compliance', {
          source: 'IRS \u00b7 FinCEN',
        }),
      },
      {
        vo:
          'A better-performing portfolio before tax and compliance costs can become a worse arrangement after them.',
        pauseAfter: 780,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c2-after', {
          lines: ['BETTER BEFORE TAX.', 'WORSE AFTER IT.'],
        }),
      },
      {
        vo:
          'Singapore illustrates why structures need to be evaluated by function. A Variable Capital Company can separate the assets and liabilities of sub-funds within an umbrella. That can be useful for investment organization. But a VCC is a regulated fund structure with management, governance and compliance requirements — not a shortcut around personal creditors or tax.',
        pauseAfter: 560,
        scene: P('vccUmbrella', 'c2-vcc', {
          source: 'ACRA \u00b7 VCC Act 2018 \u00a729 \u00b7 official VCC Register',
        }),
      },
      {
        vo:
          'Its non-public member register is not the same as invisibility to authorities.',
        pauseAfter: 560,
        voStyle: 'reveal',
        scene: P('vccUmbrella', 'c2-vcc', {
          register: true,
          source: 'ACRA \u00b7 VCC Act 2018 \u00a729 \u00b7 official VCC Register',
        }),
      },
      {
        vo:
          'There is no universally superior jurisdiction. There is a structure that fits a particular purpose — and a cost to maintaining that fit.',
        pauseAfter: 600,
        scene: P('host', 'c2-fit', {
          stage: 'spot',
          gesture: 'shrug',
          headline: 'No universally\nsuperior jurisdiction.',
          sub: 'There is a structure that fits a purpose \u2014 and a cost to maintaining the fit.',
          kicker: 'LAYER ONE \u00b7 THE FIT TEST',
        }),
      },
      {
        vo:
          'The first test of resilience is therefore not how many countries appear on your statements. It is whether you understand what each country, account and currency is actually doing.',
        pauseAfter: 640,
        voStyle: 'reveal',
        scene: P('bigText', 'c2-firsttest', {
          lines: ['NOT THE COUNT.', 'THE ANSWER.'],
        }),
      },
      {
        vo:
          'But knowing where an asset sits is not enough. You also need to know what, legally, you own.',
        pauseAfter: 820,
        voStyle: 'reveal',
        scene: P('bigText', 'c2-transition', {
          lines: ['WHERE IT SITS', '≠ WHAT YOU OWN'],
        }),
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 03 | CUSTODY AND COUNTERPARTY RISK — 05:20–09:25
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch3',
    title: 'Custody and counterparty risk',
    beats: [
      {
        vo:
          'A bank deposit and a security held in custody are not the same contract. A deposit generally makes you a creditor of the bank. Properly segregated custody assets are different: the institution holds assets for the client.',
        pauseAfter: 560,
        scene: P('custodySplit', 'c3-contracts', {}),
      },
      {
        vo:
          'That distinction matters. So do the details. In the United States, FDIC insurance covers eligible deposits at insured banks, within applicable limits and ownership categories. It does not insure stocks, bonds or mutual funds merely because a bank sold them.',
        pauseAfter: 520,
        scene: P('custodySplit', 'c3-contracts', {
          fdic: true,
          source: 'FDIC \u00b7 SIPC \u00b7 FINRA \u00b7 SEC Rule 15c3-3',
        }),
      },
      // U8a (Part 3 — break the custody chapter's data-run of 3): the run
      // custodySplit -> custodySplit -> statCards was three consecutive
      // data-led stagings — the exact anchor sameness the rotation lint
      // exists to prevent. One statement beat now splits the run: the
      // beat's own first sentence ("SIPC serves a different function.")
      // becomes the SIPC vs-FDIC slam, script text verbatim, no new words.
      {
        vo: 'SIPC serves a different function.',
        pauseAfter: 520,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c3-sipc-statement', {
          lines: ['SIPC', '\u2260 FDIC.'],
        }),
      },
      {
        vo:
          'It addresses missing cash and securities when a member brokerage fails, subject to its rules and limits. The familiar limit is 500,000 dollars per customer in a qualifying capacity, including up to 250,000 dollars for cash claims.',
        pauseAfter: 560,
        scene: P('statCards', 'c3-sipc', {
          sceneTitle: 'The guarantee, plainly',
          source: 'SIPC \u00b7 what SIPC protects',
          cards: [
            { big: '$500,000', label: 'SIPC limit \u00b7 per customer', tone: 'gold' },
            { big: '$250,000', label: 'the cash share', tone: 'up' }, // F-30 panel round 2: a standalone caption that fits its chip (the long form wrapped past its 2-row cap)
            { big: 'NO GUARANTEE', label: 'not against market losses', tone: 'down' },
          ],
        }),
      },
      {
        vo:
          'But that is not a guarantee that a portfolio of any size will be made whole. It does not protect against market losses. And customer assets are normally subject to segregation requirements; it is misleading to describe every U.S. broker as simply mixing client investments with its own trading book.',
        pauseAfter: 560,
        scene: P('host', 'c3-segregation', {
          stage: 'spot',
          expression: 'serious', gesture: 'present', // UP-D
          headline: 'Segregation is the rule,\nnot the exception.',
          sub: 'The details decide what happens when an intermediary fails.',
          kicker: 'LAYER TWO \u00b7 CUSTODY & COUNTERPARTIES',
        }),
      },
      {
        vo:
          'The right question is not just: \u201cIs there insurance?\u201d It is: \u201cWhat is the legal status of this asset, where is it held, and what happens if an intermediary fails — or the records are wrong?\u201d',
        pauseAfter: 720,
        voStyle: 'quote',
        scene: P('quoteCard', 'c3-question', {
          kicker: 'THE RIGHT QUESTION',
          lines: [
            'What is the legal status of this asset, where is it held, and what happens if an intermediary fails \u2014 or the records are wrong?',
          ],
          icon: 'shield',
        }),
      },
      {
        vo:
          'Switzerland provides a useful example of the distinction. FINMA explains that custody assets such as shares and fund units are excluded from a failed bank\u2019s bankruptcy estate and returned to clients. That is different from protection for the cash deposit itself. But legal segregation is not a promise of instant access. Nor does it eliminate fraud, operational errors or problems elsewhere in the custody chain.',
        pauseAfter: 600,
        scene: P('custodySplit', 'c3-swiss', {
          swiss: true,
          source: 'FINMA \u00b7 depositor protection',
        }),
      },
      // U8a (Part 3 — the anchor lint's OWN named run): c3-swiss ->
      // c3-product -> c3-at1 was three consecutive data-led stagings. The
      // productLayers beat's own closing sentence ("The account may look
      // like one balance. Legally, it can contain several different
      // risks.") becomes the statement slam between them — script text
      // verbatim, the run breaks.
      {
        vo: 'The account may look like one balance. Legally, it can contain several different risks.',
        pauseAfter: 560,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c3-balance-statement', {
          lines: ['ONE BALANCE.', 'SEVERAL RISKS.'],
        }),
      },
      {
        vo:
          'Then there is the exposure hidden inside the product. A structured note can contain a claim on its issuer. A derivative introduces contractual and collateral exposures. A securities-based loan can permit the use of pledged collateral under its terms.',
        pauseAfter: 640,
        scene: P('productLayers', 'c3-product', {}),
      },
      {
        vo:
          'Credit Suisse\u2019s Additional Tier 1 bonds make that concrete. In March 2023, FINMA ordered their write-down, citing contractual provisions and emergency legislation. In October 2025, a Swiss court overturned that order in a partial decision; FINMA said it would appeal.',
        pauseAfter: 700,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('at1Timeline', 'c3-at1', {
          source: 'FINMA \u00b7 23 Mar 2023 and 15 Oct 2025 announcements',
        }),
      },
      {
        vo:
          'This is not a claim about the final outcome of every bondholder\u2019s case. The lesson is narrower: a familiar bank name did not make the instrument risk-free. Its terms and the resolution framework mattered.',
        pauseAfter: 620,
        voStyle: 'calm',
        scene: P('host', 'c3-lesson', {
          stage: 'spot',
          gesture: 'think',
          headline: 'A familiar name\ndid not make it risk-free.',
          sub: 'The terms and the framework mattered \u2014 not the logo.',
          kicker: 'LAYER TWO \u00b7 THE AT1 LESSON',
        }),
      },
      {
        vo:
          'So what can you actually control? First, map concentrations by legal institution — not just by brand. Two accounts may still depend on the same underlying custodian or banking group. Second, distinguish deposits, custodied securities, fund interests and unsecured contractual claims. Third, understand collateral, rehypothecation, settlement and withdrawal provisions before you need them. And fourth, make a second custodian operationally useful. An account that exists but cannot receive assets, authenticate the right people or execute instructions during a disruption is not much of a backup.',
        pauseAfter: 700,
        scene: P('controlChecklist', 'c3-controls', {}),
      },
      {
        vo:
          'There is no evidence-based rule that every family needs five, ten or fifteen custodians. The right number is the smallest arrangement that addresses the actual dependencies without creating an operational burden you cannot manage.',
        pauseAfter: 600,
        scene: P('host', 'c3-number', {
          stage: 'spot',
          gesture: 'count1',
          headline: 'The smallest arrangement\nthat actually works.',
          sub: 'No rule exists \u2014 only the family\u2019s actual dependencies.',
          kicker: 'LAYER TWO \u00b7 THE RIGHT NUMBER',
        }),
      },
      {
        vo:
          'The objective is not to eliminate counterparty risk. That is impossible. It is to stop discovering your largest counterparty exposure after something goes wrong.',
        pauseAfter: 860,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c3-objective', {
          lines: ['STOP DISCOVERING IT', 'AFTER THE FACT.'],
        }),
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 04 | LEGAL ASSET PROTECTION — 09:25–13:20
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch4',
    title: 'Legal asset protection',
    beats: [
      {
        vo:
          'Legal protection is where financial content most often becomes irresponsible. An offshore trust is sometimes presented as a wall between a family and the rest of the world. That is not how serious planning works.',
        pauseAfter: 640,
        scene: P('host', 'c4-intro', {
          stage: 'spot',
          expression: 'serious', gesture: 'present', // UP-D
          entrance: 'walk',
          headline: 'Protection is designed \u2014\nnot purchased.',
          sub: 'An offshore trust is not a wall around a family.',
          kicker: 'LAYER THREE \u00b7 LEGAL PROTECTION',
        }),
      },
      {
        vo:
          'Start with the exposure. Is it professional liability? A personally guaranteed business loan? Property ownership? A future succession dispute? Different problems call for different tools.',
        pauseAfter: 560,
        scene: P('exposureTriage', 'c4-exposure', {}),
      },
      {
        vo:
          'Appropriate liability insurance may be the first layer. Proper entity separation may help isolate business risks. Trusts and estate documents can address ownership, control and succession. Domestic asset-protection trusts and offshore trusts may be relevant in particular circumstances. But none should be selected before the legal problem is defined.',
        pauseAfter: 620,
        scene: P('protectionLadder', 'c4-ladder', {}),
      },
      {
        vo:
          'Timing and intent matter enormously. Moving assets after a claim has arisen can expose the transfer to challenge. In U.S. bankruptcy law, certain transfers to a self-settled trust or similar device can be avoided under a ten-year look-back when the statutory conditions — including actual intent to hinder, delay or defraud a creditor — are met.',
        pauseAfter: 600,
        scene: P('legitLine', 'c4-line', {
          lookback: true,
          source: '11 U.S.C. \u00a7548(e) \u00b7 plus applicable state and other law',
        }),
      },
      {
        vo:
          'That does not mean every transfer into such a trust is automatically invalid. It also does not mean reaching the tenth anniversary makes a questionable transfer safe under every other law.',
        pauseAfter: 560,
        scene: P('legitLine', 'c4-line', {
          lookback: true,
          nuance: true,
          source: '11 U.S.C. \u00a7548(e) \u00b7 plus applicable state and other law',
        }),
      },
      {
        vo:
          'The Anderson case is an even more uncomfortable lesson. The trust was created before the telemarketing scheme at issue. But when a U.S. court ordered repatriation, the settlors argued that the trust\u2019s structure made compliance impossible. The Ninth Circuit affirmed the civil-contempt finding, rejecting their self-created impossibility defense. The offshore location did not remove the court\u2019s power over the people before it.',
        pauseAfter: 760,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('caseFile', 'c4-anderson', {
          source: 'FTC v. Affordable Media, LLC \u00b7 179 F.3d 1228 \u00b7 9th Cir. 1999',
        }),
      },
      {
        vo:
          'That is the distinction worth remembering: difficulty enforcing a judgment against overseas assets is not the same as immunity for the person who controls them.',
        pauseAfter: 820,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c4-distinction', {
          lines: ['DIFFICULTY', '≠ IMMUNITY'],
        }),
      },
      {
        vo:
          'And genuine protection can involve genuinely giving up control. A structure designed to preserve every power for the settlor may weaken the protection that the settlor expects.',
        pauseAfter: 600,
        voStyle: 'calm',
        scene: P('host', 'c4-control', {
          stage: 'spot',
          gesture: 'think',
          headline: 'Genuine protection can mean\ngenuinely giving up control.',
          sub: 'Keeping every power can weaken the protection you expect.',
          kicker: 'LAYER THREE \u00b7 THE CONTROL TRADE',
        }),
      },
      {
        vo:
          'There are other costs: trustee fees, legal review, tax filings, restrictions on distributions and the possibility that insurance exclusions or creditor law defeat the intended result.',
        pauseAfter: 560,
        scene: P('protectionLadder', 'c4-costs', {
          costs: true,
        }),
      },
      {
        vo:
          'Privacy is not secrecy from regulators. Cross-border structures must be reported where required. This discussion is about legitimate planning — not hiding assets, evading tax or defeating lawful claims.',
        pauseAfter: 640,
        voStyle: 'reveal',
        scene: P('bigText', 'c4-privacy', {
          lines: ['PRIVACY', '≠ SECRECY'],
        }),
      },
      {
        vo:
          'So the premium approach is not the most complicated trust. It is the least complicated arrangement that addresses the identified risk, withstands legal scrutiny and can actually be administered.',
        pauseAfter: 720,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c4-premium', {
          lines: ['LEAST COMPLICATED', 'THAT ACTUALLY WORKS.'],
        }),
      },
      {
        vo:
          'Before adding a structure, ask counsel for two answers in writing: what this is intended to protect against, and what it will not protect against. The second answer is often the more valuable one.',
        pauseAfter: 800,
        scene: P('counselQuestions', 'c4-counsel', {}),
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 05 | LIQUIDITY — 13:20–17:35
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch5',
    title: 'Liquidity: the right not to become a forced seller',
    beats: [
      {
        vo:
          'Now we reach the layer that connects everything else: liquidity. Cash is not valuable merely because it earns a yield. It is valuable because it gives you the right not to sell something else at the wrong time.',
        pauseAfter: 760,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c5-right', {
          lines: ['THE RIGHT NOT TO BE', 'A FORCED SELLER.'],
        }),
      },
      {
        vo:
          'But there is no universal percentage that makes a wealthy portfolio resilient. Twenty percent cash could be excessive for one balance sheet and inadequate for another. The correct amount depends on spending, taxes, debt, unfunded commitments and how reliably other assets can produce cash under stress.',
        pauseAfter: 600,
        scene: P('host', 'c5-percent', {
          stage: 'spot',
          gesture: 'present',
          entrance: 'walk',
          headline: 'There is no universal\npercentage.',
          sub: 'Excessive for one balance sheet. Inadequate for another.',
          kicker: 'LAYER FOUR \u00b7 LIQUIDITY',
        }),
      },
      {
        vo:
          'Start with a liquidity calendar. What must be paid over the next twenty-four months? What capital calls could arrive? Which debt can be repriced or withdrawn? Which distributions are contractual — and which are merely expected?',
        pauseAfter: 620,
        scene: P('liquidityCalendar', 'c5-calendar', {}),
      },
      {
        vo:
          'Then stress the assets you are counting on. A private investment can have a reported value without offering immediate exit at that value. Blackstone Real Estate Income Trust\u2019s disclosed repurchase plan, for example, limited aggregate repurchases to 2 percent of net asset value per month and 5 percent per quarter. Those were plan limits — not a promise that every investor could exit on demand.',
        pauseAfter: 620,
        scene: P('gatedExit', 'c5-breit', {
          source: 'BREIT prospectus supplement \u00b7 January 2023 \u00b7 historical example',
        }),
      },
      {
        vo:
          'That is not a criticism of private markets. Illiquidity can be part of the return proposition. The mistake is treating an illiquid asset as though it were the emergency reserve.',
        pauseAfter: 640,
        voStyle: 'calm',
        scene: P('host', 'c5-mistake', {
          stage: 'spot',
          gesture: 'leanIn',
          headline: 'Illiquidity can be part\nof the return.',
          sub: 'Never treat an illiquid asset as the reserve.',
          kicker: 'LAYER FOUR \u00b7 THE REAL MISTAKE',
        }),
      },
      {
        vo:
          'Even government bonds can create a liquidity problem when they are embedded in leverage. During the United Kingdom\u2019s 2022 gilt-market episode, falling bond prices generated collateral pressures for leveraged liability-driven investment strategies. Forced selling contributed to a self-reinforcing market dysfunction, prompting a temporary Bank of England backstop.',
        pauseAfter: 620,
        scene: P('chartJourney', 'c5-gilts', {
          title: 'UK 10-year gilt yield \u00b7 the 2022 episode',
          source: 'Bank of England \u00b7 Quarterly Bulletin, November 2023',
          yFormat: 'pct',
          points: [
            [0, 1.8], [2, 1.9], [4, 2.1], [6, 2.0], [8, 2.2], [10, 2.1],
            [12, 2.4], [14, 2.9], [16, 3.5], [17, 4.1], [18, 4.6],
            [20, 4.1], [22, 3.7], [24, 3.4], [26, 3.3], [28, 3.6],
            [30, 3.9], [32, 3.8], [34, 3.7], [36, 3.9], [38, 4.1], [40, 4.2],
          ],
          annotations: [
            { at: 8, label: 'mini-budget \u00b7 Sept 2022', tone: 'down', dy: 46 },
            { at: 18, label: 'collateral spiral \u00b7 LDI', tone: 'down', dy: 64 },
            { at: 24, label: 'BoE backstop', tone: 'gold', dy: 78 },
          ],
          xLabels: [
            { at: 0, label: 'SEP 22' },
            { at: 13, label: 'OCT' },
            { at: 26, label: 'NOV' },
            { at: 40, label: 'DEC 22', anchor: 'end' },
          ],
          peakBand: { from: 16, to: 21, label: 'the dysfunction window' },
        }),
      },
      {
        vo:
          'The lesson is not \u201cgovernment bonds are unsafe.\u201d It is that the quality of an asset and the liquidity of the structure holding it are different questions.',
        pauseAfter: 760,
        voStyle: 'reveal',
        scene: P('bigText', 'c5-lesson', {
          lines: ['ASSET QUALITY', '≠ STRUCTURE LIQUIDITY'],
        }),
      },
      {
        vo:
          'Borrowing against a portfolio requires the same discipline. Suppose ten million dollars of collateral supports a three-million-dollar loan. The loan-to-value ratio is 30 percent. If the collateral falls 30 percent, it is worth seven million. The debt is still three million. The ratio rises to approximately 42.9 percent — before additional interest or other changes. If a lender\u2019s limit were 40 percent, that decline could create a collateral problem even without a missed payment. Forty percent is an illustration, not a universal threshold.',
        pauseAfter: 700,
        voStyle: 'calm',
        scene: P('ltvMath', 'c5-ltv', {}),
      },
      {
        vo:
          'A securities-backed loan can defer a sale and potentially defer a taxable realization. It does not make the tax disappear, and it does not create free liquidity. You still owe interest and principal. Collateral values, eligibility and lending terms can change.',
        pauseAfter: 560,
        scene: P('host', 'c5-sbl', {
          stage: 'chartstand',
          gesture: 'heroExplain',
          headline: 'A loan defers the sale.\nIt does not create free liquidity.',
          sub: 'Interest and principal are still owed.',
          kicker: 'LAYER FOUR \u00b7 SECURITIES-BACKED LINES',
        }),
      },
      {
        vo:
          'Used carefully, leverage can bridge a timing mismatch. Used aggressively, it converts a market decline into a deadline.',
        pauseAfter: 840,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c5-deadline', {
          lines: ['A MARKET DECLINE', 'INTO A DEADLINE.'],
        }),
      },
      {
        vo:
          'A useful framework separates operating liquidity, funding for known or contingent obligations, and optional opportunity capital. The first two protect decisions. The third should never compete with them.',
        pauseAfter: 620,
        scene: P('liquidityBuckets', 'c5-buckets', {}),
      },
      {
        vo:
          'And \u201ccash-like\u201d is not a legal category. A bank deposit, a money-market fund and a short-duration bond fund have different risks, settlement arrangements and protections.',
        pauseAfter: 600,
        scene: P('cashLike', 'c5-cashlike', {}),
      },
      {
        vo:
          'The real liquidity number is not the gross value of your liquid assets. It is what remains accessible after haircuts, taxes, restrictions and simultaneous obligations. That is the number that tells you whether you can wait.',
        pauseAfter: 820,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('netLiquid', 'c5-net', {}),
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 06 | THE COMBINED STRESS TEST — 17:35–20:15
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch6',
    title: 'The combined stress test',
    beats: [
      {
        vo:
          'Here is a practical exercise that follows from this research. Not a new allocation. A one-page exposure map. List the entities, beneficial owners, custodians, currencies, guarantees, commitments and decision-makers. Then run one combined scenario — not four comfortable, separate ones.',
        pauseAfter: 640,
        scene: P('exposureMap', 'c6-map', {}),
      },
      {
        vo:
          'Your principal custodian is unavailable for thirty days. The currency of your major future expenses appreciates against the currency of your assets. Liquid markets fall, private distributions are delayed, and capital calls still arrive. At the same time, the person who normally coordinates everything is unavailable.',
        pauseAfter: 760,
        voStyle: 'urgent',
        dropOut: true,
        scene: P('stressTest', 'c6-stress', {}),
      },
      {
        vo:
          'These are planning assumptions, not forecasts. Their purpose is to reveal dependencies.',
        pauseAfter: 560,
        voStyle: 'calm',
        scene: P('host', 'c6-assumptions', {
          stage: 'spot',
          gesture: 'present',
          headline: 'Planning assumptions,\nnot forecasts.',
          sub: 'Stress the structure — the map of what depends on what.',
          kicker: 'THE COMBINED STRESS TEST',
        }),
      },
      {
        vo:
          'Now answer four questions. Who can legally authorize a transfer? Which account can meet the next obligation without a forced sale? Which adviser reconciles the tax, legal and investment consequences? And who has the authority — and the information — to act if the principal cannot?',
        pauseAfter: 860,
        voStyle: 'reveal',
        scene: P('exposureMap', 'c6-questions', {
          questions: true,
        }),
      },
      {
        vo:
          'This is where a family office, an outsourced coordinator or simply a disciplined adviser team can create value. Not by adding complexity for its own sake, but by making sure the pieces work together.',
        pauseAfter: 560,
        scene: P('host', 'c6-team', {
          stage: 'spot',
          gesture: 'heroExplain',
          headline: 'The pieces\nhave to work together.',
          sub: 'The value is coordination, not complexity.',
          kicker: 'THE COMBINED STRESS TEST \u00b7 GOVERNANCE',
        }),
      },
      {
        vo:
          'A foreign account is not useful if nobody knows how to access it lawfully. A trust is not useful if its administration no longer matches the family\u2019s circumstances. A liquidity reserve is not useful if it is pledged against the same portfolio that has fallen.',
        pauseAfter: 600,
        scene: P('exposureMap', 'c6-notuseful', {
          notUseful: true,
        }),
      },
      {
        vo:
          'And a beautifully diversified portfolio is not resilient if one missing signature can stop the entire system.',
        pauseAfter: 880,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c6-signature', {
          lines: ['ONE MISSING SIGNATURE', 'CAN STOP IT ALL.'],
        }),
      },
      {
        vo:
          'Bernstein\u2019s research also found an association between formal preparation and confidence: 93 percent of high-confidence families reported plans to prepare the rising generation for leadership, compared with 61 percent of low-confidence families. That is an association — not proof that one caused the other. But it reinforces the importance of preparation beyond the investment portfolio.',
        pauseAfter: 620,
        scene: P('statCards', 'c6-bernstein', {
          sceneTitle: 'The correlation, plainly',
          source: 'Bernstein Private Wealth Management \u00b7 June 2026',
          cards: [
            { big: '93%', label: 'high-confidence families prepare the next generation', tone: 'up' },
            { big: '61%', label: 'low-confidence families do', tone: 'down' },
            { big: 'ASSOCIATION', label: 'not proof of cause', tone: 'gold' },
          ],
        }),
      },
      {
        vo:
          'If you save one thing from this video, save that exposure map and the four questions. If you share it, share it with the person who helps coordinate your financial decisions — not just the person who selects your investments.',
        pauseAfter: 640,
        scene: P('exposureMap', 'c6-save', {
          saveCard: true,
        }),
      },
      {
        vo:
          'And in the comments, without revealing balances or account details: which is hardest to verify in a complex portfolio — legal ownership, access under stress, or liquidity after commitments?',
        pauseAfter: 700,
        scene: P('commentPrompt', 'c6-comment', {
          question: 'Which is hardest to verify?',
          sub: 'Legal ownership \u00b7 access under stress \u00b7 or liquidity after commitments \u2014 without revealing balances or account details.',
        }),
      },
      {
        // U8a companion (the anchor lint's second run — commentPrompt ->
        // host -> host, three consecutive character-led stagings): the
        // closing beat's own headline ("Fewer things / that must go
               // right.") ships as the statement slam instead of a third
        // presenter frame — script text verbatim, the run breaks, and the
        // film's thesis lands as typography before the farewell host.
        vo:
          'Wealth resilience is not about predicting the next crisis. It is about reducing the number of things that must go right for you to keep control of your decisions.',
        pauseAfter: 760,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c6-thesis', {
          lines: ['FEWER THINGS', 'THAT MUST GO RIGHT.'],
        }),
      },
      {
        vo:
          'You cannot control the world. You can control whether one institution, one currency, one legal assumption or one missing signature turns instability into a forced decision.',
        pauseAfter: 1000,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('host', 'c6-close', {
          stage: 'spot',
          gesture: 'heroPresent',
          headline: 'You cannot control the world.\nYou can control the structure.',
          sub: 'None of them should be able to force your decision.',
          kicker: 'WEALTH RESILIENCE \u00b7 WHAT YOU CAN CONTROL',
        }),
      },
      {
        vo: '',
        pauseAfter: 600,
        scene: P('endScreen', 'c6-end', {}),
      },
    ],
  },
];

// ── Upload kit metadata (from the script's packaging notes) ──────────────────
export const TITLE_OPTIONS = [
  'Wealth Resilience in an Unstable World: What You Can Control',
  'The Wealth Risks Your Portfolio Chart Does Not Show',
  'Beyond Asset Allocation: How Complex Wealth Survives Stress',
];

export const DESCRIPTION_BODY =
  'A diversified portfolio can still depend on a small number of institutions, currencies, legal arrangements and decision-makers. This episode examines four controllable layers of wealth resilience \u2014 jurisdiction and currency, custody and counterparty risk, legal asset protection, and liquidity \u2014 and then puts them through one combined stress test.\n\nAlong the way: what Bernstein\u2019s 2026 research on 107 ultra-high-net-worth families actually found, the FBAR/FATCA/PFIC reporting tripwires for Americans, what a Singapore VCC is and is not, the Credit Suisse AT1 timeline, the FTC v. Affordable Media lesson on offshore trusts, BREIT\u2019s repurchase limits, the 2022 UK gilt episode, and a worked loan-to-value example \u2014 each with its source on screen.';

export const DESCRIPTION_TAIL =
  'Educational content only; not investment, legal or tax advice. Structures and reporting obligations depend on residence, citizenship, ownership and applicable law \u2014 consult qualified professionals. Sources and important qualifications are listed below.\n\nFull evidence register (S1\u2013S19): Bernstein \u00b7 IMF COFER \u00b7 IRS/FinCEN \u00b7 ACRA & Singapore VCC Act \u00b7 FDIC \u00b7 SIPC \u00b7 FINRA \u00b7 SEC Rule 15c3-3 \u00b7 FINMA \u00b7 11 U.S.C. \u00a7548(e) \u00b7 FTC v. Affordable Media \u00b7 BREIT \u00b7 Bank of England.\n\nSubscribe for measured, source-linked breakdowns of how complex wealth actually works \u2192\n\n#WealthResilience #AssetProtection #FamilyOffice';

export const KEY_SOURCES_LINE =
  'Bernstein Private Wealth Management (2026) \u00b7 IMF COFER \u00b7 IRS & FinCEN \u00b7 ACRA \u00b7 Variable Capital Companies Act 2018 \u00b7 FDIC \u00b7 SIPC \u00b7 FINRA \u00b7 SEC Rule 15c3-3 \u00b7 FINMA \u00b7 U.S. Bankruptcy Code \u00a7548(e) \u00b7 FTC v. Affordable Media, LLC \u00b7 BREIT \u00b7 Bank of England';

export const TAGS = [
  'wealth management', 'wealth resilience', 'asset protection', 'offshore trust',
  'jurisdiction risk', 'custody risk', 'counterparty risk', 'liquidity management',
  'family office', 'UHNW', 'FBAR', 'FATCA', 'PFIC', 'SIPC', 'Credit Suisse AT1',
  'Singapore VCC', 'securities-based loan', 'portfolio stress test',
];

export const PINNED_COMMENT =
  'Without revealing balances or account details: which is hardest to verify in a complex portfolio \u2014 legal ownership, access under stress, or liquidity after commitments? If you coordinate a family office or adviser team, what would you add to the exposure map?\n\nFull evidence register with every source used in this video: [link]';

export const NEXT_VIDEO_DEFAULT =
  'Why Does Everyone Feel Broke When the Stock Market Is at Record Highs?';

export const VIDEO_TITLE = 'Wealth Resilience in an Unstable World: What You Can Control';

export function totalBeats(): number {
  return SCRIPT.reduce((n, c) => n + c.beats.length, 0);
}

/**
 * WR: the first-upload cut — the shorter 9-12 minute edit for the channel's
 * first uploads (cold open + custody + the LTV math + the stress test),
 * built from the same beats. The default render is always the FULL script.
 */
export const FIRST_UPLOAD_CUT: ChapterSpec[] = [
  SCRIPT[0],                       // the cold open (the U1 hook + the 2-in-3 stat)
  // U7 (December 2026 review — CONCRETE-FIRST ORDER): the cut's most
  // concrete chapter (the LTV math — a house, a loan, a number) moves up
  // to second; the abstract custody lesson follows it. The Overseeros
  // hook study's confirm -> progress -> open arc: the hook confirms, the
  // LTV math progresses with tangible numbers, custody opens the
  // counterparty question, the stress test pays it off. voiceKeyCi pins
  // each chapter's VO-cache key namespace to its PREVIOUS cut position —
  // the reorder re-times nothing and re-fetches nothing.
  {
    id: 'cut-liquidity',
    title: 'Borrowing against a portfolio',
    voiceKeyCi: 2,
    beats: [
      SCRIPT[4].beats[0],          // the forced-seller payoff
      SCRIPT[4].beats[7],          // the LTV math
      SCRIPT[4].beats[9],          // a market decline into a deadline
    ],
  },
  { ...SCRIPT[2], voiceKeyCi: 1 }, // custody & counterparty risk
  { ...SCRIPT[5], voiceKeyCi: 3 }, // the combined stress test
];
