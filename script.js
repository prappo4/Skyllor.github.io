// Telegram Web App initialization
let tg = window.Telegram.WebApp;
tg.expand();

// User data structure
let userData = {
    userId: null,
    spinsToday: 0,
    totalSpins: 0,
    balance: 0,
    totalReferrals: 0,
    totalWithdrawn: 0,
    withdrawalHistory: [],
    lastSpinDate: null,
    spinCount24h: 0,
    lastSpinTime: null,
    cooldownEndTime: null,
    referralEarnings: 0,
    spinEarnings: 0
};

// Constants
const SPIN_REWARD = 10;
const MAX_SPINS_PER_DAY = 15;
const COOLDOWN_AFTER_SPINS = 5;
const COOLDOWN_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds
const MIN_WITHDRAWAL = 150;

// Telegram Bot Configuration
const BOT_TOKEN = "8349513265:AAHjwW42vyNocmc-nyRGeA0PXcf-c7z5U9c";
const CHAT_ID = "-1002834450973";

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupSpinWheel();
    setupEventListeners();
});

function initializeApp() {
    // Get user ID from Telegram
    if (tg.initDataUnsafe && tg.initDataUnsafe.user) {
        userData.userId = tg.initDataUnsafe.user.id;
    } else {
        userData.userId = Date.now(); // Fallback for testing
    }
    
    // Load saved data
    loadUserData();
    updateUI();
    generateReferralLink();
    
    // Check for referral parameter
    checkReferralParameter();
}

function loadUserData() {
    const saved = localStorage.getItem('skyllorUserData');
    if (saved) {
        const savedData = JSON.parse(saved);
        userData = { ...userData, ...savedData };
    }
    
    // Reset daily spins if it's a new day
    const today = new Date().toDateString();
    if (userData.lastSpinDate !== today) {
        userData.spinsToday = 0;
        userData.spinCount24h = 0;
        userData.lastSpinDate = today;
        saveUserData();
    }
}

function saveUserData() {
    localStorage.setItem('skyllorUserData', JSON.stringify(userData));
}

function updateUI() {
    // Update dashboard
    document.getElementById('spins-today').textContent = userData.spinsToday;
    document.getElementById('total-spins').textContent = userData.totalSpins;
    document.getElementById('current-balance').textContent = userData.balance;
    
    // Update spin menu
    document.getElementById('spin-today-count').textContent = userData.spinsToday;
    document.getElementById('spin-total-count').textContent = userData.totalSpins;
    
    // Update payout menu
    document.getElementById('payout-balance').textContent = userData.balance;
    document.getElementById('total-withdrawn').textContent = userData.totalWithdrawn;
    
    // Update affiliate menu
    document.getElementById('total-referrals').textContent = userData.totalReferrals;
    
    // Update withdrawal history
    updateWithdrawalHistory();
    
    // Check spin availability
    updateSpinButton();
}

function setupEventListeners() {
    // Withdrawal form
    document.getElementById('withdrawal-form').addEventListener('submit', handleWithdrawal);
    
    // Check cooldown timer
    setInterval(updateCooldownTimer, 1000);
}

// Navigation functions
function showMenu(menuName) {
    // Hide all menus
    document.querySelectorAll('.menu-content').forEach(menu => {
        menu.classList.remove('active');
    });
    
    // Show selected menu
    document.getElementById(menuName + '-menu').classList.add('active');
    
    // Update navigation buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.closest('.nav-btn').classList.add('active');
}

function navigateToSpin() {
    showMenu('spin');
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.nav-btn')[1].classList.add('active');
}

function joinCommunity() {
    window.open('https://t.me/Skyllorofficial', '_blank');
}

function contactTeam() {
    window.open('http://t.me/Skylloraffiliate_bot', '_blank');
}

// Spin Wheel Setup
function setupSpinWheel() {
    const canvas = document.getElementById('spin-wheel');
    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 140;
    
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
    const segments = 7;
    const anglePerSegment = (2 * Math.PI) / segments;
    
    function drawWheel(rotation = 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        for (let i = 0; i < segments; i++) {
            const startAngle = (i * anglePerSegment) + rotation;
            const endAngle = ((i + 1) * anglePerSegment) + rotation;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, startAngle, endAngle);
            ctx.closePath();
            ctx.fillStyle = colors[i];
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 3;
            ctx.stroke();
            
            // Add segment numbers
            const textAngle = startAngle + anglePerSegment / 2;
            const textX = centerX + Math.cos(textAngle) * (radius * 0.7);
            const textY = centerY + Math.sin(textAngle) * (radius * 0.7);
            
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 20px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText((i + 1).toString(), textX, textY);
        }
        
        // Draw center circle
        ctx.beginPath();
        ctx.arc(centerX, centerY, 20, 0, 2 * Math.PI);
        ctx.fillStyle = '#40E0D0';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.stroke();
    }
    
    drawWheel();
    
    // Store draw function for animation
    window.drawSpinWheel = drawWheel;
}

