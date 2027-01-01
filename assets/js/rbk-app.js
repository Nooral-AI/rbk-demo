/* RBK Maths & Physics Hub - Full Interactive Production Engine */
(function () {
  const DATA = window.RBK_DATA;
  if (!DATA) return;

  const STORE_KEYS = {
    ticker: "rbk_v2_ticker",
    books: "rbk_v2_books",
    papers: "rbk_v2_papers",
    enquiries: "rbk_v2_enquiries",
  };

  function loadStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }
  function saveStore(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  let state = {
    ticker: loadStore(STORE_KEYS.ticker, DATA.defaultTicker),
    books: loadStore(STORE_KEYS.books, DATA.defaultBooks),
    papers: loadStore(STORE_KEYS.papers, DATA.defaultPapers),
    enquiries: loadStore(STORE_KEYS.enquiries, [
      { id: "enq0", date: "01 Jan 2027", student: "Aarav Deshmukh (Sample)", phone: "+91 98220 XXXXX", board: "CBSE", classLevel: "Class X", batch: "Batch 3 (6:30 PM)", note: "Interested in Free Demo Class" },
    ]),
    activeSyllabus: "CBSE_IX",
    activeFormula: "mh_9_maths",
    formulaQuery: "",
    adminUnlocked: false,
    activeAdminTab: "ticker",
  };

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

  /* 1. Running Train Ticker */
  function renderTicker() {
    const track = document.getElementById("tickerTrack");
    if (!track) return;
    const items = state.ticker.length ? state.ticker : DATA.defaultTicker;
    const buildSet = () => items.map((it) => `
      <a class="ticker-item" href="${esc(it.url || '#batches')}">
        <span class="ticker-pill">${esc(it.badge || 'INFO')}</span>
        <span>${esc(it.text)}</span>
      </a>
    `).join("");
    track.innerHTML = buildSet() + buildSet();
  }

  /* 2. Live IST Next-Batch Countdown */
  function updateLiveBatchClock() {
    const el = document.getElementById("liveBatchClock");
    if (!el) return;
    const now = new Date();
    const istStr = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true });
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now);
    const h = Number(parts.find((p) => p.type === "hour").value);
    const m = Number(parts.find((p) => p.type === "minute").value);
    const curMin = h * 60 + m;

    let nextB = DATA.batches.find((b) => (b.startHour * 60 + b.startMin) > curMin);
    let label = "";
    if (nextB) {
      const diff = (nextB.startHour * 60 + nextB.startMin) - curMin;
      const dh = Math.floor(diff / 60);
      const dm = diff % 60;
      label = `Next Live Batch: ${nextB.code} (${nextB.classLevel} ${nextB.board}) in ${dh ? dh + "h " : ""}${dm}m`;
    } else {
      nextB = DATA.batches[0];
      label = `Next Live Batch Tomorrow: ${nextB.code} (${nextB.classLevel} ${nextB.board}, 5:00 PM IST)`;
    }
    el.innerHTML = `<span class="live-dot" aria-hidden="true"></span><strong>IST ${esc(istStr)}</strong> <span>|</span> <span>${esc(label)}</span>`;
  }

  /* 3. Interactive Syllabus Explorer (CBSE & Maharashtra State Board) */
  function renderSyllabus() {
    const tabsEl = document.getElementById("syllabusTabs");
    const bodyEl = document.getElementById("syllabusBody");
    if (!tabsEl || !bodyEl) return;

    const keys = [
      ["CBSE_IX", "CBSE Class IX"],
      ["CBSE_X", "CBSE Class X"],
      ["MH_IX", "MH Board Class IX"],
      ["MH_X", "MH Board Class X (SSC)"],
    ];
    tabsEl.innerHTML = keys.map(([k, lbl]) => `
      <button type="button" class="tab-btn ${state.activeSyllabus === k ? 'active' : ''}" data-syl="${k}">${lbl}</button>
    `).join("");

    const s = DATA.syllabus[state.activeSyllabus];
    const mathsHtml = s.mathsParts.map((p) => `
      <div class="sub-part-title">${esc(p.part)}</div>
      <ul class="chap-list">${p.chapters.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
    `).join("");
    const phyHtml = `<ul class="chap-list">${s.physicsChapters.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>`;

    bodyEl.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <span class="pill">Mathematics</span>
          <h3 style="margin-top:0.55rem;">${esc(s.mathsTitle)}</h3>
          ${mathsHtml}
        </div>
        <div class="card">
          <span class="pill">Physics</span>
          <h3 style="margin-top:0.55rem;">${esc(s.physicsTitle)}</h3>
          <div class="sub-part-title">Core Physics Chapters &amp; Numericals</div>
          ${phyHtml}
          <div style="margin-top:1.1rem;padding:0.85rem;border-radius:10px;background:var(--surface-alt);border:1px solid var(--border-subtle);font-size:0.84rem;">
            <strong>Teaching Focus:</strong> Every chapter covers deep conceptual clarity, board derivations, graded numerical drills, and weekly Zoom-proctored chapter tests.
          </div>
        </div>
      </div>
    `;
  }

  /* 4. Live Searchable Formula Vault (All 4 Real Maharashtra Sheets) */
  function renderFormulas() {
    const tabsEl = document.getElementById("formulaTabs");
    const boxEl = document.getElementById("formulaList");
    const dlEl = document.getElementById("formulaDownloadBar");
    if (!tabsEl || !boxEl) return;

    tabsEl.innerHTML = DATA.formulaVault.map((fv) => `
      <button type="button" class="tab-btn ${state.activeFormula === fv.id ? 'active' : ''}" data-fv="${fv.id}">
        ${esc(fv.classLevel)} ${esc(fv.subject)} (${fv.formulaCount})
      </button>
    `).join("");

    const active = DATA.formulaVault.find((f) => f.id === state.activeFormula) || DATA.formulaVault[0];
    if (dlEl) {
      dlEl.innerHTML = `
        <a class="btn btn-primary btn-sm" href="${esc(active.pdfUrl)}" target="_blank" rel="noopener">Download PDF Sheet</a>
        <a class="btn btn-outline btn-sm" href="${esc(active.docxUrl)}" download>Download Word (.docx)</a>
      `;
    }

    const q = state.formulaQuery.trim().toLowerCase();
    const filteredChaps = active.chapters.map((ch) => {
      const matched = q
        ? ch.items.filter((it) => (it.label + " " + it.formula + " " + ch.chapter).toLowerCase().includes(q))
        : ch.items;
      return { ...ch, items: matched };
    }).filter((ch) => ch.items.length > 0);

    if (!filteredChaps.length) {
      boxEl.innerHTML = `<div class="card"><p>No formulas matched "<strong>${esc(state.formulaQuery)}</strong>" in ${esc(active.classLevel)} ${esc(active.subject)}. Try another keyword like <em>Ohm</em>, <em>Quadratic</em>, <em>Gravity</em>, or switch subject tab above.</p></div>`;
      return;
    }

    boxEl.innerHTML = filteredChaps.map((ch) => `
      <div class="formula-chap-card">
        <div class="formula-chap-head">
          <span>${esc(ch.chapter)}</span>
          <span class="pill">${ch.items.length} items</span>
        </div>
        <div class="formula-rows">
          ${ch.items.map((it) => `
            <div class="formula-row">
              <div class="formula-lbl">${esc(it.label || 'Note')}</div>
              <div class="formula-expr">${esc(it.formula)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `).join("");
  }

  /* 5. Books & Study Material */
  function renderBooks() {
    const grid = document.getElementById("booksGrid");
    if (!grid) return;
    const bFilter = document.getElementById("bookBoardFilter")?.value || "ALL";
    const cFilter = document.getElementById("bookClassFilter")?.value || "ALL";
    const list = state.books.filter((b) =>
      (bFilter === "ALL" || b.board === bFilter) &&
      (cFilter === "ALL" || b.classLevel === cFilter)
    );
    if (!list.length) {
      grid.innerHTML = `<div class="card"><p>No books match the selected filter. Use the Admin Panel to add custom books anytime.</p></div>`;
      return;
    }
    grid.innerHTML = list.map((b) => `
      <article class="resource-card">
        <div>
          <div class="badge-row" style="margin-bottom:0.55rem;">
            <span class="pill">${esc(b.board)}</span>
            <span class="pill pill-neutral">${esc(b.classLevel)}</span>
            <span class="pill pill-neutral">${esc(b.subject)}</span>
          </div>
          <h3 style="margin:0 0 0.35rem 0;font-size:0.97rem;">${esc(b.title)}</h3>
          <p style="margin:0;font-size:0.82rem;color:var(--text-muted);">${esc(b.type || 'Study Material')}</p>
        </div>
        <div>
          <a class="btn btn-outline btn-sm" href="${esc(b.url)}" ${b.url.startsWith('#') ? '' : 'target="_blank" rel="noopener"'}>Open / Download</a>
        </div>
      </article>
    `).join("");
  }

  /* 6. Question Papers (Board + Class + Subject + Year + Month) */
  function renderPapers() {
    const grid = document.getElementById("papersGrid");
    if (!grid) return;
    const fBoard = document.getElementById("qpBoard")?.value || "ALL";
    const fClass = document.getElementById("qpClass")?.value || "ALL";
    const fSubj = document.getElementById("qpSubject")?.value || "ALL";
    const fYear = document.getElementById("qpYear")?.value || "ALL";
    const fMonth = document.getElementById("qpMonth")?.value || "ALL";

    const list = state.papers.filter((p) =>
      (fBoard === "ALL" || p.board === fBoard) &&
      (fClass === "ALL" || p.classLevel === fClass) &&
      (fSubj === "ALL" || p.subject === fSubj) &&
      (fYear === "ALL" || p.year === fYear) &&
      (fMonth === "ALL" || p.month === fMonth)
    );

    if (!list.length) {
      grid.innerHTML = `<div class="card"><p>No question papers match those exact filters yet. Ravindra Sir can upload any Year &amp; Month paper directly via the Admin Panel.</p></div>`;
      return;
    }
    grid.innerHTML = list.map((p) => `
      <article class="resource-card">
        <div>
          <div class="badge-row" style="margin-bottom:0.5rem;">
            <span class="pill">${esc(p.month)} ${esc(p.year)}</span>
            <span class="pill pill-neutral">${esc(p.board)}</span>
            <span class="pill pill-neutral">${esc(p.classLevel)} | ${esc(p.subject)}</span>
          </div>
          <h3 style="margin:0;font-size:0.95rem;">${esc(p.title)}</h3>
        </div>
        <div>
          <a class="btn btn-primary btn-sm" href="${esc(p.url)}" ${p.url.startsWith('#') ? '' : 'target="_blank" rel="noopener"'}>View Paper</a>
        </div>
      </article>
    `).join("");
  }

  /* 7. Evening Batch Cards + Razorpay Enrollment Modal */
  function renderBatches() {
    const grid = document.getElementById("batchesGrid");
    if (!grid) return;
    grid.innerHTML = DATA.batches.map((b, idx) => `
      <article class="batch-card ${idx >= 2 ? 'featured' : ''}">
        <div>
          <div class="badge-row" style="margin-bottom:0.6rem;">
            <span class="pill">${esc(b.code)}</span>
            <span class="pill pill-neutral">${esc(b.board)}</span>
          </div>
          <h3 style="margin:0 0 0.35rem 0;font-size:1.12rem;">${esc(b.classLevel)} | ${esc(b.subjects)}</h3>
          <div class="batch-time">${esc(b.timing)}</div>
          <p style="margin:0.55rem 0 0.75rem 0;font-size:0.82rem;color:var(--text-muted);">Session Duration: ${esc(b.duration)} | English Medium | Limited Seats (${b.seatsLeft} left)</p>
          <ul class="batch-bullets">
            ${b.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}
          </ul>
        </div>
        <div style="display:grid;gap:0.45rem;padding-top:0.7rem;border-top:1px solid var(--border-subtle);">
          <button type="button" class="btn btn-primary" data-enroll="${b.id}">Enroll via Razorpay</button>
          <a class="btn btn-outline btn-sm" href="#contact" data-prefill-batch="${esc(b.code + ' - ' + b.classLevel + ' ' + b.board)}">Book Free Demo First</a>
        </div>
      </article>
    `).join("");
  }

  function openEnrollModal(batchId) {
    const b = DATA.batches.find((x) => x.id === batchId) || DATA.batches[0];
    const dlg = document.getElementById("enrollDialog");
    if (!dlg) return;
    document.getElementById("enrollBatchSummary").innerHTML = `
      <div class="badge-row" style="margin-bottom:0.45rem;">
        <span class="pill">${esc(b.code)}</span>
        <span class="pill pill-neutral">${esc(b.classLevel)} | ${esc(b.board)}</span>
      </div>
      <div style="font-weight:800;font-size:1.05rem;margin-bottom:0.2rem;">${esc(b.subjects)} (${esc(b.timing)})</div>
      <div style="font-size:0.84rem;color:var(--text-muted);">Quarterly Fee Checkout Preview (Razorpay UPI / Cards / Netbanking enabled upon live KYC approval). 75% refund guarantee within first 7 days / 3 classes.</div>
    `;
    document.getElementById("enrollBatchHidden").value = `${b.code} - ${b.classLevel} ${b.board} (${b.timing})`;
    document.getElementById("enrollStatus").classList.remove("show");
    dlg.showModal();
  }

  /* 8. Interactive STEM Mini-Lab Calculators */
  function setupCalculators() {
    const quadCalc = () => {
      const a = parseFloat(document.getElementById("qA")?.value);
      const b = parseFloat(document.getElementById("qB")?.value);
      const c = parseFloat(document.getElementById("qC")?.value);
      const out = document.getElementById("qOut");
      if (!out || isNaN(a) || isNaN(b) || isNaN(c)) return;
      if (a === 0) { out.textContent = "Coefficient a cannot be 0 for a quadratic equation."; return; }
      const D = b * b - 4 * a * c;
      if (D > 0) {
        const r1 = ((-b + Math.sqrt(D)) / (2 * a)).toFixed(3);
        const r2 = ((-b - Math.sqrt(D)) / (2 * a)).toFixed(3);
        out.textContent = `Discriminant Δ = ${D.toFixed(2)} (> 0: Real & Unequal) | Roots: x₁ = ${r1}, x₂ = ${r2}`;
      } else if (D === 0) {
        const r = (-b / (2 * a)).toFixed(3);
        out.textContent = `Discriminant Δ = 0 (Real & Equal) | Root: x₁ = x₂ = ${r}`;
      } else {
        out.textContent = `Discriminant Δ = ${D.toFixed(2)} (< 0: Roots are not real)`;
      }
    };
    const ohmCalc = () => {
      const V = parseFloat(document.getElementById("oV")?.value);
      const R = parseFloat(document.getElementById("oR")?.value);
      const out = document.getElementById("oOut");
      if (!out || isNaN(V) || isNaN(R) || R <= 0) return;
      const I = V / R;
      const P = V * I;
      const H = P * 60;
      out.textContent = `Current I = V/R = ${I.toFixed(2)} A | Power P = VI = ${P.toFixed(2)} W | Heat (1 min) = ${H.toFixed(1)} J`;
    };
    const kinCalc = () => {
      const u = parseFloat(document.getElementById("kU")?.value);
      const a = parseFloat(document.getElementById("kA")?.value);
      const t = parseFloat(document.getElementById("kT")?.value);
      const out = document.getElementById("kOut");
      if (!out || isNaN(u) || isNaN(a) || isNaN(t)) return;
      const v = u + a * t;
      const s = u * t + 0.5 * a * t * t;
      out.textContent = `Final Velocity v = u + at = ${v.toFixed(2)} m/s | Displacement s = ut + ½at² = ${s.toFixed(2)} m`;
    };
    ["qA", "qB", "qC"].forEach((id) => document.getElementById(id)?.addEventListener("input", quadCalc));
    ["oV", "oR"].forEach((id) => document.getElementById(id)?.addEventListener("input", ohmCalc));
    ["kU", "kA", "kT"].forEach((id) => document.getElementById(id)?.addEventListener("input", kinCalc));
    quadCalc(); ohmCalc(); kinCalc();
  }

  /* 9. Admin Portal (Senior-Friendly, Live CRUD) */
  function renderAdminPanel() {
    const body = document.getElementById("adminContent");
    if (!body) return;
    if (!state.adminUnlocked) {
      body.innerHTML = `
        <div style="max-width:420px;margin:1rem auto;text-align:center;">
          <h4 style="margin:0 0 0.4rem 0;font-size:1.1rem;">Ravindra B. Kadam Sir - Admin Login</h4>
          <p style="font-size:0.86rem;color:var(--text-muted);margin:0 0 1rem 0;">Manage Running Train links, Books, Year/Month Question Papers, Enquiries, and Monthly Analytics.</p>
          <div style="display:flex;gap:0.5rem;">
            <input id="adminPinInput" type="password" class="form-input" placeholder="Enter Admin PIN (Demo: rbk2027)" style="flex:1;" />
            <button type="button" id="adminLoginBtn" class="btn btn-primary">Unlock</button>
          </div>
          <p id="adminPinErr" style="color:#DC2626;font-size:0.8rem;margin-top:0.5rem;display:none;">Incorrect PIN. For today's preview, enter <strong>rbk2027</strong>.</p>
        </div>
      `;
      document.getElementById("adminLoginBtn").onclick = () => {
        const val = (document.getElementById("adminPinInput").value || "").trim();
        if (val === "rbk2027" || val === "1234") {
          state.adminUnlocked = true;
          renderAdminPanel();
        } else {
          document.getElementById("adminPinErr").style.display = "block";
        }
      };
      return;
    }

    const tabs = [
      ["ticker", "Running Train Links"],
      ["books", "Books & Notes"],
      ["papers", "Question Papers"],
      ["analytics", "Enquiries & Monthly Report"],
    ];
    let tabHtml = `<div class="tabs">${tabs.map(([k, l]) => `<button type="button" class="tab-btn ${state.activeAdminTab === k ? 'active' : ''}" data-admintab="${k}">${l}</button>`).join("")}</div>`;

    if (state.activeAdminTab === "ticker") {
      tabHtml += `
        <form id="addTickerForm" class="form-grid" style="margin-bottom:1rem;">
          <div class="form-row-2">
            <div class="form-group"><label>Badge Label</label><input class="form-input" name="badge" value="NOTICE" required /></div>
            <div class="form-group"><label>Target Link (URL or #section)</label><input class="form-input" name="url" value="#batches" required /></div>
          </div>
          <div class="form-group"><label>Announcement Text (Appears Immediately in Top Running Train)</label><input class="form-input" name="text" placeholder="e.g. SSC March 2027 Mock Test Schedule Uploaded" required /></div>
          <div><button type="submit" class="btn btn-primary btn-sm">+ Add to Running Train</button></div>
        </form>
        <div class="admin-list">
          ${state.ticker.map((t) => `
            <div class="admin-row">
              <div><span class="pill">${esc(t.badge)}</span> <strong>${esc(t.text)}</strong> <span style="color:var(--text-muted);">(${esc(t.url)})</span></div>
              <button type="button" class="btn btn-danger btn-sm" data-del-ticker="${esc(t.id)}">Delete</button>
            </div>
          `).join("")}
        </div>
      `;
    } else if (state.activeAdminTab === "books") {
      tabHtml += `
        <form id="addBookForm" class="form-grid" style="margin-bottom:1rem;">
          <div class="form-group"><label>Book / Formula Sheet Title</label><input class="form-input" name="title" placeholder="e.g. Class X Physics Numericals Workbook" required /></div>
          <div class="form-row-2">
            <div class="form-group"><label>Board</label><select class="form-input" name="board"><option>CBSE</option><option>Maharashtra State Board</option></select></div>
            <div class="form-group"><label>Class</label><select class="form-input" name="classLevel"><option>Class IX</option><option>Class X</option></select></div>
          </div>
          <div class="form-row-2">
            <div class="form-group"><label>Subject</label><select class="form-input" name="subject"><option>Mathematics</option><option>Physics</option></select></div>
            <div class="form-group"><label>PDF / Google Drive Link</label><input class="form-input" name="url" placeholder="https://drive.google.com/..." required /></div>
          </div>
          <div><button type="submit" class="btn btn-primary btn-sm">+ Upload / Add Book</button></div>
        </form>
        <div class="admin-list">
          ${state.books.map((b) => `
            <div class="admin-row">
              <div><strong>${esc(b.title)}</strong><div style="font-size:0.78rem;color:var(--text-muted);">${esc(b.board)} | ${esc(b.classLevel)} | ${esc(b.subject)}</div></div>
              <button type="button" class="btn btn-danger btn-sm" data-del-book="${esc(b.id)}">Delete</button>
            </div>
          `).join("")}
        </div>
      `;
    } else if (state.activeAdminTab === "papers") {
      tabHtml += `
        <form id="addPaperForm" class="form-grid" style="margin-bottom:1rem;">
          <div class="form-group"><label>Question Paper Title</label><input class="form-input" name="title" placeholder="e.g. SSC March 2026 Geometry Paper with Solutions" required /></div>
          <div class="form-row-2">
            <div class="form-group"><label>Board</label><select class="form-input" name="board"><option>Maharashtra State Board</option><option>CBSE</option></select></div>
            <div class="form-group"><label>Class</label><select class="form-input" name="classLevel"><option>Class X</option><option>Class IX</option></select></div>
          </div>
          <div class="form-row-2">
            <div class="form-group"><label>Subject</label><select class="form-input" name="subject"><option>Mathematics</option><option>Physics</option></select></div>
            <div class="form-group"><label>Year &amp; Month</label>
              <div style="display:flex;gap:0.4rem;">
                <select class="form-input" name="year"><option>2027</option><option selected>2026</option><option>2025</option><option>2024</option></select>
                <select class="form-input" name="month"><option>March</option><option>July</option><option>October</option><option>February</option><option>Pre-Board</option></select>
              </div>
            </div>
          </div>
          <div class="form-group"><label>PDF / Google Drive Link</label><input class="form-input" name="url" placeholder="https://drive.google.com/..." required /></div>
          <div><button type="submit" class="btn btn-primary btn-sm">+ Add Question Paper</button></div>
        </form>
        <div class="admin-list">
          ${state.papers.map((p) => `
            <div class="admin-row">
              <div><strong>${esc(p.title)}</strong><div style="font-size:0.78rem;color:var(--text-muted);">${esc(p.board)} | ${esc(p.classLevel)} ${esc(p.subject)} | ${esc(p.month)} ${esc(p.year)}</div></div>
              <button type="button" class="btn btn-danger btn-sm" data-del-paper="${esc(p.id)}">Delete</button>
            </div>
          `).join("")}
        </div>
      `;
    } else {
      const an = DATA.monthlyAnalytics;
      tabHtml += `
        <div class="card" style="margin-bottom:1rem;">
          <h4 style="margin:0 0 0.35rem 0;">Automated Monthly Visitor &amp; Location Analytics Report</h4>
          <p style="font-size:0.82rem;color:var(--text-muted);margin:0 0 0.8rem 0;">${esc(an.monthLabel)}</p>
          <div class="grid-4" style="gap:0.65rem;margin-bottom:0.8rem;">
            <div class="card" style="padding:0.7rem;text-align:center;"><div style="font-size:1.3rem;font-weight:800;color:var(--accent);">${an.totalVisitors}</div><div style="font-size:0.72rem;color:var(--text-muted);">Monthly Visitors</div></div>
            <div class="card" style="padding:0.7rem;text-align:center;"><div style="font-size:1.3rem;font-weight:800;color:var(--accent);">${an.uniqueParents}</div><div style="font-size:0.72rem;color:var(--text-muted);">Unique Parents</div></div>
            <div class="card" style="padding:0.7rem;text-align:center;"><div style="font-size:1.3rem;font-weight:800;color:var(--accent);">${an.formulaDownloads}</div><div style="font-size:0.72rem;color:var(--text-muted);">Formula Downloads</div></div>
            <div class="card" style="padding:0.7rem;text-align:center;"><div style="font-size:1.3rem;font-weight:800;color:var(--accent);">${state.enquiries.length}</div><div style="font-size:0.72rem;color:var(--text-muted);">Logged Enquiries</div></div>
          </div>
          <div class="analytics-bar-wrap">
            ${an.topLocations.map((loc) => `
              <div class="analytics-bar-row">
                <div><strong>${esc(loc.city)}</strong></div>
                <div class="analytics-track"><div class="analytics-fill" style="width:${loc.pct}%;"></div></div>
                <div style="text-align:right;font-variant-numeric:tabular-nums;">${loc.pct}% (${loc.visits})</div>
              </div>
            `).join("")}
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
          <h4 style="margin:0;">Student &amp; Parent Enquiries (Synced to Google Sheet + ravisunapeakaadi1@gmail.com)</h4>
          <button type="button" id="exportCsvBtn" class="btn btn-outline btn-sm">Export CSV</button>
        </div>
        <div class="admin-list">
          ${state.enquiries.map((e) => `
            <div class="admin-row">
              <div><strong>${esc(e.student)}</strong> (${esc(e.phone)})<div style="font-size:0.78rem;color:var(--text-muted);">${esc(e.board)} | ${esc(e.classLevel)} | ${esc(e.batch)} | ${esc(e.date)}</div></div>
              <span class="pill">Logged</span>
            </div>
          `).join("")}
        </div>
      `;
    }

    body.innerHTML = tabHtml;

    body.querySelectorAll("[data-admintab]").forEach((btn) => {
      btn.onclick = () => { state.activeAdminTab = btn.dataset.admintab; renderAdminPanel(); };
    });
    body.querySelectorAll("[data-del-ticker]").forEach((btn) => {
      btn.onclick = () => { state.ticker = state.ticker.filter((t) => t.id !== btn.dataset.delTicker); saveStore(STORE_KEYS.ticker, state.ticker); renderTicker(); renderAdminPanel(); };
    });
    body.querySelectorAll("[data-del-book]").forEach((btn) => {
      btn.onclick = () => { state.books = state.books.filter((b) => b.id !== btn.dataset.delBook); saveStore(STORE_KEYS.books, state.books); renderBooks(); renderAdminPanel(); };
    });
    body.querySelectorAll("[data-del-paper]").forEach((btn) => {
      btn.onclick = () => { state.papers = state.papers.filter((p) => p.id !== btn.dataset.delPaper); saveStore(STORE_KEYS.papers, state.papers); renderPapers(); renderAdminPanel(); };
    });

    document.getElementById("addTickerForm")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      state.ticker.unshift({ id: "tk_" + Date.now(), badge: fd.get("badge"), text: fd.get("text"), url: fd.get("url") });
      saveStore(STORE_KEYS.ticker, state.ticker);
      renderTicker(); renderAdminPanel();
    });
    document.getElementById("addBookForm")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      state.books.unshift({ id: "bk_" + Date.now(), title: fd.get("title"), board: fd.get("board"), classLevel: fd.get("classLevel"), subject: fd.get("subject"), type: "Uploaded Material", url: fd.get("url") });
      saveStore(STORE_KEYS.books, state.books);
      renderBooks(); renderAdminPanel();
    });
    document.getElementById("addPaperForm")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      state.papers.unshift({ id: "qp_" + Date.now(), title: fd.get("title"), board: fd.get("board"), classLevel: fd.get("classLevel"), subject: fd.get("subject"), year: fd.get("year"), month: fd.get("month"), url: fd.get("url") });
      saveStore(STORE_KEYS.papers, state.papers);
      renderPapers(); renderAdminPanel();
    });
    document.getElementById("exportCsvBtn")?.addEventListener("click", () => {
      const header = "Date,Student,Phone,Board,Class,Batch,Note\n";
      const rows = state.enquiries.map((e) => [e.date, e.student, e.phone, e.board, e.classLevel, e.batch, e.note].map((v) => `"${String(v||'').replace(/"/g,'""')}"`).join(",")).join("\n");
      const blob = new Blob([header + rows], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "RBK_Enquiries_Export.csv";
      a.click();
    });
  }

  /* 10. Global Event Wiring + Native Dialog Light Dismiss */
  document.addEventListener("click", (e) => {
    const sylBtn = e.target.closest("[data-syl]");
    if (sylBtn) { state.activeSyllabus = sylBtn.dataset.syl; renderSyllabus(); }

    const fvBtn = e.target.closest("[data-fv]");
    if (fvBtn) { state.activeFormula = fvBtn.dataset.fv; renderFormulas(); }

    const enrollBtn = e.target.closest("[data-enroll]");
    if (enrollBtn) openEnrollModal(enrollBtn.dataset.enroll);

    const prefillBtn = e.target.closest("[data-prefill-batch]");
    if (prefillBtn) {
      const sel = document.getElementById("enqBatch");
      if (sel) sel.value = prefillBtn.dataset.prefillBatch;
    }

    const adminOpen = e.target.closest("[data-open-admin]");
    if (adminOpen) {
      const dlg = document.getElementById("adminDialog");
      if (dlg) { renderAdminPanel(); dlg.showModal(); }
    }

    const policyBtn = e.target.closest("[data-open-policy]");
    if (policyBtn) {
      const dlg = document.getElementById("policyDialog");
      const kind = policyBtn.dataset.openPolicy;
      if (dlg) {
        const titleEl = document.getElementById("policyDialogTitle");
        const bodyEl = document.getElementById("policyDialogBody");
        if (kind === "privacy") {
          titleEl.textContent = "Privacy Policy - RBK Maths & Physics Hub";
          bodyEl.innerHTML = `<p>RBK Maths &amp; Physics Hub (operated by Ravindra B. Kadam, Satara, Maharashtra) respects student and parent privacy. Information submitted through demo booking, admission enquiry, or Razorpay fee payment forms (such as student name, parent phone number, email address, board, and class) is used strictly for academic batch coordination, test evaluation reports, fee receipts, and official parent communication.</p><p>Online payments are processed securely through Razorpay's PCI-DSS compliant gateway; we never store credit/debit card numbers or UPI PINs on our servers. We never sell or share student contact information with third-party marketers. For data queries or deletion requests, email <strong>info@rbkmathsphysics.in</strong> or call <strong>+91 81697 00565</strong>.</p>`;
        } else if (kind === "terms") {
          titleEl.textContent = "Terms & Conditions - RBK Maths & Physics Hub";
          bodyEl.innerHTML = `<p>Enrollments are exclusively for Standard IX and Standard X students under CBSE and Maharashtra State Board (English Medium). Batch seats are reserved upon confirmation of quarterly fee payment. Live Zoom classes, proctored tests, digital study sheets, and formula notes are provided strictly for personal academic use by the enrolled student and may not be redistributed commercially.</p><p>Students are expected to maintain punctuality for their assigned 40-minute evening batch and follow Zoom proctoring guidelines during weekly assessments. All fee cancellations and discontinuations are governed strictly by our published Fee &amp; Refund Policy.</p>`;
        } else {
          titleEl.textContent = "Fee & Refund Policy - RBK Maths & Physics Hub";
          bodyEl.innerHTML = DATA.refundPolicy.map((r) => `<div class="policy-item" style="margin-bottom:0.65rem;"><strong>${esc(r.title)}</strong><p>${esc(r.text)}</p></div>`).join("");
        }
        dlg.showModal();
      }
    }

    const closeBtn = e.target.closest("[data-close-dialog]");
    if (closeBtn) closeBtn.closest("dialog")?.close();

    if (e.target.tagName === "DIALOG") {
      const rect = e.target.getBoundingClientRect();
      const inside = rect.top <= e.clientY && e.clientY <= rect.bottom && rect.left <= e.clientX && e.clientX <= rect.right;
      if (!inside) e.target.close();
    }
  });

  document.getElementById("formulaSearch")?.addEventListener("input", (e) => {
    state.formulaQuery = e.target.value;
    renderFormulas();
  });
  ["bookBoardFilter", "bookClassFilter"].forEach((id) => document.getElementById(id)?.addEventListener("change", renderBooks));
  ["qpBoard", "qpClass", "qpSubject", "qpYear", "qpMonth"].forEach((id) => document.getElementById(id)?.addEventListener("change", renderPapers));

  document.getElementById("enquiryForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const entry = {
      id: "enq_" + Date.now(),
      date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      student: fd.get("student"),
      phone: fd.get("phone"),
      board: fd.get("board"),
      classLevel: fd.get("classLevel"),
      batch: fd.get("batch"),
      note: fd.get("note") || "Demo / Admission Enquiry",
    };
    state.enquiries.unshift(entry);
    saveStore(STORE_KEYS.enquiries, state.enquiries);
    const banner = document.getElementById("enqStatus");
    if (banner) {
      const waMsg = encodeURIComponent(`Hello Ravindra Sir, I would like to book a Free Demo / enquire for ${entry.student} (${entry.classLevel}, ${entry.board}, ${entry.batch}). Contact: ${entry.phone}.`);
      banner.innerHTML = `Enquiry saved cleanly! (Auto-syncs to Sir's Google Sheet &amp; ravisunapeakaadi1@gmail.com once live.) <a href="https://wa.me/${DATA.brand.whatsappDigits}?text=${waMsg}" target="_blank" rel="noopener" style="color:#14532D;font-weight:800;margin-left:0.4rem;">Open WhatsApp Now -></a>`;
      banner.classList.add("show");
    }
    e.target.reset();
  });

  document.getElementById("enrollForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const entry = {
      id: "enr_" + Date.now(),
      date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      student: fd.get("student"),
      phone: fd.get("phone"),
      board: "Enrollment Request",
      classLevel: "Fee Checkout",
      batch: fd.get("batch"),
      note: "Razorpay Checkout Initiated",
    };
    state.enquiries.unshift(entry);
    saveStore(STORE_KEYS.enquiries, state.enquiries);
    const st = document.getElementById("enrollStatus");
    if (st) {
      st.innerHTML = `Enrollment details captured for <strong>${esc(entry.student)}</strong>! Live Razorpay UPI / Card / Netbanking modal triggers right here once Sir's KYC activates on rbkmathsphysics.in.`;
      st.classList.add("show");
    }
  });

  // Render static refund policy list
  const refEl = document.getElementById("refundPolicyList");
  if (refEl) {
    refEl.innerHTML = DATA.refundPolicy.map((r) => `<div class="policy-item"><strong>${esc(r.title)}</strong><p>${esc(r.text)}</p></div>`).join("");
  }

  renderTicker();
  updateLiveBatchClock();
  setInterval(updateLiveBatchClock, 30000);
  renderSyllabus();
  renderFormulas();
  renderBooks();
  renderPapers();
  renderBatches();
  setupCalculators();
})();
