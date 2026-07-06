document.addEventListener('DOMContentLoaded', () => {
  // App State
  const state = {
    currentView: 'dashboard',
    sidebarCollapsed: false,
    animationsEnabled: true,
    predictionsHistory: [],
    mockProfiles: [],
    activeReportData: null
  };

  // Pagination Settings
  let profilesCurrentPage = 1;
  const profilesPerPage = 6;
  window.charts = {};

  /* ========================================================
     NAVIGATION SYSTEM (SPA)
     ======================================================== */
  const menuItems = document.querySelectorAll('.menu-item');
  menuItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const viewId = item.getAttribute('data-view');
      if (viewId) {
        switchView(viewId);
      }
    });
  });

  function switchView(viewId) {
    state.currentView = viewId;
    
    // Update menu UI
    menuItems.forEach(item => {
      if (item.getAttribute('data-view') === viewId) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Toggle View Sections
    const views = document.querySelectorAll('.view-panel');
    views.forEach(view => {
      view.classList.remove('active');
      view.style.display = 'none';
    });

    const targetView = document.getElementById(`view-${viewId}`);
    if (targetView) {
      targetView.style.display = 'flex';
      // Reflow for transition animation
      targetView.offsetHeight;
      targetView.classList.add('active');
    }

    // Trigger visual initializations per page
    if (viewId === 'analytics') {
      initAnalyticsCharts();
    } else if (viewId === 'dashboard') {
      updateDashboardKPIs();
    } else if (viewId === 'history') {
      renderHistoryTable();
    } else if (viewId === 'assessment') {
      // Trigger feature importance progress bars animation
      animateFeatureImportance();
    }
  }

  window.switchView = switchView; // Expose globally for cross-page navigation

  /* ========================================================
     COLLAPSIBLE SIDEBAR
     ======================================================== */
  function initSidebar() {
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('sidebar-toggle');
    const container = document.getElementById('app-container');

    toggleBtn.addEventListener('click', () => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      if (state.sidebarCollapsed) {
        sidebar.classList.add('collapsed');
        container.classList.add('sidebar-collapsed');
      } else {
        sidebar.classList.remove('collapsed');
        container.classList.remove('sidebar-collapsed');
      }
      
      // Resize charts if analytics is visible
      if (state.currentView === 'analytics' && window.charts) {
        setTimeout(() => {
          Object.values(window.charts).forEach(c => c.resize());
        }, 300);
      }
    });
  }

  /* ========================================================
     LIVE CLOCK & METADATA
     ======================================================== */
  function initClock() {
    const clockEl = document.getElementById('header-clock');
    
    function updateClock() {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', { hour12: false, fractionalSecondDigits: 1 });
      const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
      clockEl.textContent = `${dateStr.toUpperCase()} - ${timeStr}`;
    }
    
    setInterval(updateClock, 100);
    updateClock();
  }

  /* ========================================================
     BACKGROUND CANVAS PARTICLES
     ======================================================== */

  function initCanvasParticles() {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let canvasAnimationId = null;
    let particles = [];
    
    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    class Particle {
      constructor() {
        this.reset();
      }
      reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.vx = (Math.random() - 0.5) * 0.35;
        this.vy = (Math.random() - 0.5) * 0.35;
        this.radius = Math.random() * 1.5 + 0.5;
        this.alpha = Math.random() * 0.4 + 0.1;
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
          this.reset();
        }
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(79, 209, 197, ${this.alpha})`;
        ctx.fill();
      }
    }

    function createParticles() {
      particles = [];
      const count = Math.min(Math.floor(canvas.width / 25), 65);
      for (let i = 0; i < count; i++) {
        particles.push(new Particle());
      }
    }
    
    createParticles();
    window.addEventListener('resize', createParticles);

    function animate() {
      if (!state.animationsEnabled) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      particles.forEach((p, idx) => {
        p.update();
        p.draw();
        
        // Draw links between nearby particles
        for (let j = idx + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
          if (dist < 120) {
            const alpha = (1 - dist / 120) * 0.08;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(79, 209, 197, ${alpha})`;
            ctx.stroke();
          }
        }
      });
      
      canvasAnimationId = requestAnimationFrame(animate);
    }
    
    animate();
    
    // Watch state to stop/start animation loop
    window.toggleCanvasParticles = (enabled) => {
      if (enabled) {
        if (!canvasAnimationId) animate();
      } else {
        if (canvasAnimationId) {
          cancelAnimationFrame(canvasAnimationId);
          canvasAnimationId = null;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
  }

  /* ========================================================
     MOCK DATA & DATABASE
     ======================================================== */
  function initMockProfiles() {
    state.mockProfiles = [
      { id: "PF-1001", name: "Jessica Miller", age: 43, income: 8400, credit_utilization: 0.12, open_loans: 7, late30: 0, late60: 0, late90: 0, real_estate: 1, debt_ratio: 0.15, dependents: 2, status: "Low Risk", verified: true, employer: "Vanguard Tech", years_employed: 6, industry: "Technology" },
      { id: "PF-1002", name: "Marcus Thorne", age: 29, income: 3800, credit_utilization: 0.88, open_loans: 9, late30: 2, late60: 1, late90: 0, real_estate: 0, debt_ratio: 0.54, dependents: 0, status: "High Risk", verified: false, employer: "Gig Logistics", years_employed: 1, industry: "Transport" },
      { id: "PF-1003", name: "Sarah Jenkins", age: 52, income: 14500, credit_utilization: 0.04, open_loans: 12, late30: 0, late60: 0, late90: 0, real_estate: 2, debt_ratio: 0.28, dependents: 1, status: "Low Risk", verified: true, employer: "Merck Pharma", years_employed: 11, industry: "Healthcare" },
      { id: "PF-1004", name: "David Chen", age: 34, income: 6200, credit_utilization: 0.31, open_loans: 5, late30: 0, late60: 0, late90: 0, real_estate: 1, debt_ratio: 0.33, dependents: 2, status: "Low Risk", verified: true, employer: "Apex Solutions", years_employed: 4, industry: "Professional Services" },
      { id: "PF-1005", name: "Elena Rostova", age: 41, income: 5100, credit_utilization: 0.58, open_loans: 8, late30: 1, late60: 0, late90: 0, real_estate: 1, debt_ratio: 0.42, dependents: 3, status: "Moderate Risk", verified: true, employer: "City Schools", years_employed: 8, industry: "Education" },
      { id: "PF-1006", name: "William Hayes", age: 25, income: 2900, credit_utilization: 0.95, open_loans: 4, late30: 3, late60: 2, late90: 1, real_estate: 0, debt_ratio: 0.65, dependents: 0, status: "High Risk", verified: false, employer: "Independent", years_employed: 2, industry: "Self-Employed" },
      { id: "PF-1007", name: "Amira Kanaan", age: 48, income: 11200, credit_utilization: 0.18, open_loans: 10, late30: 0, late60: 0, late90: 0, real_estate: 2, debt_ratio: 0.22, dependents: 1, status: "Low Risk", verified: true, employer: "Horizon Bank", years_employed: 9, industry: "Finance" },
      { id: "PF-1008", name: "Tyler Durden", age: 31, income: 1800, credit_utilization: 0.99, open_loans: 3, late30: 4, late60: 3, late90: 2, real_estate: 0, debt_ratio: 0.92, dependents: 0, status: "High Risk", verified: false, employer: "Paper Street Soap", years_employed: 1, industry: "Manufacturing" },
      { id: "PF-1009", name: "Clara Oswald", age: 30, income: 4500, credit_utilization: 0.27, open_loans: 6, late30: 0, late60: 0, late90: 0, real_estate: 1, debt_ratio: 0.35, dependents: 0, status: "Low Risk", verified: true, employer: "BBC Education", years_employed: 3, industry: "Education" },
      { id: "PF-1010", name: "Gregory House", age: 56, income: 18500, credit_utilization: 0.08, open_loans: 11, late30: 1, late60: 0, late90: 0, real_estate: 3, debt_ratio: 0.31, dependents: 0, status: "Low Risk", verified: true, employer: "PPTH Hospital", years_employed: 15, industry: "Healthcare" },
      { id: "PF-1011", name: "Peter Parker", age: 22, income: 2400, credit_utilization: 0.65, open_loans: 5, late30: 0, late60: 1, late90: 0, real_estate: 0, debt_ratio: 0.48, dependents: 1, status: "Moderate Risk", verified: false, employer: "Daily Bugle", years_employed: 2, industry: "Media" },
      { id: "PF-1012", name: "Bruce Wayne", age: 39, income: 95000, credit_utilization: 0.01, open_loans: 15, late30: 0, late60: 0, late90: 0, real_estate: 5, debt_ratio: 0.05, dependents: 3, status: "Low Risk", verified: true, employer: "Wayne Enterprises", years_employed: 12, industry: "Executive" }
    ];
  }

  // Load static/custom profile data to the form
  window.loadProfileToLedger = (profileId) => {
    const profile = state.mockProfiles.find(p => p.id === profileId);
    if (!profile) return;
    
    // Populate form fields
    document.getElementById('applicant_name').value = profile.name;
    document.getElementById('age').value = profile.age;
    document.getElementById('dependents').value = profile.dependents;
    document.getElementById('credit_utilization').value = profile.credit_utilization;
    document.getElementById('open_loans').value = profile.open_loans;
    document.getElementById('late30').value = profile.late30;
    document.getElementById('late60').value = profile.late60;
    document.getElementById('late90').value = profile.late90;
    document.getElementById('real_estate').value = profile.real_estate;
    document.getElementById('monthly_income').value = profile.income;
    document.getElementById('debt_ratio').value = profile.debt_ratio;
    
    // Optional descriptive fields
    document.getElementById('loan_amount').value = Math.floor(profile.income * 2.8);
    document.getElementById('employer_name').value = profile.employer || 'Corporate';
    document.getElementById('employment_term').value = profile.years_employed || 3;
    document.getElementById('employment_industry').value = profile.industry || 'Other';
    
    // Go to assessment view
    switchView('assessment');
    
    // Clear any results from previous run
    document.getElementById('results-readout-area').style.display = 'none';
    setGaugeValue(0);
    
    // Live validate populated form
    validateAllInputs();
  };

  /* ========================================================
     FORM VALIDATION SYSTEM
     ======================================================== */
  function initFormValidation() {
    const inputs = document.querySelectorAll('#risk-assessment-form input, #risk-assessment-form select');
    inputs.forEach(input => {
      input.addEventListener('input', () => {
        validateField(input);
      });
      input.addEventListener('change', () => {
        validateField(input);
      });
    });
  }

  function validateField(input) {
    const val = parseFloat(input.value);
    const id = input.id;
    let valid = true;
    let hint = '';

    if (input.required && input.value.trim() === '') {
      valid = false;
      hint = 'This field is required.';
    } else if (id === 'credit_utilization') {
      if (val < 0 || val > 5) {
        valid = false;
        hint = 'Must be between 0.0 and 5.0';
      } else if (val > 1) {
        hint = '⚠️ High utilization: Exceeds 100% of limits.';
      }
    } else if (id === 'age') {
      if (val < 18 || val > 110) {
        valid = false;
        hint = 'Valid age range: 18 - 110 years.';
      }
    } else if (id === 'debt_ratio') {
      if (val < 0 || val > 5) {
        valid = false;
        hint = 'Must be between 0.0 and 5.0';
      } else if (val > 0.45) {
        hint = '⚠️ High debt loading detected.';
      }
    } else if (id === 'monthly_income') {
      if (val < 0) {
        valid = false;
        hint = 'Income cannot be negative.';
      }
    } else if (id === 'late30' || id === 'late60' || id === 'late90') {
      if (val < 0 || val > 99) {
        valid = false;
        hint = 'Must be positive count.';
      } else if (val > 3) {
        hint = '⚠️ Severe delinquency history detected.';
      }
    }

    const fieldGroup = input.closest('.form-group');
    if (!fieldGroup) return;

    let warningLabel = fieldGroup.querySelector('.validation-warning');
    if (!warningLabel) {
      warningLabel = document.createElement('span');
      warningLabel.className = 'validation-warning';
      warningLabel.style.fontSize = '10.5px';
      warningLabel.style.marginTop = '4px';
      fieldGroup.appendChild(warningLabel);
    }

    if (!valid) {
      input.style.borderColor = 'var(--color-danger)';
      warningLabel.style.color = 'var(--color-danger)';
      warningLabel.textContent = hint;
    } else if (hint.startsWith('⚠️')) {
      input.style.borderColor = 'var(--color-warning)';
      warningLabel.style.color = 'var(--color-warning)';
      warningLabel.textContent = hint;
    } else {
      input.style.borderColor = 'var(--border-color)';
      warningLabel.textContent = '';
    }
    
    return valid;
  }

  function validateAllInputs() {
    const inputs = document.querySelectorAll('#risk-assessment-form input:required');
    let allValid = true;
    inputs.forEach(input => {
      if (!validateField(input)) {
        allValid = false;
      }
    });
    return allValid;
  }

  /* ========================================================
     FORM SUBMIT & MACHINE LEARNING INFERENCE
     ======================================================== */
  function initFormSubmit() {
    const form = document.getElementById('risk-assessment-form');
    const submitBtn = document.getElementById('btn-run-assessment');
    const loader = document.getElementById('assessment-loader');
    const resultsContainer = document.getElementById('results-readout-area');
    const errorBox = document.getElementById('form-error-msg');
    
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox.style.display = 'none';
      resultsContainer.style.display = 'none';

      if (!validateAllInputs()) {
        errorBox.textContent = 'Please correct the validation errors in the ledger fields.';
        errorBox.style.display = 'block';
        return;
      }

      const applicantName = document.getElementById('applicant_name').value || 'Unnamed Applicant';
      const payload = {
        credit_utilization: parseFloat(document.getElementById('credit_utilization').value),
        age: parseFloat(document.getElementById('age').value),
        late30: parseFloat(document.getElementById('late30').value),
        debt_ratio: parseFloat(document.getElementById('debt_ratio').value),
        monthly_income: parseFloat(document.getElementById('monthly_income').value),
        open_loans: parseFloat(document.getElementById('open_loans').value),
        late90: parseFloat(document.getElementById('late90').value),
        real_estate: parseFloat(document.getElementById('real_estate').value),
        late60: parseFloat(document.getElementById('late60').value),
        dependents: parseFloat(document.getElementById('dependents').value)
      };

      // Enter loading state
      submitBtn.disabled = true;
      loader.style.display = 'flex';
      
      const stepEl = document.getElementById('loader-step-text');
      const steps = [
        "Normalizing applicant parameters...",
        "Applying StandardScaler weights...",
        "Querying Gradient-Boosted decision trees...",
        "Assessing delinquency likelihood...",
        "Compiling decision matrices..."
      ];
      
      let stepIdx = 0;
      const stepTimer = setInterval(() => {
        if (stepIdx < steps.length) {
          stepEl.textContent = steps[stepIdx++];
        }
      }, 500);

      try {
        const response = await fetch('/predict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          throw new Error(`Server returned HTTP ${response.status}`);
        }

        const data = await response.json();
        
        // Wait a small bit for realistic loading aesthetics
        await new Promise(resolve => setTimeout(resolve, 800));

        clearInterval(stepTimer);
        loader.style.display = 'none';
        
        // Render Output Report & Save to LocalStorage
        processPredictionResults(applicantName, payload, data);

      } catch (err) {
        clearInterval(stepTimer);
        loader.style.display = 'none';
        errorBox.textContent = `Scoring server unreachable: ${err.message}`;
        errorBox.style.display = 'block';
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  /* ========================================================
     RATING ENGINE & DECISION COMPILER
     ======================================================== */
  function processPredictionResults(name, inputs, output) {
    const probability = output.probability; // 0.0 to 100.0
    const prediction = output.prediction;   // 0 or 1
    
    // Interpret Risk Profile
    let rating = 'Low Risk';
    let ratingClass = 'low';
    let recommendation = 'Approve (Low Risk)';
    let recClass = 'approve';
    let confidence = 100 - Math.abs(probability - 50) * 2; // Derived confidence metric

    if (probability >= 66) {
      rating = 'High Risk';
      ratingClass = 'high';
      recommendation = 'Reject (High Probability of Default)';
      recClass = 'reject';
    } else if (probability >= 30) {
      rating = 'Moderate Risk';
      ratingClass = 'moderate';
      recommendation = 'Approve with Monitoring (Requires Co-signer/Collateral)';
      recClass = 'review';
    }

    // Dynamic Decision Summary
    const decisionSummary = compileDecisionSummary(name, inputs, probability, rating);
    
    // Dynamic insights lists
    const insights = generateInsights(inputs);

    const timeStamp = new Date().toISOString();

    const resultRecord = {
      id: "LOG-" + Math.floor(Math.random() * 900000 + 100000),
      timestamp: timeStamp,
      applicant: name,
      score: probability,
      verdict: rating,
      prediction: prediction,
      confidence: confidence,
      inputs: inputs,
      recommendation: recommendation,
      summary: decisionSummary,
      insights: insights
    };

    // Store in state and LocalStorage
    state.predictionsHistory.unshift(resultRecord);
    saveHistoryToStorage();
    updateDashboardKPIs();

    // Set Report Target Data
    state.activeReportData = resultRecord;

    // Render in UI
    renderResultsPanel(resultRecord, ratingClass, recClass);
  }

  function compileDecisionSummary(name, inputs, probability, rating) {
    if (rating === 'Low Risk') {
      return `${name} exhibits a solid credit capacity with an estimated default probability of ${probability.toFixed(1)}%. Key parameters like credit utilization and delinquent accounts are within standard safety thresholds. Recommend immediate approval at prevailing prime rates.`;
    } else if (rating === 'Moderate Risk') {
      return `Underwriting ledger for ${name} indicates moderate exposure risk (Default Probability: ${probability.toFixed(1)}%). Elevated debt ratio or minor historical delinquencies warrant additional terms. Recommend approval capped at standard lending limits with structured monthly monitoring.`;
    } else {
      return `Credit application rejected. Automated score indicates high likelihood of default within 24 months (${probability.toFixed(1)}%). Core structural warning signs identified in payment history or extreme balance exposure. Recommend manual credit repair before resubmitting.`;
    }
  }

  function generateInsights(inputs) {
    const positive = [];
    const negative = [];
    const warnings = [];

    // Utilization
    if (inputs.credit_utilization <= 0.3) {
      positive.push("Excellent credit utilization ratio (below 30%).");
    } else if (inputs.credit_utilization > 0.8) {
      negative.push("Extremely high credit utilization indicates balance maxing.");
      warnings.push("Credit utilization is near critical exposure thresholds.");
    } else {
      warnings.push("Moderate credit utilization suggests revolving debt balances.");
    }

    // Delinquencies
    const totalLate = inputs.late30 + inputs.late60 + inputs.late90;
    if (totalLate === 0) {
      positive.push("Spotless payment history with zero recent delinquencies.");
    } else {
      if (inputs.late90 > 0) {
        negative.push(`Severe default alert: ${inputs.late90} late payments exceeding 90 days.`);
        warnings.push("90+ day late payments significantly reduce credit rating.");
      }
      if (inputs.late60 > 0 || inputs.late30 > 0) {
        negative.push(`Recent delinquency history detected in past 24 months (${inputs.late30 + inputs.late60} times).`);
      }
    }

    // Financial leverage
    if (inputs.debt_ratio <= 0.3) {
      positive.push("Healthy Debt-to-Income (DTI) ratio, indicating strong repayment capacity.");
    } else if (inputs.debt_ratio > 0.5) {
      negative.push(`High DTI ratio of ${(inputs.debt_ratio * 100).toFixed(0)}% indicates high financial leverage.`);
      warnings.push("High leverage reduces applicant's budget flexibility.");
    }

    // Income
    if (inputs.monthly_income > 8000) {
      positive.push(`High income level ($${inputs.monthly_income.toLocaleString()}/mo) provides strong debt service buffer.`);
    } else if (inputs.monthly_income < 3000) {
      warnings.push("Moderate income restricts maximum safe borrowing capacity.");
    }

    // Accounts capacity
    if (inputs.open_loans > 10) {
      warnings.push(`High active loan/credit line count (${inputs.open_loans} open lines) may complicate debt management.`);
    }

    return { positive, negative, warnings };
  }

  function renderResultsPanel(log, ratingClass, recClass) {
    const resultsContainer = document.getElementById('results-readout-area');
    
    // Set score percentage and rating badges
    document.getElementById('results-score-value').innerHTML = `${log.score.toFixed(1)}<span style="font-size:16px;color:var(--text-secondary)">%</span>`;
    
    const badge = document.getElementById('results-score-badge');
    badge.className = `score-badge ${ratingClass}`;
    badge.innerHTML = `<span style="width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 8px currentColor"></span>${log.verdict}`;

    // Render detailed stats
    document.getElementById('results-val-confidence').textContent = `${log.confidence.toFixed(0)}%`;
    document.getElementById('results-val-probability').textContent = `${log.score.toFixed(1)}%`;
    document.getElementById('results-val-timestamp').textContent = new Date(log.timestamp).toLocaleTimeString();
    
    // Recommendation card
    const recBox = document.getElementById('results-rec-box');
    recBox.className = `recommendations-box ${recClass}`;
    document.getElementById('results-rec-title').textContent = log.recommendation;
    document.getElementById('results-rec-summary').textContent = log.summary;

    // Positive / Negative factor list
    const posList = document.getElementById('results-list-positive');
    const negList = document.getElementById('results-list-negative');
    const warnList = document.getElementById('results-list-warnings');

    posList.innerHTML = '';
    negList.innerHTML = '';
    warnList.innerHTML = '';

    if (log.insights.positive.length === 0) posList.innerHTML = '<li>No positive credit markers identified.</li>';
    else log.insights.positive.forEach(txt => posList.innerHTML += `<li>${txt}</li>`);

    if (log.insights.negative.length === 0) negList.innerHTML = '<li>No major negative credit factors identified.</li>';
    else log.insights.negative.forEach(txt => negList.innerHTML += `<li>${txt}</li>`);

    if (log.insights.warnings.length === 0) warnList.innerHTML = '<li>No critical warnings in this ledger profile.</li>';
    else log.insights.warnings.forEach(txt => warnList.innerHTML += `<li>${txt}</li>`);

    // Show panel
    resultsContainer.style.display = 'flex';
    
    // Animate Gauge Arc & Needle
    setGaugeValue(log.score);
  }

  function setGaugeValue(pct) {
    const gaugeArc = document.getElementById('results-gauge-arc');
    const gaugeNeedle = document.getElementById('results-gauge-needle');
    if (!gaugeArc || !gaugeNeedle) return;
    
    // Arc is radius 90, so total perimeter of semicircle = pi * 90 = 282.7px
    const perimeter = 282.7;
    const offset = perimeter - (perimeter * pct) / 100;
    
    gaugeArc.style.strokeDashoffset = offset;
    
    // Semicircle gauge: Rotate needle from -90deg (0%) to +90deg (100%)
    const rotation = -90 + (pct * 1.8);
    gaugeNeedle.style.transform = `rotate(${rotation}deg)`;
  }

  /* ========================================================
     LOCAL STORAGE & HISTORY MANAGEMENT
     ======================================================== */
  function loadHistoryFromStorage() {
    const raw = localStorage.getItem('credit_risk_history');
    if (raw) {
      try {
        state.predictionsHistory = JSON.parse(raw);
      } catch (err) {
        state.predictionsHistory = [];
      }
    } else {
      // Seed initial dummy records if empty to look professional on first launch
      seedMockHistory();
    }
  }

  function saveHistoryToStorage() {
    localStorage.setItem('credit_risk_history', JSON.stringify(state.predictionsHistory));
  }

  function seedMockHistory() {
    const seedNames = ["Gregory House", "Tyler Durden", "Peter Parker", "Marcus Thorne"];
    const seedUtil = [0.08, 0.99, 0.65, 0.88];
    const seedIncome = [18500, 1800, 2400, 3800];
    const seedProb = [8.4, 98.2, 54.1, 88.5];
    const seedVerdict = ["Low Risk", "High Risk", "Moderate Risk", "High Risk"];
    
    const seeded = [];
    const date = new Date();
    for (let i = 0; i < 4; i++) {
      date.setHours(date.getHours() - (i + 1) * 2);
      const name = seedNames[i];
      const payload = {
        credit_utilization: seedUtil[i],
        age: 30 + i * 5,
        late30: i === 0 ? 1 : i,
        debt_ratio: 0.1 + i * 0.2,
        monthly_income: seedIncome[i],
        open_loans: 4 + i * 2,
        late90: i === 0 ? 0 : i - 1,
        real_estate: i === 0 ? 3 : 0,
        late60: 0,
        dependents: i % 2
      };
      
      const rating = seedVerdict[i];
      let recommendation = 'Approve (Low Risk)';
      let summary = '';
      if (rating === 'High Risk') {
        recommendation = 'Reject (High Probability of Default)';
      } else if (rating === 'Moderate Risk') {
        recommendation = 'Approve with Monitoring (Requires Co-signer/Collateral)';
      }
      summary = compileDecisionSummary(name, payload, seedProb[i], rating);
      const insights = generateInsights(payload);

      seeded.push({
        id: "LOG-" + (142000 + i * 420),
        timestamp: date.toISOString(),
        applicant: name,
        score: seedProb[i],
        verdict: rating,
        prediction: seedProb[i] > 50 ? 1 : 0,
        confidence: 100 - Math.abs(seedProb[i] - 50) * 2,
        inputs: payload,
        recommendation: recommendation,
        summary: summary,
        insights: insights
      });
    }
    
    state.predictionsHistory = seeded;
    saveHistoryToStorage();
  }

  function renderHistoryTable(filterQuery = '', filterVerdict = 'ALL') {
    const tableBody = document.getElementById('history-table-body');
    if (!tableBody) return;
    tableBody.innerHTML = '';

    const records = state.predictionsHistory.filter(rec => {
      const matchName = rec.applicant.toLowerCase().includes(filterQuery.toLowerCase());
      const matchVerdict = filterVerdict === 'ALL' || rec.verdict.toUpperCase().replace(' ', '_') === filterVerdict;
      return matchName && matchVerdict;
    });

    if (records.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 30px;">
            No assessment logs found matching filters.
          </td>
        </tr>
      `;
      return;
    }

    records.forEach(rec => {
      const dateStr = new Date(rec.timestamp).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });
      const row = document.createElement('tr');
      
      let badgeCls = 'low';
      if (rec.verdict === 'High Risk') badgeCls = 'high';
      else if (rec.verdict === 'Moderate Risk') badgeCls = 'moderate';

      row.innerHTML = `
        <td class="mono-cell">${rec.id}</td>
        <td class="mono-cell">${dateStr}</td>
        <td><strong>${rec.applicant}</strong></td>
        <td class="mono-cell">${rec.score.toFixed(1)}%</td>
        <td><span class="badge-risk ${badgeCls}">${rec.verdict}</span></td>
        <td class="mono-cell">$${rec.inputs.monthly_income.toLocaleString()}</td>
        <td class="action-buttons-cell">
          <button class="btn-table-action primary-hover" onclick="viewHistoryReport('${rec.id}')">Report</button>
          <button class="btn-table-action" onclick="reloadHistoryLedger('${rec.id}')">Load</button>
          <button class="btn-table-action danger-hover" onclick="deleteHistoryRecord('${rec.id}')">Delete</button>
        </td>
      `;
      
      tableBody.appendChild(row);
    });
  }

  // Reload history record into assessment form for editing/rescoring
  window.reloadHistoryLedger = (logId) => {
    const log = state.predictionsHistory.find(r => r.id === logId);
    if (!log) return;
    
    // Set fields
    document.getElementById('applicant_name').value = log.applicant;
    document.getElementById('age').value = log.inputs.age;
    document.getElementById('dependents').value = log.inputs.dependents;
    document.getElementById('credit_utilization').value = log.inputs.credit_utilization;
    document.getElementById('open_loans').value = log.inputs.open_loans;
    document.getElementById('late30').value = log.inputs.late30;
    document.getElementById('late60').value = log.inputs.late60;
    document.getElementById('late90').value = log.inputs.late90;
    document.getElementById('real_estate').value = log.inputs.real_estate;
    document.getElementById('monthly_income').value = log.inputs.monthly_income;
    document.getElementById('debt_ratio').value = log.inputs.debt_ratio;
    
    // Go to assessment view
    switchView('assessment');
    
    // Clear any results from previous run
    document.getElementById('results-readout-area').style.display = 'none';
    setGaugeValue(0);
    
    validateAllInputs();
  };

  // Delete specific history record
  window.deleteHistoryRecord = (logId) => {
    state.predictionsHistory = state.predictionsHistory.filter(r => r.id !== logId);
    saveHistoryToStorage();
    renderHistoryTable(
      document.getElementById('history-search-input').value,
      document.getElementById('history-filter-verdict').value
    );
    updateDashboardKPIs();
  };

  // View report for specific history record
  window.viewHistoryReport = (logId) => {
    const log = state.predictionsHistory.find(r => r.id === logId);
    if (!log) return;
    
    state.activeReportData = log;
    renderReportSheet(log);
    switchView('reports');
  };

  function initHistorySearch() {
    const searchInput = document.getElementById('history-search-input');
    const filterSelect = document.getElementById('history-filter-verdict');
    const clearBtn = document.getElementById('btn-clear-history');
    const csvBtn = document.getElementById('btn-export-csv');

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        renderHistoryTable(searchInput.value, filterSelect.value);
      });
    }

    if (filterSelect) {
      filterSelect.addEventListener('change', () => {
        renderHistoryTable(searchInput.value, filterSelect.value);
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (confirm("Are you sure you want to permanently clear all assessment logs? This cannot be undone.")) {
          state.predictionsHistory = [];
          saveHistoryToStorage();
          renderHistoryTable();
          updateDashboardKPIs();
        }
      });
    }

    if (csvBtn) {
      csvBtn.addEventListener('click', () => {
        exportHistoryToCSV();
      });
    }
  }

  function exportHistoryToCSV() {
    if (state.predictionsHistory.length === 0) {
      alert("No assessment records found to export.");
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Log ID,Timestamp,Applicant Name,Age,Monthly Income,Credit Utilization,DTI Ratio,Open Loans,Late 30-59 Days,Late 60-89 Days,Late 90+ Days,Real Estate Loans,Dependents,Risk Probability,Risk Verdict\r\n";

    state.predictionsHistory.forEach(log => {
      const row = [
        log.id,
        log.timestamp,
        `"${log.applicant}"`,
        log.inputs.age,
        log.inputs.monthly_income,
        log.inputs.credit_utilization,
        log.inputs.debt_ratio,
        log.inputs.open_loans,
        log.inputs.late30,
        log.inputs.late60,
        log.inputs.late90,
        log.inputs.real_estate,
        log.inputs.dependents,
        log.score.toFixed(2),
        log.verdict
      ].join(",");
      csvContent += row + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `underwriting_history_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /* ========================================================
     CUSTOMER PROFILES VIEW (WITH FILTERS & PAGINATION)
     ======================================================== */

  function initProfilesTable() {
    const searchInput = document.getElementById('profile-search-input');
    const riskFilter = document.getElementById('profile-filter-risk');
    
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        profilesCurrentPage = 1;
        renderProfilesList();
      });
    }

    if (riskFilter) {
      riskFilter.addEventListener('change', () => {
        profilesCurrentPage = 1;
        renderProfilesList();
      });
    }
    
    renderProfilesList();
  }

  function renderProfilesList() {
    const tbody = document.getElementById('profiles-table-body');
    if (!tbody) return;
    
    const searchVal = document.getElementById('profile-search-input').value.toLowerCase();
    const riskVal = document.getElementById('profile-filter-risk').value;

    const filtered = state.mockProfiles.filter(p => {
      const matchName = p.name.toLowerCase().includes(searchVal);
      const matchRisk = riskVal === 'ALL' || p.status.toUpperCase().replace(' ', '_') === riskVal;
      return matchName && matchRisk;
    });

    // Pagination bounds
    const totalPages = Math.ceil(filtered.length / profilesPerPage) || 1;
    if (profilesCurrentPage > totalPages) profilesCurrentPage = totalPages;

    const startIdx = (profilesCurrentPage - 1) * profilesPerPage;
    const endIdx = startIdx + profilesPerPage;
    const paginated = filtered.slice(startIdx, endIdx);

    tbody.innerHTML = '';

    if (paginated.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 30px;">
            No customer profiles found.
          </td>
        </tr>
      `;
      document.getElementById('profile-pagination-info').textContent = "Showing 0 of 0 entries";
      return;
    }

    paginated.forEach(p => {
      let riskBadge = 'low';
      if (p.status === 'High Risk') riskBadge = 'danger';
      else if (p.status === 'Moderate Risk') riskBadge = 'warning';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="mono-cell">${p.id}</td>
        <td><strong>${p.name}</strong></td>
        <td class="mono-cell">${p.age}</td>
        <td class="mono-cell">$${p.income.toLocaleString()}</td>
        <td class="mono-cell">${(p.credit_utilization * 100).toFixed(0)}%</td>
        <td><span class="badge-risk ${p.status === 'Low Risk' ? 'low' : p.status === 'Moderate Risk' ? 'moderate' : 'high'}">${p.status}</span></td>
        <td class="action-buttons-cell">
          <button class="btn-table-action primary-hover" onclick="loadProfileToLedger('${p.id}')">Evaluate</button>
          <button class="btn-table-action" onclick="viewProfileRecordReport('${p.id}')">View Details</button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    // Update pagination footer
    document.getElementById('profile-pagination-info').textContent = `Showing ${startIdx + 1} to ${Math.min(endIdx, filtered.length)} of ${filtered.length} entries`;
    
    // Render page controls
    renderProfilesPaginationControls(totalPages);
  }

  function renderProfilesPaginationControls(totalPages) {
    const container = document.getElementById('profile-pagination-controls');
    if (!container) return;
    container.innerHTML = '';

    const prevBtn = document.createElement('button');
    prevBtn.className = 'btn-table-action';
    prevBtn.textContent = '◀';
    prevBtn.disabled = profilesCurrentPage === 1;
    prevBtn.addEventListener('click', () => {
      if (profilesCurrentPage > 1) {
        profilesCurrentPage--;
        renderProfilesList();
      }
    });
    container.appendChild(prevBtn);

    for (let i = 1; i <= totalPages; i++) {
      const pageBtn = document.createElement('button');
      pageBtn.className = `btn-table-action ${profilesCurrentPage === i ? 'primary-hover' : ''}`;
      if (profilesCurrentPage === i) pageBtn.style.borderColor = 'var(--color-primary)';
      pageBtn.textContent = i;
      pageBtn.addEventListener('click', () => {
        profilesCurrentPage = i;
        renderProfilesList();
      });
      container.appendChild(pageBtn);
    }

    const nextBtn = document.createElement('button');
    nextBtn.className = 'btn-table-action';
    nextBtn.textContent = '▶';
    nextBtn.disabled = profilesCurrentPage === totalPages;
    nextBtn.addEventListener('click', () => {
      if (profilesCurrentPage < totalPages) {
        profilesCurrentPage++;
        renderProfilesList();
      }
    });
    container.appendChild(nextBtn);
  }

  window.viewProfileRecordReport = (profileId) => {
    const profile = state.mockProfiles.find(p => p.id === profileId);
    if (!profile) return;

    // Compile temporary prediction values for this profile
    const inputs = {
      credit_utilization: profile.credit_utilization,
      age: profile.age,
      late30: profile.late30,
      debt_ratio: profile.debt_ratio,
      monthly_income: profile.income,
      open_loans: profile.open_loans,
      late90: profile.late90,
      real_estate: profile.real_estate,
      late60: profile.late60,
      dependents: profile.dependents
    };
    
    const mockProb = profile.status === 'Low Risk' ? 12.3 : profile.status === 'Moderate Risk' ? 44.8 : 86.4;
    const details = {
      id: "MOCK-" + profileId.split('-')[1],
      timestamp: new Date().toISOString(),
      applicant: profile.name,
      score: mockProb,
      verdict: profile.status,
      prediction: profile.status === 'High Risk' ? 1 : 0,
      confidence: 88,
      inputs: inputs,
      recommendation: profile.status === 'Low Risk' ? 'Approve Loan (Low Exposure)' : profile.status === 'Moderate Risk' ? 'Approve with Monitoring' : 'Reject Application',
      summary: compileDecisionSummary(profile.name, inputs, mockProb, profile.status),
      insights: generateInsights(inputs)
    };

    state.activeReportData = details;
    renderReportSheet(details);
    switchView('reports');
  };

  /* ========================================================
     REPORTS WRITER & PDF/PRINT PREVIEW
     ======================================================== */
  function renderReportSheet(log) {
    if (!log) return;
    
    const sheet = document.getElementById('report-document-sheet');
    const dateStr = new Date(log.timestamp).toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' });
    
    let probColorClass = 'green';
    if (log.verdict === 'High Risk') probColorClass = 'red';
    else if (log.verdict === 'Moderate Risk') probColorClass = 'orange';

    sheet.innerHTML = `
      <div class="report-header">
        <div class="report-title-block">
          <h1>Underwriting Assessment Sheet</h1>
          <p>Credit Risk Machine Learning Readout · Vault ID: ${log.id}</p>
        </div>
        <div class="report-meta-block">
          <div>Report Timestamp: <strong>${dateStr}</strong></div>
          <div>Model Version: <strong>GBC-Ensemble-v1.4.2</strong></div>
          <div>Classification Code: <strong>SYS-ACC-${log.prediction}</strong></div>
        </div>
      </div>

      <div class="report-grid-summary">
        <div class="report-sum-box">
          <div class="report-sum-label">Applicant Name</div>
          <div class="report-sum-value" style="font-size: 16px; font-family: var(--font-header)">${log.applicant}</div>
        </div>
        <div class="report-sum-box">
          <div class="report-sum-label">Delinquency Probability</div>
          <div class="report-sum-value ${probColorClass}">${log.score.toFixed(1)}%</div>
        </div>
        <div class="report-sum-box">
          <div class="report-sum-label">System Recommendation</div>
          <div class="report-sum-value" style="font-size: 13px; font-family: var(--font-header); color: #0f172a; text-transform: uppercase;">
            ${log.verdict}
          </div>
        </div>
      </div>

      <div class="report-section">
        <div class="report-section-title">Structural Risk Profile Summary</div>
        <p style="font-size:12.5px; line-height:1.6; color:#334155; margin-bottom:12px;">
          ${log.summary}
        </p>
      </div>

      <div class="report-section">
        <div class="report-section-title">Submitted Ledger Parameters</div>
        <table class="report-data-table">
          <thead>
            <tr>
              <th>Credit Variable Factor</th>
              <th>Reported Value</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Age of Applicant</td>
              <td>${log.inputs.age} years</td>
            </tr>
            <tr>
              <td>Revolving Credit Utilization Ratio</td>
              <td>${(log.inputs.credit_utilization * 100).toFixed(1)}%</td>
            </tr>
            <tr>
              <td>Debt-to-Income (DTI) Leverage Ratio</td>
              <td>${(log.inputs.debt_ratio * 100).toFixed(1)}%</td>
            </tr>
            <tr>
              <td>Monthly Gross Income</td>
              <td>$${log.inputs.monthly_income.toLocaleString()} USD</td>
            </tr>
            <tr>
              <td>Total Open Loans & Lines of Credit</td>
              <td>${log.inputs.open_loans} active lines</td>
            </tr>
            <tr>
              <td>30-59 Days Past Due History (Past 24 months)</td>
              <td>${log.inputs.late30} occurrences</td>
            </tr>
            <tr>
              <td>60-89 Days Past Due History (Past 24 months)</td>
              <td>${log.inputs.late60} occurrences</td>
            </tr>
            <tr>
              <td>90+ Days Past Due Default History</td>
              <td>${log.inputs.late90} occurrences</td>
            </tr>
            <tr>
              <td>Active Real Estate Mortgages</td>
              <td>${log.inputs.real_estate} active loans</td>
            </tr>
            <tr>
              <td>Number of Dependents</td>
              <td>${log.inputs.dependents} count</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="report-section">
        <div class="report-section-title">Credit Factors Assessment Checklists</div>
        <ul class="report-checklist">
          ${log.insights.positive.map(txt => `<li>${txt}</li>`).join('')}
          ${log.insights.negative.map(txt => `<li class="neg">${txt}</li>`).join('')}
          ${log.insights.warnings.map(txt => `<li class="neg">${txt}</li>`).join('')}
        </ul>
      </div>

      <div class="report-signatures">
        <div class="sig-block">
          <div class="sig-line"></div>
          <div>Lead Underwriter Signature</div>
          <div style="font-size:9px; margin-top:2px;">Credit Risk Committee</div>
        </div>
        <div class="sig-block">
          <div class="sig-line" style="border-bottom-style: dashed;"></div>
          <div>Authorized Risk Officer Stamp</div>
          <div style="font-size:9px; margin-top:2px;">Automated ML Assurance Seal</div>
        </div>
      </div>
    `;
  }

  // Wire Print Buttons
  const printBtn = document.getElementById('btn-print-report');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }

  /* ========================================================
     HOME DASHBOARD STATS UPDATER
     ======================================================== */
  function updateDashboardKPIs() {
    const todayCountEl = document.getElementById('kpi-today-predictions');
    const avgScoreEl = document.getElementById('kpi-avg-risk');
    const riskTrendEl = document.getElementById('kpi-risk-trend');
    const pendingQueueEl = document.getElementById('kpi-pending-queue');
    const dashboardHistoryList = document.getElementById('dashboard-recent-history-list');
    
    // Calculated stats
    const totalCount = state.predictionsHistory.length;
    todayCountEl.textContent = totalCount;
    
    let sumScore = 0;
    state.predictionsHistory.forEach(rec => sumScore += rec.score);
    const avgRisk = totalCount > 0 ? (sumScore / totalCount) : 24.3;
    avgScoreEl.textContent = `${avgRisk.toFixed(1)}%`;
    
    if (avgRisk < 30) {
      riskTrendEl.className = 'trend-badge up';
      riskTrendEl.textContent = 'LOW DELINQUENCY';
    } else if (avgRisk < 60) {
      riskTrendEl.className = 'trend-badge warning';
      riskTrendEl.textContent = 'MODERATE EXPOSURE';
    } else {
      riskTrendEl.className = 'trend-badge down';
      riskTrendEl.textContent = 'HIGH PROFILE ALERT';
    }

    // Dynamic queue size representation
    pendingQueueEl.textContent = Math.max(0, 7 - totalCount % 5);

    // Recent activity list inside dashboard
    if (dashboardHistoryList) {
      dashboardHistoryList.innerHTML = '';
      
      const recents = state.predictionsHistory.slice(0, 4);
      if (recents.length === 0) {
        dashboardHistoryList.innerHTML = `
          <div style="text-align: center; color: var(--text-muted); font-size: 12.5px; padding: 20px 0;">
            No assessment logs logged today. Use Risk Assessment to run evaluations.
          </div>
        `;
        return;
      }

      recents.forEach(rec => {
        const timeDiff = getRelativeTime(new Date(rec.timestamp));
        const div = document.createElement('div');
        div.className = `timeline-item ${rec.verdict === 'High Risk' ? 'danger' : rec.verdict === 'Moderate Risk' ? 'warning' : 'primary'}`;
        div.innerHTML = `
          <div class="timeline-dot"></div>
          <div class="timeline-content">
            <div class="timeline-time">${timeDiff}</div>
            <div class="timeline-title">${rec.applicant} evaluated</div>
            <div class="timeline-desc">
              Delinquency risk: <strong>${rec.score.toFixed(1)}%</strong> (${rec.verdict}).
              <a href="#" style="color:var(--color-primary);text-decoration:none;font-size:11px;margin-left:8px;" onclick="viewHistoryReport('${rec.id}'); return false;">View Report</a>
            </div>
          </div>
        `;
        dashboardHistoryList.appendChild(div);
      });
    }
  }

  function getRelativeTime(dateTime) {
    const elapsed = Date.now() - dateTime.getTime();
    const seconds = Math.floor(elapsed / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (seconds < 60) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return dateTime.toLocaleDateString();
  }

  /* ========================================================
     ANALYTICS GRAPHS (CHART.JS)
     ======================================================== */
  window.charts = {};

  function initAnalyticsCharts() {
    if (typeof Chart === 'undefined') {
      console.warn("Chart.js library is not loaded yet.");
      return;
    }

    // Chart Global Styling Overrides
    Chart.defaults.color = '#94a3b8';
    Chart.defaults.font.family = 'Inter';
    Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.05)';

    // Extract data from history logs
    const historyData = state.predictionsHistory;
    
    // Data structures for graphs
    const totalCount = historyData.length || 1;
    let lowCount = 0, modCount = 0, highCount = 0;
    
    // Distribution metrics
    const ageBuckets = { '18-29': 0, '30-39': 0, '40-49': 0, '50+': 0 };
    const incomeBuckets = { '<$4k': 0, '$4k-8k': 0, '$8k-12k': 0, '>$12k': 0 };

    historyData.forEach(item => {
      if (item.verdict === 'Low Risk') lowCount++;
      else if (item.verdict === 'Moderate Risk') modCount++;
      else if (item.verdict === 'High Risk') highCount++;

      // Age buckets
      const age = item.inputs.age;
      if (age < 30) ageBuckets['18-29']++;
      else if (age < 40) ageBuckets['30-39']++;
      else if (age < 50) ageBuckets['40-49']++;
      else ageBuckets['50+']++;

      // Income buckets
      const inc = item.inputs.monthly_income;
      if (inc < 4000) incomeBuckets['<$4k']++;
      else if (inc < 8000) incomeBuckets['$4k-8k']++;
      else if (inc < 12000) incomeBuckets['$8k-12k']++;
      else incomeBuckets['>$12k']++;
    });

    // Fallbacks if no history data exists
    if (historyData.length === 0) {
      lowCount = 6; modCount = 3; highCount = 2;
      ageBuckets['18-29'] = 3; ageBuckets['30-39'] = 4; ageBuckets['40-49'] = 2; ageBuckets['50+'] = 2;
      incomeBuckets['<$4k'] = 4; incomeBuckets['$4k-8k'] = 4; incomeBuckets['$8k-12k'] = 2; incomeBuckets['>$12k'] = 1;
    }

    // Chart 1: Risk Category Distribution (Pie Chart)
    renderPieChart('chart-risk-distribution', [lowCount, modCount, highCount], ['Low Risk', 'Moderate Risk', 'High Risk'], ['#4fd1c5', '#ffb703', '#ff5252']);

    // Chart 2: Monthly Predict Volumes (Simulated Trends)
    const recentScores = historyData.slice(0, 7).reverse().map(l => l.score);
    const recentLabels = historyData.slice(0, 7).reverse().map(l => l.applicant);
    renderLineChart('chart-prediction-trends', 
      recentScores.length > 0 ? recentScores : [12.4, 45.2, 88.5, 24.3, 14.8, 54.1, 8.4],
      recentLabels.length > 0 ? recentLabels : ['Sim #1', 'Sim #2', 'Sim #3', 'Sim #4', 'Sim #5', 'Sim #6', 'Sim #7']
    );

    // Chart 3: Age Distribution (Bar Chart)
    renderBarChart('chart-age-distribution', Object.values(ageBuckets), Object.keys(ageBuckets), 'Age Group Distribution', '#4fd1c5');

    // Chart 4: Income Distribution (Bar Chart)
    renderBarChart('chart-income-distribution', Object.values(incomeBuckets), Object.keys(incomeBuckets), 'Income Group Distribution', '#ffb703');
  }

  function renderPieChart(canvasId, dataVals, labels, bgColors) {
    if (window.charts[canvasId]) {
      window.charts[canvasId].destroy();
    }

    const ctx = document.getElementById(canvasId).getContext('2d');
    window.charts[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: dataVals,
          backgroundColor: bgColors,
          borderWidth: 2,
          borderColor: '#111622'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 12, padding: 15 }
          }
        },
        cutout: '60%'
      }
    });
  }

  function renderLineChart(canvasId, dataVals, labels) {
    if (window.charts[canvasId]) {
      window.charts[canvasId].destroy();
    }

    const ctx = document.getElementById(canvasId).getContext('2d');
    window.charts[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Default Risk Score (%)',
          data: dataVals,
          borderColor: '#4fd1c5',
          backgroundColor: 'rgba(79, 209, 197, 0.04)',
          borderWidth: 2,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#4fd1c5',
          pointBorderColor: '#111622',
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: { color: 'rgba(255, 255, 255, 0.05)' }
          },
          x: {
            grid: { display: false }
          }
        }
      }
    });
  }

  function renderBarChart(canvasId, dataVals, labels, datasetLabel, barColor) {
    if (window.charts[canvasId]) {
      window.charts[canvasId].destroy();
    }

    const ctx = document.getElementById(canvasId).getContext('2d');
    window.charts[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: datasetLabel,
          data: dataVals,
          backgroundColor: barColor,
          borderRadius: 4,
          maxBarThickness: 32
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            grid: { color: 'rgba(255, 255, 255, 0.05)' }
          },
          x: {
            grid: { display: false }
          }
        }
      }
    });
  }

  /* ========================================================
     FEATURE IMPORTANCE ANIMATIONS
     ======================================================== */
  function animateFeatureImportance() {
    const bars = document.querySelectorAll('.importance-bar-fill');
    
    // Delay slightly to allow element to load in view
    setTimeout(() => {
      bars.forEach(bar => {
        const val = bar.getAttribute('data-value');
        bar.style.width = `${val}%`;
      });
    }, 150);
  }

  /* ========================================================
     SETTINGS & THEME CONTROLLER
     ======================================================== */
  function initSettings() {
    const toggleAnimate = document.getElementById('settings-toggle-animations');
    
    if (toggleAnimate) {
      toggleAnimate.addEventListener('change', (e) => {
        state.animationsEnabled = e.target.checked;
        
        // Handle particle canvas state
        if (window.toggleCanvasParticles) {
          window.toggleCanvasParticles(state.animationsEnabled);
        }
      });
    }

    // Pre-populate report target sheet if we click view report before any predictions are run
    const viewReportMenuBtn = document.querySelector('[data-view="reports"]');
    if (viewReportMenuBtn) {
      viewReportMenuBtn.addEventListener('click', () => {
        if (!state.activeReportData && state.predictionsHistory.length > 0) {
          state.activeReportData = state.predictionsHistory[0];
          renderReportSheet(state.activeReportData);
        } else if (!state.activeReportData) {
          document.getElementById('report-document-sheet').innerHTML = `
            <div style="text-align: center; color: var(--text-muted); padding: 50px;">
              <h2>No Report Loaded</h2>
              <p style="margin-top:10px;">Submit a loan assessment or select a profile evaluate file first to populate this report template.</p>
            </div>
          `;
        }
      });
    }
  }

  // Initialize App
  initClock();
  initSidebar();
  initCanvasParticles();
  initMockProfiles();
  loadHistoryFromStorage();
  initFormValidation();
  initFormSubmit();
  initSettings();
  initHistorySearch();
  initProfilesTable();
  
  // Default first view selection
  switchView('dashboard');
  
  // Update stats counters on load
  updateDashboardKPIs();
});
