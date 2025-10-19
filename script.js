(function() {
  // Helper to calculate the Monday (start of the week) for the current date
  function getWeekStart(date) {
    const now = date || new Date();
    // 0=Sunday,1=Monday...; we want Monday as start
    const day = now.getDay();
    const diff = (day + 6) % 7; // number of days since Monday
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff);
    return start.toISOString().split('T')[0]; // YYYY-MM-DD
  }

  // Load data from localStorage
  function loadData() {
    const raw = localStorage.getItem('workoutData');
    let data;
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch (e) {
      data = {};
    }
    // populate checkboxes and weight fields
    const checkboxes = document.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(cb => {
      const day = cb.dataset.day;
      const ex = cb.dataset.exercise;
      if (data[day] && data[day][ex] && typeof data[day][ex].done !== 'undefined') {
        cb.checked = data[day][ex].done;
      } else {
        cb.checked = false;
      }
    });
    const numberInputs = document.querySelectorAll('input[type="number"]');
    numberInputs.forEach(input => {
      const day = input.dataset.day;
      const ex = input.dataset.exercise;
      const set = input.dataset.set;
      if (data[day] && data[day][ex] && data[day][ex].weights && data[day][ex].weights[set]) {
        input.value = data[day][ex].weights[set];
      } else {
        input.value = '';
      }
    });
    const notes = document.getElementById('weeklyNotes');
    if (data.notes) {
      notes.value = data.notes;
    } else {
      notes.value = '';
    }
  }

  // Save data to localStorage
  function saveData() {
    const data = {};
    // gather checkboxes and weight inputs
    const checkboxes = document.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(cb => {
      const day = cb.dataset.day;
      const ex = cb.dataset.exercise;
      if (!data[day]) data[day] = {};
      if (!data[day][ex]) data[day][ex] = { weights: {} };
      data[day][ex].done = cb.checked;
    });
    const numberInputs = document.querySelectorAll('input[type="number"]');
    numberInputs.forEach(input => {
      const day = input.dataset.day;
      const ex = input.dataset.exercise;
      const set = input.dataset.set;
      if (!data[day]) data[day] = {};
      if (!data[day][ex]) data[day][ex] = { weights: {} };
      if (!data[day][ex].weights) data[day][ex].weights = {};
      data[day][ex].weights[set] = input.value ? Number(input.value) : '';
    });
    // notes
    const notes = document.getElementById('weeklyNotes');
    data.notes = notes.value;
    localStorage.setItem('workoutData', JSON.stringify(data));
  }

  // Reset week data
  function resetWeek(force) {
    // Clear stored data and update lastReset
    const now = new Date();
    const weekStart = getWeekStart(now);
    localStorage.removeItem('workoutData');
    localStorage.setItem('lastReset', weekStart);
    loadData();
  }

  // Share progress via Web Share API or copy to clipboard
  function shareProgress() {
    // gather data summary from current stored data
    const raw = localStorage.getItem('workoutData');
    let data;
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch (e) {
      data = {};
    }
    const lines = [];
    lines.push('Mr. Clay’s Weekly Workout Progress');
    ['push','pull','legs','off'].forEach(day => {
      if (!data[day]) return;
      lines.push('\n' + day.toUpperCase());
      Object.keys(data[day]).forEach(ex => {
        const entry = data[day][ex];
        const done = entry.done ? '✔' : '✘';
        const w1 = entry.weights && entry.weights['1'] ? entry.weights['1'] + ' lbs' : '-';
        const w2 = entry.weights && entry.weights['2'] ? entry.weights['2'] + ' lbs' : '-';
        lines.push(`${ex.replace('_',' ')}: ${done} (S1: ${w1}, S2: ${w2})`);
      });
    });
    if (data.notes) {
      lines.push('\nNotes: ' + data.notes);
    }
    const summary = lines.join('\n');
    if (navigator.share) {
      navigator.share({ title: 'Workout Progress', text: summary }).catch(() => {});
    } else {
      // Copy to clipboard
      const tmp = document.createElement('textarea');
      tmp.style.position = 'fixed';
      tmp.style.opacity = '0';
      tmp.value = summary;
      document.body.appendChild(tmp);
      tmp.select();
      try {
        document.execCommand('copy');
        alert('Progress copied to clipboard!');
      } catch (e) {
        alert('Unable to copy progress.');
      }
      document.body.removeChild(tmp);
    }
  }

  // Setup event listeners
  function init() {
    // Weekly reset check
    const now = new Date();
    const weekStart = getWeekStart(now);
    const lastReset = localStorage.getItem('lastReset');
    if (!lastReset || lastReset !== weekStart) {
      // Perform reset if it's a new week
      localStorage.setItem('lastReset', weekStart);
      localStorage.removeItem('workoutData');
    }

    // Load stored data after potential reset
    loadData();

    // Tab switching
    const navButtons = document.querySelectorAll('#nav-tabs button');
    navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        // update active nav button
        navButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        // show/hide sections
        const contents = document.querySelectorAll('.tab-content');
        contents.forEach(sec => {
          if (sec.id === 'tab-' + target) {
            sec.classList.add('active');
          } else {
            sec.classList.remove('active');
          }
        });
      });
    });

    // Save on checkbox/number input change
    const inputs = document.querySelectorAll('input[type="checkbox"], input[type="number"], textarea');
    inputs.forEach(input => {
      input.addEventListener('change', () => {
        saveData();
      });
    });

    // Reset week button
    document.getElementById('resetWeek').addEventListener('click', () => {
      if (confirm('Are you sure you want to reset this week? This will clear your progress.')) {
        resetWeek(true);
      }
    });

    // Share progress button
    document.getElementById('shareProgress').addEventListener('click', () => {
      shareProgress();
    });
  }

  // Initialize when DOM loaded
  document.addEventListener('DOMContentLoaded', init);
})();