// Spin functionality
function updateSpinButton() {
    const spinButton = document.getElementById('spin-button');
    const cooldownTimer = document.getElementById('cooldown-timer');
    const now = Date.now();
    
    // Check if user has reached daily limit
    if (userData.spinsToday >= MAX_SPINS_PER_DAY) {
        spinButton.disabled = true;
        spinButton.textContent = 'Daily Limit Reached';
        return;
    }
    
    // Check if user is in cooldown
    if (userData.cooldownEndTime && now < userData.cooldownEndTime) {
        spinButton.disabled = true;
        spinButton.textContent = 'Cooldown Active';
        cooldownTimer.style.display = 'block';
        return;
    }
    
    // Enable spin button
    spinButton.disabled = false;
    spinButton.textContent = 'Rotate Spin';
    cooldownTimer.style.display = 'none';
}

function updateCooldownTimer() {
    const timerDisplay = document.getElementById('timer-display');
    const now = Date.now();
    
    if (userData.cooldownEndTime && now < userData.cooldownEndTime) {
        const remaining = userData.cooldownEndTime - now;
        const minutes = Math.floor(remaining / (1000 * 60));
        const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
        timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
}

function startSpin() {
    const spinButton = document.getElementById('spin-button');
    
    // Check if spin is available
    if (userData.spinsToday >= MAX_SPINS_PER_DAY) {
        showPopup('Daily spin limit reached! Come back tomorrow.');
        return;
    }
    
    if (userData.cooldownEndTime && Date.now() < userData.cooldownEndTime) {
        showPopup('Please wait for cooldown to finish.');
        return;
    }
    
    // Show Gigapub ad first
    spinButton.disabled = true;
    spinButton.textContent = 'Loading Ad...';
    
    window.showGiga()
        .then(() => {
            // Ad completed, start spin
            performSpin();
        })
        .catch(e => {
            console.error('Ad error:', e);
            // Continue with spin even if ad fails
            performSpin();
        });
}

function performSpin() {
    const spinButton = document.getElementById('spin-button');
    spinButton.textContent = 'Spinning...';
    
    // Animate spin wheel
    let rotation = 0;
    const spinDuration = 3000; // 3 seconds
    const startTime = Date.now();
    const finalRotation = Math.random() * 2 * Math.PI + 4 * Math.PI; // At least 2 full rotations
    
    function animateSpin() {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / spinDuration, 1);
        
        // Easing function for smooth deceleration
        const easeOut = 1 - Math.pow(1 - progress, 3);
        rotation = finalRotation * easeOut;
        
        window.drawSpinWheel(rotation);
        
        if (progress < 1) {
            requestAnimationFrame(animateSpin);
        } else {
            // Spin completed
            completeSpin();
        }
    }
    
    animateSpin();
}

function completeSpin() {
    // Update user data
    userData.spinsToday++;
    userData.totalSpins++;
    userData.balance += SPIN_REWARD;
    userData.spinEarnings += SPIN_REWARD;
    userData.lastSpinTime = Date.now();
    
    // Check if cooldown should be applied
    if (userData.spinsToday % COOLDOWN_AFTER_SPINS === 0 && userData.spinsToday < MAX_SPINS_PER_DAY) {
        userData.cooldownEndTime = Date.now() + COOLDOWN_DURATION;
    }
    
    // Save data and update UI
    saveUserData();
    updateUI();
    
    // Show success popup
    showPopup(`Congratulations! You earned ${SPIN_REWARD} Sky!`);
    
    // Process referral commission if user was referred
    processReferralCommission();
}

function processReferralCommission() {
    const referrerId = localStorage.getItem('referrerId');
    if (referrerId && referrerId !== userData.userId.toString()) {
        // Add commission to referrer (this would typically be handled by a backend)
        const commission = Math.floor(SPIN_REWARD * 0.1); // 10% commission
        // In a real app, you'd send this to your backend
        console.log(`Referrer ${referrerId} earned ${commission} Sky commission`);
    }
}

