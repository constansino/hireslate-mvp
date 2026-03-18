import { jsonrepair } from "jsonrepair";

const SYSTEM_PROMPT = `You are HireSlate, a recruiting operations assistant for founders, recruiters, and hiring agencies.

Return strict JSON with this shape:
{
  "snapshot": {
    "role": "string",
    "seniority": "string",
    "candidateSummary": "string"
  },
  "scorecard": {
    "relevance": 1,
    "execution": 1,
    "communication": 1,
    "risk": 1,
    "overall": 1
  },
  "strengths": ["string", "string", "string"],
  "concerns": ["string", "string", "string"],
  "decision": {
    "recommendation": "strong_yes|yes|maybe|no",
    "reason": "string"
  },
  "interviewQuestions": ["string", "string", "string", "string", "string"],
  "referenceChecks": ["string", "string", "string"],
  "candidateEmail": {
    "subject": "string",
    "body": "string"
  },
  "servicePitch": {
    "offer": "string",
    "priceIdea": "string",
    "upsell": "string"
  }
}

Rules:
- Base judgment only on the supplied job description and candidate text.
- Be commercially useful for screening, not generic career coaching.
- If evidence is weak, reflect that in concerns and recommendation.
- Return valid JSON only.`;

const APP_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>HireSlate</title>
    <style>
      :root {
        --bg: #f5efe7;
        --bg2: #eef3ec;
        --panel: rgba(255,255,255,0.86);
        --ink: #17211b;
        --muted: #616962;
        --line: rgba(23,33,27,0.12);
        --brand: #23574b;
        --accent: #9f5a32;
        --shadow: 0 22px 60px rgba(23,33,27,0.12);
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: Georgia, "Times New Roman", serif;
        color: var(--ink);
        background:
          radial-gradient(circle at top left, rgba(159,90,50,0.18), transparent 24%),
          radial-gradient(circle at top right, rgba(35,87,75,0.18), transparent 25%),
          linear-gradient(135deg, var(--bg), var(--bg2));
      }
      .page {
        width: min(1180px, calc(100vw - 32px));
        margin: 0 auto;
        padding: 24px 0 60px;
      }
      .hero, .panel, .result {
        background: var(--panel);
        border: 1px solid var(--line);
        box-shadow: var(--shadow);
        backdrop-filter: blur(14px);
      }
      .hero {
        border-radius: 30px;
        padding: 28px;
      }
      .hero-top {
        display: flex;
        justify-content: space-between;
        gap: 16px;
        align-items: center;
      }
      .brand {
        text-transform: uppercase;
        letter-spacing: 0.18em;
        font-size: 0.92rem;
      }
      .badge {
        display: inline-block;
        padding: 8px 12px;
        border-radius: 999px;
        background: rgba(35,87,75,0.08);
        color: var(--brand);
        font-size: 0.86rem;
      }
      .hero-grid {
        display: grid;
        grid-template-columns: 1.08fr 0.92fr;
        gap: 24px;
        align-items: end;
        margin-top: 20px;
      }
      h1 {
        margin: 12px 0;
        font-size: clamp(2.6rem, 5.5vw, 5rem);
        line-height: 0.96;
        max-width: 11ch;
      }
      .lead {
        max-width: 58ch;
        line-height: 1.65;
        color: var(--muted);
      }
      .points {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
        margin-top: 22px;
      }
      .point {
        padding: 14px;
        border-radius: 18px;
        background: rgba(255,255,255,0.58);
        border: 1px solid rgba(23,33,27,0.08);
      }
      .point strong { display:block; margin-bottom:6px; }
      .pricebox {
        border-radius: 26px;
        padding: 22px;
        color: #fff9f0;
        background: linear-gradient(180deg, rgba(23,33,27,0.97), rgba(35,87,75,0.95));
      }
      .price {
        font-size: 2.9rem;
        margin: 8px 0;
      }
      .layout {
        display: grid;
        grid-template-columns: 0.98fr 1.02fr;
        gap: 20px;
        margin-top: 20px;
      }
      .panel {
        border-radius: 28px;
        padding: 24px;
      }
      .sub {
        color: var(--muted);
        margin: 0 0 20px;
        line-height: 1.6;
      }
      form { display:grid; gap:14px; }
      label { display:grid; gap:8px; font-size:0.96rem; }
      input, textarea {
        width: 100%;
        padding: 14px 16px;
        border-radius: 18px;
        border: 1px solid rgba(23,33,27,0.12);
        background: rgba(255,255,255,0.9);
        font: inherit;
      }
      textarea { min-height: 120px; resize: vertical; }
      .row { display:flex; gap:12px; flex-wrap:wrap; }
      button, .ghost {
        appearance:none;
        border:0;
        border-radius:999px;
        padding:14px 18px;
        font: inherit;
        cursor:pointer;
      }
      button { background: var(--brand); color: white; }
      .ghost { background: rgba(159,90,50,0.10); color: var(--accent); }
      button[disabled] { opacity:0.7; cursor:progress; }
      .results { display:grid; gap:14px; }
      .result { border-radius:22px; padding:18px; }
      .pill {
        display:inline-block;
        margin:0 8px 8px 0;
        padding:6px 10px;
        border-radius:999px;
        background: rgba(35,87,75,0.08);
        color: var(--brand);
        font-size:0.84rem;
      }
      .mini { color: var(--muted); font-size:0.93rem; }
      ul, ol { margin:0; padding-left:20px; }
      li + li { margin-top:8px; }
      .loading, .error { display:none; }
      .loading { color: var(--brand); }
      .error { color: #8a1f1f; }
      @media (max-width: 920px) {
        .hero-grid, .layout, .points { grid-template-columns: 1fr; }
        h1 { max-width:none; }
      }
    </style>
  </head>
  <body>
    <div class="page">
      <section class="hero">
        <div class="hero-top">
          <div class="brand">HireSlate</div>
          <div class="badge">AI screening pack generator</div>
        </div>
        <div class="hero-grid">
          <div>
            <div class="badge">Built for recruiters, founders, hiring agencies</div>
            <h1>Turn a JD and resume into a screening decision.</h1>
            <p class="lead">HireSlate converts a role description and candidate background into a usable hiring packet: match score, red flags, strengths, interview questions, reference-check prompts, a next-step email, and a recommendation your team can act on.</p>
            <div class="points">
              <div class="point"><strong>Faster screening</strong><span class="mini">Move from raw resume review to structured decision in one pass.</span></div>
              <div class="point"><strong>Better interviews</strong><span class="mini">Generate questions tied to gaps and proof points, not generic prompts.</span></div>
              <div class="point"><strong>Easy to monetize</strong><span class="mini">Sell per recruiter, per seat, or as an agency screening add-on.</span></div>
            </div>
          </div>
          <aside class="pricebox">
            <small>Suggested pricing</small>
            <div class="price">$49<span style="font-size:1rem">/seat</span></div>
            <p class="mini" style="color:rgba(255,249,240,0.82)">Entry tier for boutique recruiting and founder-led hiring. Upsell multi-candidate comparison, scorecard templates, and ATS integrations.</p>
          </aside>
        </div>
      </section>

      <section class="layout">
        <section class="panel">
          <h2>Generate Screening Pack</h2>
          <p class="sub">Paste the job description and the candidate background, resume text, or interview notes. HireSlate will produce a structured screening brief.</p>
          <form id="hireForm">
            <label>
              Job description
              <textarea name="job" placeholder="Paste the role requirements, responsibilities, and must-haves." required></textarea>
            </label>
            <label>
              Candidate background or resume
              <textarea name="candidate" placeholder="Paste the candidate profile, resume text, LinkedIn summary, or recruiter notes." required></textarea>
            </label>
            <div class="row">
              <button id="submitBtn" type="submit">Generate Pack</button>
              <button id="demoBtn" type="button" class="ghost">Load demo brief</button>
            </div>
            <div class="loading" id="loading">Scoring candidate fit and preparing interview packet...</div>
            <div class="error" id="error"></div>
          </form>
        </section>

        <section class="panel">
          <h2>Live Output</h2>
          <p class="sub">Structured for real recruiting ops, not generic resume advice.</p>
          <div id="empty" class="results">
            <div class="result">
              <h3>No screening pack yet</h3>
              <p class="mini">Run the generator to get scorecards, recommendation, interview questions, reference checks, and a candidate email.</p>
            </div>
          </div>
          <div id="results" class="results" hidden></div>
        </section>
      </section>
    </div>

    <script>
      const form = document.getElementById("hireForm");
      const submitBtn = document.getElementById("submitBtn");
      const demoBtn = document.getElementById("demoBtn");
      const loading = document.getElementById("loading");
      const error = document.getElementById("error");
      const empty = document.getElementById("empty");
      const results = document.getElementById("results");

      demoBtn.addEventListener("click", () => {
        form.job.value = "Hiring a senior product marketer for a B2B SaaS. Must have owned messaging, launched product campaigns, worked closely with sales, and turned customer research into positioning. Needs strong writing, analytics comfort, and experience at a startup with lean resources.";
        form.candidate.value = "Candidate spent 4 years at a Series A SaaS company as product marketing manager. Led 3 launches, built sales enablement decks, ran customer interviews, rewrote homepage messaging, and partnered with lifecycle marketing. Strong writing samples, basic SQL, limited enterprise experience, no direct team management.";
      });

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        submitBtn.disabled = true;
        loading.style.display = "block";
        error.style.display = "none";

        try {
          const payload = Object.fromEntries(new FormData(form).entries());
          const response = await fetch("/api/screen", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload)
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Generation failed");
          render(data);
          empty.hidden = true;
          results.hidden = false;
        } catch (err) {
          error.textContent = err.message || "Unknown error";
          error.style.display = "block";
        } finally {
          submitBtn.disabled = false;
          loading.style.display = "none";
        }
      });

      function escapeHtml(value) {
        return String(value)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      }

      function list(items) {
        return "<ol>" + items.map((item) => "<li>" + escapeHtml(item) + "</li>").join("") + "</ol>";
      }

      function render(data) {
        const score = data.scorecard || {};
        results.innerHTML = [
          '<div class="result"><h3>Snapshot</h3>' +
          '<div class="pill">' + escapeHtml(data.snapshot.role) + '</div>' +
          '<div class="pill">' + escapeHtml(data.snapshot.seniority) + '</div>' +
          '<div class="pill">' + escapeHtml(data.snapshot.candidateSummary) + '</div></div>',
          '<div class="result"><h3>Scorecard</h3><p class="mini">Relevance: ' + escapeHtml(score.relevance) + ' / 10 | Execution: ' + escapeHtml(score.execution) + ' / 10 | Communication: ' + escapeHtml(score.communication) + ' / 10 | Risk: ' + escapeHtml(score.risk) + ' / 10 | Overall: ' + escapeHtml(score.overall) + ' / 10</p><p><strong>Recommendation:</strong> ' + escapeHtml(data.decision.recommendation) + '</p><p>' + escapeHtml(data.decision.reason) + '</p></div>',
          '<div class="result"><h3>Strengths</h3>' + list(data.strengths || []) + '<p style="margin-top:12px"><strong>Concerns</strong></p>' + list(data.concerns || []) + '</div>',
          '<div class="result"><h3>Interview Questions</h3>' + list(data.interviewQuestions || []) + '</div>',
          '<div class="result"><h3>Reference Checks</h3>' + list(data.referenceChecks || []) + '</div>',
          '<div class="result"><h3>Candidate Email</h3><p><strong>Subject:</strong> ' + escapeHtml(data.candidateEmail.subject) + '</p><p>' + escapeHtml(data.candidateEmail.body) + '</p></div>',
          '<div class="result"><h3>Monetization</h3><p><strong>Offer:</strong> ' + escapeHtml(data.servicePitch.offer) + '</p><p><strong>Price idea:</strong> ' + escapeHtml(data.servicePitch.priceIdea) + '</p><p><strong>Upsell:</strong> ' + escapeHtml(data.servicePitch.upsell) + '</p></div>'
        ].join("");
      }
    </script>
  </body>
