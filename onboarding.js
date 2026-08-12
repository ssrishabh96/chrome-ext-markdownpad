/* ============================================================
   MarkdownPad — Onboarding Script
   ============================================================ */

let currentStep = 1;
const totalSteps = 3;

function nextStep() {
  if (currentStep >= totalSteps) return;
  
  document.getElementById(`step${currentStep}`).classList.remove('active');
  currentStep++;
  document.getElementById(`step${currentStep}`).classList.add('active');
  
  updateDots();
}

function goToStep(step) {
  document.getElementById(`step${currentStep}`).classList.remove('active');
  currentStep = step;
  document.getElementById(`step${currentStep}`).classList.add('active');
  updateDots();
}

function updateDots() {
  document.querySelectorAll('.dot').forEach(dot => {
    const step = parseInt(dot.dataset.step);
    dot.classList.toggle('active', step <= currentStep);
  });
}

function finish() {
  // Close the onboarding tab
  window.close();
}

// Dot click navigation
document.querySelectorAll('.dot').forEach(dot => {
  dot.addEventListener('click', () => {
    const step = parseInt(dot.dataset.step);
    if (step <= currentStep + 1) {
      goToStep(step);
    }
  });
});

// Keyboard navigation
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === 'ArrowRight') {
    if (currentStep < totalSteps) {
      nextStep();
    } else {
      finish();
    }
  } else if (e.key === 'ArrowLeft' && currentStep > 1) {
    goToStep(currentStep - 1);
  }
});
