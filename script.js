/**
 * ============================================================
 * BlockVote — Blockchain E-Voting System
 * script.js
 * Author: Final Year Project
 * Description: All interactivity — navigation, auth, voting,
 *              receipt generation, results, and admin dashboard.
 * ============================================================
 */

'use strict';

/* ============================================================
   1. APPLICATION STATE
   Central store for all runtime data.
============================================================ */
const AppState = {
  // Currently logged-in voter
  currentVoter: null,

  // Has this session already cast a vote?
  hasVoted: false,

  // Which candidate index was selected for voting
  selectedCandidateIndex: null,

  // Election toggle (admin)
  electionActive: true,

  // Simulated vote counts (persisted in memory for this session)
  votes: [142, 98, 203, 57],   // Starting mock vote counts

  // Candidate data
  candidates: [
    { name: 'Adeola Johnson',  party: 'People\'s Democratic Party' },
    { name: 'Ngozi Okonkwo',   party: 'All Progressives Congress'  },
    { name: 'Emeka Chibueze',  party: 'Labour Party'               },
    { name: 'Fatima Al-Hassan',party: 'New Nigeria Movement'        },
  ],

  // Mock registered voter credentials  [id, pin]
  validCredentials: [
    ['VTR-2025-00142', '1234'],
    ['VTR-2025-00201', '5678'],
    ['VTR-2025-00399', '0000'],
  ],

  // Receipt data generated after voting
  receipt: null,
};

/* ============================================================
   2. NAVIGATION — Section switching & navbar highlight
============================================================ */

/**
 * Shows the specified section and hides all others.
 * Updates active nav link and scrolls to top.
 * @param {string} sectionId - e.g. 'home', 'vote', 'results'
 */
function showSection(sectionId) {
  // Guard: if trying to access voting areas without login, redirect to auth
  if (sectionId === 'dashboard' && !AppState.currentVoter) {
    sectionId = 'vote';
  }

  // Hide all sections
  document.querySelectorAll('.section').forEach(sec => {
    sec.classList.remove('active');
  });

  // Show target section
  const target = document.getElementById('section-' + sectionId);
  if (target) {
    target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Update nav link active states
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.section === sectionId);
  });

  // Close mobile nav if open
  closeNavMenu();

  // Trigger section-specific rendering
  if (sectionId === 'results') renderResults();
  if (sectionId === 'admin')   renderAdmin();
}

/* ============================================================
   3. NAVBAR — Mobile toggle & scroll effect
============================================================ */

/** Initialise navbar interactions */
function initNavbar() {
  const toggleBtn = document.getElementById('navToggle');
  const navLinks  = document.getElementById('navLinks');
  const navbar    = document.getElementById('navbar');

  // Hamburger toggle
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      toggleBtn.classList.toggle('open', isOpen);
      toggleBtn.setAttribute('aria-expanded', isOpen);
    });
  }

  // Nav link click — delegate to showSection
  if (navLinks) {
    navLinks.addEventListener('click', e => {
      const link = e.target.closest('.nav-link');
      if (link && link.dataset.section) {
        e.preventDefault();
        showSection(link.dataset.section);
      }
    });
  }

  // Scroll effect: darken navbar
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 30);
  }, { passive: true });
}

/** Close the mobile nav menu */
function closeNavMenu() {
  const navLinks  = document.getElementById('navLinks');
  const toggleBtn = document.getElementById('navToggle');
  if (navLinks)  navLinks.classList.remove('open');
  if (toggleBtn) {
    toggleBtn.classList.remove('open');
    toggleBtn.setAttribute('aria-expanded', 'false');
  }
}

/* ============================================================
   4. VOTER AUTHENTICATION — Form validation & login logic
============================================================ */