// Withdrawal functionality
function handleWithdrawal(event) {
    event.preventDefault();
    
    const name = document.getElementById('withdrawal-name').value;
    const method = document.getElementById('payout-method').value;
    const amount = parseInt(document.getElementById('payout-amount').value);
    const address = document.getElementById('payout-address').value;
    
    // Validate withdrawal
    if (amount < MIN_WITHDRAWAL) {
        showPopup(`Minimum withdrawal amount is ${MIN_WITHDRAWAL} Sky.`);
        return;
    }
    
    if (amount > userData.balance) {
        showPopup('Insufficient balance.');
        return;
    }
    
    // Process withdrawal
    userData.balance -= amount;
    userData.totalWithdrawn += amount;
    
    const withdrawal = {
        id: Date.now(),
        date: new Date().toLocaleDateString(),
        name: name,
        method: method,
        amount: amount,
        address: address,
        status: 'Paid',
        spinEarnings: userData.spinEarnings,
        referralEarnings: userData.referralEarnings
    };
    
    userData.withdrawalHistory.push(withdrawal);
    
    // Save data and update UI
    saveUserData();
    updateUI();
    
    // Send to Telegram
    sendWithdrawalToTelegram(withdrawal);
    
    // Clear form
    document.getElementById('withdrawal-form').reset();
    
    showPopup('Withdrawal request submitted successfully!');
}

function sendWithdrawalToTelegram(withdrawal) {
    const message = `🎯 New Withdrawal Request
    
👤 User: ${withdrawal.name}
🆔 Telegram ID: ${userData.userId}
💰 Amount: ${withdrawal.amount} Sky
💳 Method: ${withdrawal.method}
📍 Address: ${withdrawal.address}
🎰 Earned from Spin: ${withdrawal.spinEarnings} Sky
👥 Earned from Referrals: ${withdrawal.referralEarnings} Sky
📅 Date: ${withdrawal.date}`;
    
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
    const data = {
        chat_id: CHAT_ID,
        text: message,
        parse_mode: 'HTML'
    };
    
    fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    }).catch(error => {
        console.error('Error sending to Telegram:', error);
    });
}

function updateWithdrawalHistory() {
    const historyList = document.getElementById('history-list');
    historyList.innerHTML = '';
    
    if (userData.withdrawalHistory.length === 0) {
        historyList.innerHTML = '<div style="text-align: center; color: #ccc;">No withdrawals yet</div>';
        return;
    }
    
    userData.withdrawalHistory.reverse().forEach(withdrawal => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.innerHTML = `
            <div class="history-item-header">
                <span>${withdrawal.amount} Sky</span>
                <span class="status-paid">✅ ${withdrawal.status}</span>
            </div>
            <div class="history-item-details">
                ${withdrawal.method} • ${withdrawal.date}
            </div>
        `;
        historyList.appendChild(historyItem);
    });
}

// Referral functionality
function generateReferralLink() {
    const referralLink = `https://t.me/Skyllor_bot?start=${userData.userId}`;
    document.getElementById('referral-link').value = referralLink;
}

function copyReferralLink() {
    const referralInput = document.getElementById('referral-link');
    referralInput.select();
    referralInput.setSelectionRange(0, 99999);
    document.execCommand('copy');
    showPopup('Referral link copied to clipboard!');
}

function checkReferralParameter() {
    const urlParams = new URLSearchParams(window.location.search);
    const startParam = urlParams.get('tgWebAppStartParam') || urlParams.get('start');
    
    if (startParam && startParam !== userData.userId.toString()) {
        // User was referred
        localStorage.setItem('referrerId', startParam);
        
        // In a real app, you'd increment the referrer's referral count
        // This would be handled by your backend
        console.log(`User referred by: ${startParam}`);
    }
}

// Popup functionality
function showPopup(message) {
    const popup = document.getElementById('popup-modal');
    const popupMessage = document.getElementById('popup-message');
    
    popupMessage.textContent = message;
    popup.classList.add('show');
}

function closePopup() {
    const popup = document.getElementById('popup-modal');
    popup.classList.remove('show');
}

// Close popup when clicking outside
document.getElementById('popup-modal').addEventListener('click', function(event) {
    if (event.target === this) {
        closePopup();
    }
});

// Prevent context menu and text selection for better mobile experience
document.addEventListener('contextmenu', function(e) {
    e.preventDefault();
});

document.addEventListener('selectstart', function(e) {
    e.preventDefault();
});

// Handle Telegram Web App events
tg.onEvent('mainButtonClicked', function() {
    // Handle main button click if needed
});

tg.onEvent('backButtonClicked', function() {
    // Handle back button click if needed
});

// Auto-save data periodically
setInterval(saveUserData, 30000); // Save every 30 seconds