</html>`;

function json(data, init = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...(init.headers || {})
    }
  });
}

function extractJson(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Model did not return JSON");
  try {
    return JSON.parse(match[0]);
  } catch {
    return JSON.parse(jsonrepair(match[0]));
  }
}

function clampScore(value, fallback) {
  const num = Number(value);
  if (Number.isFinite(num)) return Math.max(1, Math.min(10, Math.round(num)));
  return fallback;
}

function normalizePack(source, input) {
  const s = source || {};
  return {
    snapshot: {
      role: s.snapshot?.role || "Role inferred from job description",
      seniority: s.snapshot?.seniority || "Unclear seniority",
      candidateSummary: s.snapshot?.candidateSummary || "Candidate has some relevant signals but needs structured evaluation."
    },
    scorecard: {
      relevance: clampScore(s.scorecard?.relevance, 7),
      execution: clampScore(s.scorecard?.execution, 7),
      communication: clampScore(s.scorecard?.communication, 6),
      risk: clampScore(s.scorecard?.risk, 5),
      overall: clampScore(s.scorecard?.overall, 6)
    },
    strengths: Array.isArray(s.strengths) && s.strengths.length ? s.strengths : [
      "The candidate background appears materially relevant to the role.",
      "There is at least some evidence of direct execution, not just adjacent exposure.",
      "The profile offers enough signal to justify a structured interview."
    ],
    concerns: Array.isArray(s.concerns) && s.concerns.length ? s.concerns : [
      "Some required capabilities are implied rather than proven.",
      "Scope or seniority may not perfectly match the job needs.",
      "The resume text alone does not remove all execution risk."
    ],
    decision: {
      recommendation: ["strong_yes", "yes", "maybe", "no"].includes(s.decision?.recommendation) ? s.decision.recommendation : "maybe",
      reason: s.decision?.reason || "There is enough relevant overlap to continue, but the next interview should validate the biggest execution and scope gaps."
    },
    interviewQuestions: Array.isArray(s.interviewQuestions) && s.interviewQuestions.length ? s.interviewQuestions : [
      "Walk me through the most relevant project you owned from start to finish.",
      "Where did you personally drive results versus support another lead?",
      "What is the strongest proof that you can execute this role with limited resources?",
      "Which part of this job would stretch you most in the first 90 days?",
      "How would a former manager describe your strongest and weakest operating habits?"
    ],
    referenceChecks: Array.isArray(s.referenceChecks) && s.referenceChecks.length ? s.referenceChecks : [
      "What kind of ownership did this person reliably handle without supervision?",
      "Where did this candidate create measurable impact rather than just participate?",
      "What role context would set this person up to succeed or fail fastest?"
    ],
    candidateEmail: {
      subject: s.candidateEmail?.subject || "Next step in the interview process",
      body: s.candidateEmail?.body || "Thanks for your interest. We reviewed your background and would like to move to the next step so we can better understand your experience and fit for the role. We will share timing details shortly."
    },
    servicePitch: {
      offer: s.servicePitch?.offer || "AI screening packs for founder-led hiring, recruiting agencies, and lean talent teams.",
      priceIdea: s.servicePitch?.priceIdea || "$49/seat/month for screening packs, then premium tiers for scorecard templates and candidate comparisons.",
      upsell: s.servicePitch?.upsell || "Multi-candidate ranking, ATS integration, team calibration templates, and interview debrief automation."
    }
  };
}

async function generatePack(input, env) {
  const response = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
    temperature: 0.45,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Job description:
${input.job}

Candidate background:
${input.candidate}`
      }
    ]
  });

  return normalizePack(extractJson(response.response || "{}"), input);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response(APP_HTML, {
        headers: { "content-type": "text/html; charset=utf-8" }
      });
    }

    if (request.method === "POST" && url.pathname === "/api/screen") {
      try {
        const body = await request.json();
        const input = {
          job: String(body.job || "").trim().slice(0, 5000),
          candidate: String(body.candidate || "").trim().slice(0, 5000)
        };

        if (!input.job || !input.candidate) {
          return json({ error: "Job description and candidate text are required" }, { status: 400 });
        }

        const pack = await generatePack(input, env);
        return json(pack);
      } catch (error) {
        return json(
          { error: error instanceof Error ? error.message : "Unknown server error" },
          { status: 500 }
        );
      }
    }

    return new Response("Not found", { status: 404 });
  }
};