/** Initialise the login form and validation */
function initLoginForm() {
  const form      = document.getElementById('loginForm');
  const pinToggle = document.getElementById('pinToggle');
  const pinInput  = document.getElementById('voterPin');

  // Show / hide PIN
  if (pinToggle) {
    pinToggle.addEventListener('click', () => {
      const isText = pinInput.type === 'text';
      pinInput.type    = isText ? 'password' : 'text';
      pinToggle.textContent = isText ? '👁' : '🙈';
    });
  }

  // Form submit
  if (form) {
    form.addEventListener('submit', handleLogin);
  }

  // Live validation on input
  document.getElementById('voterId')?.addEventListener('input',
    () => clearFieldError('voterId', 'voterIdError'));
  document.getElementById('voterPin')?.addEventListener('input',
    () => clearFieldError('voterPin', 'voterPinError'));
}

/**
 * Handles the login form submission.
 * Validates fields, checks credentials, and shows dashboard.
 * @param {Event} e
 */
function handleLogin(e) {
  e.preventDefault();

  const idInput   = document.getElementById('voterId');
  const pinInput  = document.getElementById('voterPin');
  const loginBtn  = document.getElementById('loginBtn');
  const loader    = document.getElementById('loginLoader');
  const btnText   = loginBtn.querySelector('.btn-text');
  const alertBox  = document.getElementById('loginAlert');

  // Reset state
  clearAllErrors();
  hideAlert(alertBox);

  const voterId = idInput.value.trim();
  const pin     = pinInput.value.trim();

  // --- Field validation ---
  let isValid = true;

  if (!voterId) {
    showFieldError('voterId', 'voterIdError', 'Voter ID is required.');
    isValid = false;
  } else if (voterId.length < 5) {
    showFieldError('voterId', 'voterIdError', 'Voter ID appears too short.');
    isValid = false;
  }

  if (!pin) {
    showFieldError('voterPin', 'voterPinError', 'PIN is required.');
    isValid = false;
  } else if (pin.length < 4) {
    showFieldError('voterPin', 'voterPinError', 'PIN must be at least 4 digits.');
    isValid = false;
  } else if (!/^\d+$/.test(pin)) {
    showFieldError('voterPin', 'voterPinError', 'PIN must contain digits only.');
    isValid = false;
  }

  if (!isValid) return;

  // --- Simulate loading ---
  loginBtn.disabled     = true;
  btnText.textContent   = 'Authenticating…';
  if (loader) loader.hidden = false;

  setTimeout(() => {
    // --- Credential check ---
    const match = AppState.validCredentials.find(
      ([id, p]) => id === voterId && p === pin
    );

    if (match) {
      // Success
      AppState.currentVoter = voterId;
      AppState.hasVoted     = false;   // reset for new session

      // Update welcome message
      document.getElementById('welcomeMessage').textContent =
        'Welcome, Voter ' + voterId;

      // Reset all candidate cards
      resetCandidateCards();

      // Navigate to dashboard
      showSection('dashboard');

      // Reset form
      document.getElementById('loginForm').reset();
    } else {
      // Failure
      showAlert(alertBox, 'error',
        '❌ Invalid Voter ID or PIN. Please try again.');
    }

    // Reset button
    loginBtn.disabled    = false;
    btnText.textContent  = 'Authenticate & Enter';
    if (loader) loader.hidden = true;
  }, 1200);   // simulate network delay
}

/* ============================================================
   5. VOTING INTERACTION — Candidate selection & vote logic
============================================================ */

/** Set up vote button click handlers on candidate cards */
function initVotingDashboard() {
  const grid = document.getElementById('candidatesGrid');

  if (grid) {
    grid.addEventListener('click', e => {
      const btn = e.target.closest('.btn-vote');
      if (!btn) return;

      const candidateIndex = parseInt(btn.dataset.id, 10);

      // Guard: voter must be logged in
      if (!AppState.currentVoter) {
        showSection('vote');
        return;
      }

      // Guard: already voted
      if (AppState.hasVoted) {
        alert('You have already cast your vote in this session.');
        return;
      }

      // Store selection and open modal
      AppState.selectedCandidateIndex = candidateIndex;
      openConfirmModal(candidateIndex);
    });
  }
}

