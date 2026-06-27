// Tainan History & Culture Interactive Quiz Core Logic

document.addEventListener('DOMContentLoaded', () => {
  // App State Variables
  let history = loadHistory();
  let currentQuizQuestions = [];
  let currentQuestionIndex = 0;
  let currentQuizAnswers = {}; // { q_id: { selected: 'A', isCorrect: true } }
  let currentMode = 'random'; // 'random' | 'full' | 'review'
  
  // DOM Elements
  // Views
  const viewHome = document.getElementById('view-home');
  const viewQuiz = document.getElementById('view-quiz');
  const viewSummary = document.getElementById('view-summary');
  const viewBrowse = document.getElementById('view-browse');
  
  // Global Header Badges
  const globalCorrectCountEl = document.getElementById('global-correct-count');
  const globalWrongCountEl = document.getElementById('global-wrong-count');
  
  // Home Elements
  const statCompletedPercentEl = document.getElementById('stat-completed-percent');
  const statMasteredEl = document.getElementById('stat-mastered');
  const statWrongBooksEl = document.getElementById('stat-wrong-books');
  const modeRandomBtn = document.getElementById('mode-random');
  const modeFullBtn = document.getElementById('mode-full');
  const modeReviewBtn = document.getElementById('mode-review');
  const modeBrowseBtn = document.getElementById('mode-browse');
  const wrongBadgeEl = document.getElementById('wrong-badge');
  const btnResetStats = document.getElementById('btn-reset-stats');
  
  // Quiz Elements
  const quizBackBtn = document.getElementById('quiz-back-btn');
  const quizTitleLabel = document.getElementById('quiz-title-label');
  const quizProgressText = document.getElementById('quiz-progress-text');
  const quizProgressPercent = document.getElementById('quiz-progress-percent');
  const quizProgressFill = document.getElementById('quiz-progress-fill');
  const quizQuestionText = document.getElementById('quiz-question-text');
  const optionButtons = document.querySelectorAll('.option-btn');
  const quizFeedbackBox = document.getElementById('quiz-feedback-box');
  const feedbackTitleEl = document.getElementById('feedback-title');
  const feedbackDetailEl = document.getElementById('feedback-detail');
  const btnNextQuestion = document.getElementById('btn-next-question');
  
  // Summary Elements
  const sumCorrectNum = document.getElementById('sum-correct-num');
  const sumWrongNum = document.getElementById('sum-wrong-num');
  const sumRatePercent = document.getElementById('sum-rate-percent');
  const roundWrongContainer = document.getElementById('round-wrong-container');
  const roundWrongList = document.getElementById('round-wrong-list');
  const btnSumHome = document.getElementById('btn-sum-home');
  const btnSumRetry = document.getElementById('btn-sum-retry');
  
  // Browse Elements
  const browseBackBtn = document.getElementById('browse-back-btn');
  const browseSearchInput = document.getElementById('browse-search-input');
  const browseListContainer = document.getElementById('browse-list-container');
  const filterBtns = document.querySelectorAll('.filter-btn');
  let currentBrowseFilter = 'all'; // 'all' | 'unattempted' | 'correct' | 'incorrect'

  // Header Logo click takes home
  document.getElementById('header-logo').addEventListener('click', () => {
    // If in the middle of quiz, confirm first
    if (viewQuiz.classList.contains('active')) {
      if (confirm('確定要結束目前的練習並返回首頁嗎？目前的進度將不會計入本次結算（但已回答題目的對錯記錄會保存）。')) {
        goHome();
      }
    } else {
      goHome();
    }
  });

  // Initialize App
  updateGlobalStats();
  
  // ================= EVENT LISTENERS =================
  
  // Navigation & Mode selection
  modeRandomBtn.addEventListener('click', () => startQuiz('random'));
  modeFullBtn.addEventListener('click', () => startQuiz('full'));
  modeReviewBtn.addEventListener('click', () => {
    const wrongCount = Object.values(history).filter(status => status === 'incorrect').length;
    if (wrongCount > 0) {
      startQuiz('review');
    }
  });
  modeBrowseBtn.addEventListener('click', () => {
    showView('view-browse');
    renderBrowseList();
  });
  
  // Reset Button
  btnResetStats.addEventListener('click', () => {
    if (confirm('您確定要重置所有答題歷史記錄與錯題本嗎？此動作將無法復原。')) {
      history = {};
      saveHistory(history);
      updateGlobalStats();
      alert('所有答題歷史記錄已重置。');
    }
  });
  
  // Quiz Action Events
  quizBackBtn.addEventListener('click', () => {
    if (confirm('確定要結束目前的練習並返回首頁嗎？')) {
      goHome();
    }
  });
  
  optionButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const option = btn.dataset.option;
      handleAnswerSelect(option);
    });
  });
  
  btnNextQuestion.addEventListener('click', nextQuestion);
  
  // Summary Navigation Events
  btnSumHome.addEventListener('click', goHome);
  btnSumRetry.addEventListener('click', () => {
    startQuiz(currentMode);
  });
  
  // Browse Action Events
  browseBackBtn.addEventListener('click', goHome);
  browseSearchInput.addEventListener('input', renderBrowseList);
  
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentBrowseFilter = btn.dataset.filter;
      renderBrowseList();
    });
  });

  // ================= CORE FUNCTIONS =================
  
  // LocalStorage Helpers
  function loadHistory() {
    try {
      const data = localStorage.getItem('tainan_quiz_history');
      return data ? JSON.parse(data) : {};
    } catch (e) {
      console.error("Error loading local storage history:", e);
      return {};
    }
  }
  
  function saveHistory(histObj) {
    try {
      localStorage.setItem('tainan_quiz_history', JSON.stringify(histObj));
    } catch (e) {
      console.error("Error saving local storage history:", e);
    }
  }
  
  // Update UI Stats Cards
  function updateGlobalStats() {
    const totalCount = QUESTIONS.length; // should be 300
    const historyEntries = Object.entries(history);
    
    const correctCount = historyEntries.filter(([_, status]) => status === 'correct').length;
    const incorrectCount = historyEntries.filter(([_, status]) => status === 'incorrect').length;
    const attemptedCount = historyEntries.length;
    
    const completedPercent = Math.round((attemptedCount / totalCount) * 100) || 0;
    
    // Update Home Stats Card values
    statCompletedPercentEl.textContent = `${completedPercent}%`;
    statMasteredEl.textContent = correctCount;
    statWrongBooksEl.textContent = incorrectCount;
    
    // Update Header badgets
    globalCorrectCountEl.textContent = correctCount;
    globalWrongCountEl.textContent = incorrectCount;
    
    // Update Review Mode Button state
    if (incorrectCount > 0) {
      modeReviewBtn.classList.remove('disabled');
      wrongBadgeEl.style.display = 'block';
      wrongBadgeEl.textContent = incorrectCount;
    } else {
      modeReviewBtn.classList.add('disabled');
      wrongBadgeEl.style.display = 'none';
    }
    
    // Update Browse filter buttons counts
    const btnAll = document.querySelector('.filter-btn[data-filter="all"]');
    const btnUnattempted = document.querySelector('.filter-btn[data-filter="unattempted"]');
    const btnCorrect = document.querySelector('.filter-btn[data-filter="correct"]');
    const btnIncorrect = document.querySelector('.filter-btn[data-filter="incorrect"]');
    
    const unattemptedCount = totalCount - attemptedCount;
    
    if (btnAll) btnAll.textContent = `全部 (${totalCount})`;
    if (btnUnattempted) btnUnattempted.textContent = `未答 (${unattemptedCount})`;
    if (btnCorrect) btnCorrect.textContent = `答對 (${correctCount})`;
    if (btnIncorrect) btnIncorrect.textContent = `答錯 (${incorrectCount})`;
  }
  
  // Show / Hide Panels
  function showView(viewId) {
    const views = [viewHome, viewQuiz, viewSummary, viewBrowse];
    views.forEach(v => {
      if (v.id === viewId) {
        v.classList.add('active');
      } else {
        v.classList.remove('active');
      }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  
  function goHome() {
    updateGlobalStats();
    showView('view-home');
  }
  
  // ================= QUIZ LOGIC =================
  
  function startQuiz(mode) {
    currentMode = mode;
    currentQuestionIndex = 0;
    currentQuizAnswers = {};
    
    if (mode === 'random') {
      quizTitleLabel.textContent = '隨機練習模式';
      // Shuffle & pick 20 questions
      const shuffled = [...QUESTIONS].sort(() => 0.5 - Math.random());
      currentQuizQuestions = shuffled.slice(0, 20);
    } else if (mode === 'full') {
      quizTitleLabel.textContent = '全題庫挑戰模式';
      // Use all 300 questions sequentially
      currentQuizQuestions = [...QUESTIONS];
    } else if (mode === 'review') {
      quizTitleLabel.textContent = '錯題本重練模式';
      // Pick all questions marked 'incorrect' in history
      const wrongIds = Object.entries(history)
        .filter(([_, status]) => status === 'incorrect')
        .map(([id, _]) => parseInt(id));
        
      currentQuizQuestions = QUESTIONS.filter(q => wrongIds.includes(q.id));
      
      // Shuffle wrong questions to test memory properly
      currentQuizQuestions.sort(() => 0.5 - Math.random());
      
      if (currentQuizQuestions.length === 0) {
        alert('您的錯題本目前沒有任何題目喔！');
        goHome();
        return;
      }
    }
    
    showView('view-quiz');
    loadQuestion(0);
  }
  
  function loadQuestion(index) {
    currentQuestionIndex = index;
    const question = currentQuizQuestions[index];
    
    // Reset option buttons
    optionButtons.forEach(btn => {
      btn.className = 'option-btn'; // remove correct-choice, wrong-choice, disabled
      btn.blur();
    });
    
    // Hide feedback box & Next button
    quizFeedbackBox.style.display = 'none';
    quizFeedbackBox.className = 'feedback-box';
    btnNextQuestion.style.display = 'none';
    
    // Update progress elements
    const total = currentQuizQuestions.length;
    const progressText = `第 ${index + 1} 題，共 ${total} 題`;
    const percent = Math.round(((index) / total) * 100);
    
    quizProgressText.textContent = progressText;
    quizProgressPercent.textContent = `${percent}%`;
    quizProgressFill.style.width = `${percent}%`;
    
    // Render question texts
    // Show ID to help users cross-reference
    quizQuestionText.textContent = `【第 ${question.id} 題】${question.question}`;
    
    document.getElementById('opt-text-a').textContent = question.options.A;
    document.getElementById('opt-text-b').textContent = question.options.B;
    document.getElementById('opt-text-c').textContent = question.options.C;
    document.getElementById('opt-text-d').textContent = question.options.D;
  }
  
  function handleAnswerSelect(selectedOption) {
    const question = currentQuizQuestions[currentQuestionIndex];
    const isAlreadyAnswered = currentQuizAnswers[question.id] !== undefined;
    if (isAlreadyAnswered) return;
    
    const isCorrect = selectedOption === question.answer;
    
    // Save to round progress
    currentQuizAnswers[question.id] = {
      selected: selectedOption,
      isCorrect: isCorrect
    };
    
    // Update global history:
    // If they answer correctly in normal mode, mark correct.
    // If they answer correctly in review mode, mark correct, which removes it from wrong list!
    if (isCorrect) {
      history[question.id] = 'correct';
    } else {
      history[question.id] = 'incorrect';
    }
    saveHistory(history);
    
    // Visually highlight answers
    optionButtons.forEach(btn => {
      const optVal = btn.dataset.option;
      btn.classList.add('disabled');
      
      // If it's the correct answer, show green
      if (optVal === question.answer) {
        btn.classList.add('correct-choice');
      }
      
      // If user selected this option and it was wrong, show red
      if (optVal === selectedOption && !isCorrect) {
        btn.classList.add('wrong-choice');
      }
    });
    
    // Render feedback
    feedbackTitleEl.innerHTML = '';
    if (isCorrect) {
      quizFeedbackBox.classList.add('correct');
      feedbackTitleEl.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
          <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
        <span>答對了！</span>
      `;
      feedbackDetailEl.textContent = `太棒了，正確答案確實是 (${question.answer}) ${question.options[question.answer]}`;
    } else {
      quizFeedbackBox.classList.add('incorrect');
      feedbackTitleEl.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="15" y1="9" x2="9" y2="15"/>
          <line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
        <span>答錯了...</span>
      `;
      feedbackDetailEl.innerHTML = `正確答案是: <strong style="color: hsl(var(--success))">(${question.answer}) ${question.options[question.answer]}</strong><br>您選擇了: (${selectedOption}) ${question.options[selectedOption]}`;
    }
    quizFeedbackBox.style.display = 'block';
    
    // Reveal Next Question button
    btnNextQuestion.style.display = 'flex';
    
    // If it's the absolute last question, change next button text to "觀看測驗結果"
    if (currentQuestionIndex === currentQuizQuestions.length - 1) {
      btnNextQuestion.querySelector('span').textContent = '觀看測驗結果';
    } else {
      btnNextQuestion.querySelector('span').textContent = '下一題';
    }
    
    // Update badges stats in header immediately
    const historyEntries = Object.entries(history);
    globalCorrectCountEl.textContent = historyEntries.filter(([_, status]) => status === 'correct').length;
    globalWrongCountEl.textContent = historyEntries.filter(([_, status]) => status === 'incorrect').length;
  }
  
  function nextQuestion() {
    const isLast = currentQuestionIndex === currentQuizQuestions.length - 1;
    if (isLast) {
      showSummary();
    } else {
      loadQuestion(currentQuestionIndex + 1);
    }
  }
  
  // ================= SUMMARY LOGIC =================
  
  function showSummary() {
    // Fill the progress bar completely to 100%
    quizProgressPercent.textContent = `100%`;
    quizProgressFill.style.width = `100%`;
    
    // Calculate statistics
    const roundAnswers = Object.values(currentQuizAnswers);
    const correctCount = roundAnswers.filter(a => a.isCorrect).length;
    const wrongCount = roundAnswers.length - correctCount;
    const rate = Math.round((correctCount / roundAnswers.length) * 100) || 0;
    
    sumCorrectNum.textContent = correctCount;
    sumWrongNum.textContent = wrongCount;
    sumRatePercent.textContent = `${rate}%`;
    
    // Customize text based on score
    if (rate === 100) {
      document.getElementById('summary-title-text').textContent = '完美的表現！';
      document.getElementById('summary-subtitle-text').textContent = '恭喜！您在本次練習中達成了 100% 全對的優異紀錄！';
    } else if (rate >= 80) {
      document.getElementById('summary-title-text').textContent = '非常優秀！';
      document.getElementById('summary-subtitle-text').textContent = '表現精湛！您已經掌握了大部分的臺南文史內容。';
    } else if (rate >= 60) {
      document.getElementById('summary-title-text').textContent = '及格通過！';
      document.getElementById('summary-subtitle-text').textContent = '做得好！建議將答錯的題目在錯題本中多加複習。';
    } else {
      document.getElementById('summary-title-text').textContent = '繼續加油！';
      document.getElementById('summary-subtitle-text').textContent = '加油！再接再厲，錯題會自動記錄，重複練習能讓您更進步。';
    }
    
    // Show wrong questions from this session
    const wrongQuestionsThisRound = currentQuizQuestions.filter(q => {
      return currentQuizAnswers[q.id] && !currentQuizAnswers[q.id].isCorrect;
    });
    
    if (wrongQuestionsThisRound.length > 0) {
      roundWrongList.innerHTML = '';
      wrongQuestionsThisRound.forEach(q => {
        const item = document.createElement('div');
        item.className = 'wrong-item';
        item.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <div>
            <strong>第 ${q.id} 題：${q.question}</strong><br>
            <span style="color: hsl(var(--success))">正確答案: (${q.answer}) ${q.options[q.answer]}</span>
          </div>
        `;
        roundWrongList.appendChild(item);
      });
      roundWrongContainer.style.display = 'block';
    } else {
      roundWrongContainer.style.display = 'none';
    }
    
    // Update globals & view
    updateGlobalStats();
    showView('view-summary');
  }
  
  // ================= BROWSE / SEARCH LOGIC =================
  
  function renderBrowseList() {
    const query = browseSearchInput.value.toLowerCase().trim();
    browseListContainer.innerHTML = '';
    
    // Filter questions
    const filtered = QUESTIONS.filter(q => {
      // 1. Filter by keyword
      const matchKeyword = q.question.toLowerCase().includes(query) ||
                            q.options.A.toLowerCase().includes(query) ||
                            q.options.B.toLowerCase().includes(query) ||
                            q.options.C.toLowerCase().includes(query) ||
                            q.options.D.toLowerCase().includes(query);
                            
      if (!matchKeyword) return false;
      
      // 2. Filter by status
      const status = history[q.id]; // 'correct', 'incorrect', or undefined
      if (currentBrowseFilter === 'all') return true;
      if (currentBrowseFilter === 'unattempted') return status === undefined;
      if (currentBrowseFilter === 'correct') return status === 'correct';
      if (currentBrowseFilter === 'incorrect') return status === 'incorrect';
      
      return true;
    });
    
    if (filtered.length === 0) {
      browseListContainer.innerHTML = `
        <div class="no-results">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <p>找不到符合條件的題目，請重新調整關鍵字或篩選狀態。</p>
        </div>
      `;
      return;
    }
    
    // Create elements
    filtered.forEach(q => {
      const card = document.createElement('div');
      card.className = 'browse-card';
      
      const status = history[q.id];
      let statusClass = 'unattempted';
      let statusText = '未作答';
      if (status === 'correct') {
        statusClass = 'correct';
        statusText = '已答對';
      } else if (status === 'incorrect') {
        statusClass = 'incorrect';
        statusText = '待挑戰';
      }
      
      card.innerHTML = `
        <div class="browse-card-header">
          <h3 class="browse-q-title">【第 ${q.id} 題】${q.question}</h3>
          <span class="status-badge ${statusClass}">${statusText}</span>
        </div>
        
        <div class="browse-options-grid">
          <div class="browse-opt ${q.answer === 'A' ? 'is-answer' : ''}">(A) ${q.options.A}</div>
          <div class="browse-opt ${q.answer === 'B' ? 'is-answer' : ''}">(B) ${q.options.B}</div>
          <div class="browse-opt ${q.answer === 'C' ? 'is-answer' : ''}">(C) ${q.options.C}</div>
          <div class="browse-opt ${q.answer === 'D' ? 'is-answer' : ''}">(D) ${q.options.D}</div>
        </div>
        
        <div class="browse-meta">
          <span>模式：選擇題（四選一）</span>
          <span>正確答案是: (${q.answer})</span>
        </div>
      `;
      
      browseListContainer.appendChild(card);
    });
  }
});