/**
 * Opens the vote confirmation modal.
 * @param {number} index - Candidate index
 */
function openConfirmModal(index) {
  const modal     = document.getElementById('confirmModal');
  const nameEl    = document.getElementById('modalCandidateName');
  const candidate = AppState.candidates[index];

  if (candidate && modal) {
    nameEl.textContent = candidate.name + ' — ' + candidate.party;
    modal.classList.add('open');
  }
}

/** Close modal without voting */
function closeConfirmModal() {
  document.getElementById('confirmModal')?.classList.remove('open');
  AppState.selectedCandidateIndex = null;
}

/**
 * Finalise the vote:
 * 1. Increment vote count
 * 2. Generate receipt
 * 3. Disable all vote buttons
 * 4. Navigate to receipt
 */
function confirmVote() {
  const idx = AppState.selectedCandidateIndex;

  if (idx === null || idx === undefined) return;

  // Tally the vote
  AppState.votes[idx]++;
  AppState.hasVoted = true;

  // Close modal
  closeConfirmModal();

  // Mark all cards as voted / highlight selected
  const cards = document.querySelectorAll('.candidate-card');
  cards.forEach((card, i) => {
    if (i === idx) {
      card.classList.add('selected');
    } else {
      card.classList.add('voted');
    }
    // Disable vote buttons
    const btn = card.querySelector('.btn-vote');
    if (btn) {
      btn.disabled       = true;
      btn.textContent    = i === idx ? '✓ Your Vote' : 'Voting Closed';
    }
  });

  // Generate and display receipt
  const receipt = generateReceipt(idx);
  AppState.receipt = receipt;
  displayReceipt(receipt);

  // Navigate to receipt section
  setTimeout(() => showSection('receipt'), 300);
}

/* ============================================================
   6. RECEIPT GENERATION — Mock blockchain transaction
============================================================ */

/**
 * Generates a mock blockchain receipt object.
 * @param {number} candidateIndex
 * @returns {object} receipt
 */
function generateReceipt(candidateIndex) {
  const candidate = AppState.candidates[candidateIndex];

  return {
    candidate:     candidate.name,
    party:         candidate.party,
    txHash:        generateTxHash(),
    blockNumber:   generateBlockNumber(),
    timestamp:     new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC',
    voterId:       AppState.currentVoter,
  };
}

/**
 * Populates the receipt section with generated data.
 * @param {object} receipt
 */
function displayReceipt(receipt) {
  setEl('receiptCandidate',  receipt.candidate + ' (' + receipt.party + ')');
  setEl('receiptHash',       receipt.txHash);
  setEl('receiptBlock',      '#' + receipt.blockNumber.toLocaleString());
  setEl('receiptTimestamp',  receipt.timestamp);

  // Animate confirmations counter
  animateConfirmations();

  // Draw QR code placeholder
  drawQRCode('qrCode', receipt.txHash);
}

/** Animates the confirmations counter from 0 to 12 */
function animateConfirmations() {
  const el = document.getElementById('receiptConfirmations');
  if (!el) return;

  let count = 0;
  el.textContent = '0 / 12 confirmations';

  const interval = setInterval(() => {
    count++;
    el.textContent = count + ' / 12 confirmations';
    if (count >= 12) {
      clearInterval(interval);
      el.textContent = '✓ 12 Confirmations — Finalised';
    }
  }, 300);
}

/**
 * Generates a random hex transaction hash.
 * @returns {string} e.g. "0x4fa9bc8e21ab7c3d..."
 */
function generateTxHash() {
  const hex = '0123456789abcdef';
  let hash  = '0x';
  for (let i = 0; i < 40; i++) {
    hash += hex[Math.floor(Math.random() * 16)];
  }
  return hash;
}

/**
 * Generates a plausible block number near the current mock height.
 * @returns {number}
 */
function generateBlockNumber() {
  return 4822 + Math.floor(Math.random() * 5);
}

/**
 * Draws a simple pseudo-QR code pattern in the given element.
 * @param {string} elementId
 * @param {string} data - Used to seed the pattern
 */
function drawQRCode(elementId, data) {
  const container = document.getElementById(elementId);
  if (!container) return;

  container.innerHTML = '';

  // Create 10x10 grid of cells — seeded by hash chars
  const size = 10;
  for (let i = 0; i < size * size; i++) {
    const cell    = document.createElement('div');
    cell.classList.add('qr-cell');

    // Deterministic colouring from hash
    const charCode = data.charCodeAt((i % data.length)) + i;
    const dark     = charCode % 3 !== 0;

    // Corners are always dark (like real QR)
    const row = Math.floor(i / size);
    const col = i % size;
    const isCorner = (row < 3 && col < 3) ||
                     (row < 3 && col >= size - 3) ||
                     (row >= size - 3 && col < 3);

    cell.style.background = (dark || isCorner) ? '#000' : '#fff';
    container.appendChild(cell);
  }
}

/* ============================================================
   7. PRINT RECEIPT
============================================================ */
function printReceipt() {
  window.print();
}

/* ============================================================
   8. LIVE RESULTS — Dynamic rendering & percentage calculation
============================================================ */

/** Renders the live results section */
function renderResults() {
  const listEl      = document.getElementById('resultsList');
  const totalEl     = document.getElementById('totalVotesCast');
  const turnoutEl   = document.getElementById('turnoutPct');
  const lastUpdEl   = document.getElementById('lastUpdated');

  if (!listEl) return;

  const votes       = AppState.votes;
  const totalVotes  = votes.reduce((sum, v) => sum + v, 0);
  const registered  = 12847;
  const turnout     = totalVotes > 0
    ? ((totalVotes / registered) * 100).toFixed(1) + '%'
    : '0.0%';

  // Update summary stats
  if (totalEl)   totalEl.textContent  = totalVotes.toLocaleString();
  if (turnoutEl) turnoutEl.textContent = turnout;
  if (lastUpdEl) lastUpdEl.textContent = new Date().toLocaleTimeString();

  // Find leading candidate
  const maxVotes = Math.max(...votes);

  // Build result items
  listEl.innerHTML = '';

  AppState.candidates.forEach((candidate, i) => {
    const count  = votes[i];
    const pct    = totalVotes > 0
      ? ((count / totalVotes) * 100).toFixed(1)
      : '0.0';
    const isLeading = count === maxVotes && totalVotes > 0;

    const item = document.createElement('div');
    item.classList.add('result-item');
    if (isLeading) item.classList.add('leading');

    item.innerHTML = `
      <div class="result-top">
        <div class="result-name">${escapeHTML(candidate.name)}</div>
        <div class="result-right">
          <span class="result-votes">${count.toLocaleString()} votes</span>
          ${isLeading ? '<span class="leading-badge">🏆 Leading</span>' : ''}
          <span class="result-pct">${pct}%</span>
        </div>
      </div>
      <div class="result-bar-bg">
        <div class="result-bar-fill" style="width: 0%" data-target="${pct}%"></div>
      </div>
    `;

    listEl.appendChild(item);
  });

  // Animate bars after DOM insertion
  requestAnimationFrame(() => {
    document.querySelectorAll('.result-bar-fill').forEach(bar => {
      bar.style.width = bar.dataset.target;
    });
  });
}

/* ============================================================
   9. ADMIN DASHBOARD — Stats, table, and transactions
============================================================ */

/** Renders the admin dashboard */
function renderAdmin() {
  const totalVotes = AppState.votes.reduce((sum, v) => sum + v, 0);
  const registered = 12847;
  const turnout    = ((totalVotes / registered) * 100).toFixed(1);

  // Stat cards
  setEl('adminVotesCast',   totalVotes.toLocaleString());
  setEl('adminPending',     Math.floor(totalVotes * 0.03)); // 3% mock pending
  setEl('adminBlockHeight', (4822 + Math.floor(totalVotes / 10)).toLocaleString());

  // Turnout bar
  const bar  = document.getElementById('adminTurnoutBar');
  const text = document.getElementById('adminTurnoutText');
  if (bar)  bar.style.width  = turnout + '%';
  if (text) text.textContent = turnout + '%';

  // Candidate stats table
  renderAdminTable(totalVotes);

  // Recent transactions
  renderTransactions();
}

/**
 * Builds the admin candidate statistics table.
 * @param {number} totalVotes
 */
function renderAdminTable(totalVotes) {
  const tbody = document.getElementById('adminTableBody');
  if (!tbody) return;

  tbody.innerHTML = '';

  AppState.candidates.forEach((c, i) => {
    const count = AppState.votes[i];
    const pct   = totalVotes > 0
      ? ((count / totalVotes) * 100).toFixed(1) + '%'
      : '—';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${escapeHTML(c.name)}</td>
      <td>${escapeHTML(c.party)}</td>
      <td>${count.toLocaleString()}</td>
      <td class="td-share">${pct}</td>
      <td><span class="status-pill active">Active</span></td>
    `;
    tbody.appendChild(tr);
  });
}

/** Generates mock recent blockchain transactions */
function renderTransactions() {
  const txList = document.getElementById('txList');
  if (!txList) return;

  txList.innerHTML = '';

  // Generate 6 mock recent transactions
  for (let i = 0; i < 6; i++) {
    const hash    = generateTxHash();
    const ago     = (i + 1) * Math.floor(Math.random() * 3 + 1);
    const timeStr = ago + ' min' + (ago !== 1 ? 's' : '') + ' ago';

    const item  = document.createElement('div');
    item.classList.add('tx-item');
    item.innerHTML = `
      <span class="tx-hash">${hash.substring(0, 20)}…</span>
      <span class="tx-time">${timeStr}</span>
      <span class="tx-status">Confirmed</span>
    `;
    txList.appendChild(item);
  }
}

/* ============================================================
   10. ELECTION TOGGLE — Admin control
============================================================ */

/** Toggles election active/suspended state */
function toggleElection() {
  AppState.electionActive = !AppState.electionActive;

  const btn        = document.getElementById('toggleElectionBtn');
  const statusDisp = document.getElementById('electionStatusDisplay');

  if (AppState.electionActive) {
    if (btn)        btn.textContent = 'Suspend Election';
    if (statusDisp) {
      statusDisp.classList.remove('suspended');
      statusDisp.innerHTML = `
        <span class="status-dot"></span>
        <strong>ACTIVE</strong> — Voting window open
      `;
    }
  } else {
    if (btn)        btn.textContent = 'Resume Election';
    if (statusDisp) {
      statusDisp.classList.add('suspended');
      statusDisp.innerHTML = `
        <span class="status-dot" style="background: var(--color-danger)"></span>
        <strong style="color:var(--color-danger)">SUSPENDED</strong> — Voting temporarily halted
      `;
    }
  }
}

/* ============================================================
   11. LOGOUT
============================================================ */

/** Logs the current voter out and returns to home */
function logoutVoter() {
  AppState.currentVoter          = null;
  AppState.hasVoted              = false;
  AppState.selectedCandidateIndex = null;
  AppState.receipt               = null;

  // Reset login form
  const form = document.getElementById('loginForm');
  if (form) form.reset();
  clearAllErrors();

  showSection('home');
}

/* ============================================================
   12. FORM HELPER UTILITIES
============================================================ */

/**
 * Shows an error message below a form field.
 * @param {string} inputId
 * @param {string} errorId
 * @param {string} message
 */
function showFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const error = document.getElementById(errorId);
  if (input) input.classList.add('error');
  if (error) error.textContent = message;
}

/**
 * Clears a single field error.
 * @param {string} inputId
 * @param {string} errorId
 */
function clearFieldError(inputId, errorId) {
  const input = document.getElementById(inputId);
  const error = document.getElementById(errorId);
  if (input) input.classList.remove('error');
  if (error) error.textContent = '';
}

/** Clears all form field errors */
function clearAllErrors() {
  clearFieldError('voterId',  'voterIdError');
  clearFieldError('voterPin', 'voterPinError');
  hideAlert(document.getElementById('loginAlert'));
}

/**
 * Shows a styled alert box inside a form.
 * @param {HTMLElement} el
 * @param {'error'|'success'} type
 * @param {string} message
 */
function showAlert(el, type, message) {
  if (!el) return;
  el.className    = 'form-alert ' + type;
  el.textContent  = message;
}

/** Hides and clears an alert box */
function hideAlert(el) {
  if (!el) return;
  el.className   = 'form-alert';
  el.textContent = '';
}

/* ============================================================
   13. GENERAL UTILITIES
============================================================ */

/**
 * Sets the textContent of an element by ID.
 * @param {string} id
 * @param {string|number} value
 */
function setEl(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/**
 * Escapes HTML special characters to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
  const map = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":"&#039;" };
  return String(str).replace(/[&<>"']/g, m => map[m]);
}

/* ============================================================
   14. CANDIDATE CARD RESET
   Used when a new voter logs in so cards are fresh.
============================================================ */
function resetCandidateCards() {
  const cards = document.querySelectorAll('.candidate-card');
  cards.forEach(card => {
    card.classList.remove('voted', 'selected');
    const btn = card.querySelector('.btn-vote');
    if (btn) {
      btn.disabled    = false;
      btn.textContent = 'Cast Vote';
    }
  });
}

/* ============================================================
   15. MODAL EVENT LISTENERS
============================================================ */
function initModal() {
  const cancelBtn  = document.getElementById('cancelVote');
  const confirmBtn = document.getElementById('confirmVote');
  const overlay    = document.getElementById('confirmModal');

  if (cancelBtn)  cancelBtn.addEventListener('click',  closeConfirmModal);
  if (confirmBtn) confirmBtn.addEventListener('click', confirmVote);

  // Close on overlay click (outside modal box)
  if (overlay) {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeConfirmModal();
    });
  }

  // Close on Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeConfirmModal();
  });
}

/* ============================================================
   16. ANIMATE ELEMENTS ON SECTION ENTRY
============================================================ */
function animateSectionEntry(sectionId) {
  const section = document.getElementById('section-' + sectionId);
  if (!section) return;

  const animatables = section.querySelectorAll(
    '.about-card, .candidate-card, .admin-card, .stat-box, .timeline-step'
  );

  animatables.forEach((el, i) => {
    el.style.opacity   = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = `opacity 0.4s ${i * 0.08}s ease, transform 0.4s ${i * 0.08}s ease`;

    // Trigger animation on next frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.opacity   = '1';
        el.style.transform = 'translateY(0)';
      });
    });
  });
}

/* ============================================================
   17. OVERRIDE showSection TO ADD ANIMATIONS
   Wraps the original showSection to hook in animations.
============================================================ */
(function wrapShowSection() {
  const _original = showSection;

  // Re-assign showSection globally
  window.showSection = function(sectionId) {
    _original(sectionId);
    setTimeout(() => animateSectionEntry(sectionId), 50);
  };
})();

/* ============================================================
   18. INITIALISATION — Run on DOMContentLoaded
============================================================ */
document.addEventListener('DOMContentLoaded', () => {

  // Initialise all components
  initNavbar();
  initLoginForm();
  initVotingDashboard();
  initModal();

  // Show landing section by default
  showSection('home');

  // Animate hero elements in
  const heroContent = document.querySelector('.hero-content');
  if (heroContent) {
    heroContent.style.animation = 'fadeIn 0.8s ease both';
  }

  // Initial results render (with mock data)
  renderResults();
  renderAdmin();

  console.log(
    '%c BlockVote Loaded ✓ ',
    'background: #00c878; color: #060d1a; font-weight: bold; padding: 4px 8px; border-radius: 4px;'
  );
});
