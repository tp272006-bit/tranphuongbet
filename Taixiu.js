let balance = 5000000;
let selectedAmount = 0;
let selectedSide = null;
let placedAmount = 0;
let timer = 60;
let countdown = null;
let history = [];
let roundFinished = false;
let diceResults = null;

// Biến mới cho hiệu ứng người chơi
let playersTai = 2093; // Giá trị khởi tạo từ ảnh
let playersXiu = 1805; // Giá trị khởi tạo từ ảnh
let playersInterval = null;

/* DOM */
const timeEl = document.getElementById('time');
const balanceVal = document.getElementById('balanceVal');
const sideTai = document.getElementById('sideTai');
const sideXiu = document.getElementById('sideXiu');
const sideTaiBet = document.getElementById('sideTaiBet');
const sideXiuBet = document.getElementById('sideXiuBet');
const totalPlacedAmountEl = document.getElementById('totalPlacedAmount');

const bowl = document.getElementById('bowl');
const statusMsg = document.getElementById('statusMsg');
const diceBox = document.getElementById('diceBox'); // Lấy DOM cho diceBox

const amtBtns = document.querySelectorAll('.amt-btn');
const sideSelectBtns = document.querySelectorAll('.side-select-btn');
const betActionBtn = document.getElementById('betActionBtn');
const allInBtn = document.getElementById('allInBtn');
const cancelBtn = document.getElementById('cancelBtn');
const openBowlBtn = document.getElementById('openBowlBtn');

// Biến DOM cho Người chơi (TỪ HTML ĐÃ SỬA)
const playersTaiEl = document.getElementById('playersTai');
const playersXiuEl = document.getElementById('playersXiu');

// Biến cho Nạp tiền Modal
const rechargeBtn = document.getElementById('rechargeBtn');
const rechargeModal = document.getElementById('rechargeModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const closeModalBtnTop = document.getElementById('closeModalBtnTop');

const withdrawBtn = document.getElementById('withdrawBtn');
const withdrawModal = document.getElementById('withdrawModal');
const closeWithdrawModalBtn = document.getElementById('closeWithdrawModalBtn');
const confirmWithdrawBtn = document.getElementById('confirmWithdrawBtn');


/* ---------- Helpers ---------- */
function fmt(n){
    if (typeof n !== 'number' || isNaN(n)) return '0';
    return n.toLocaleString('en-US');
}
function setStatus(msg, show=true){ statusMsg.style.display = show? 'block':'none'; statusMsg.innerHTML = msg; }
function rand(){ return Math.floor(Math.random()*6)+1; }

function lockBettingUI() {
    amtBtns.forEach(b=>b.disabled=true);
    sideSelectBtns.forEach(b=>b.disabled=true);
    betActionBtn.disabled = true;
    cancelBtn.disabled = true;
    allInBtn.disabled = true;
    openBowlBtn.disabled = true;
    sideTai.style.pointerEvents = 'none';
    sideXiu.style.pointerEvents = 'none';
}


/* ---------- Players Counter Logic ---------- */
function startPlayersInterval() {
    const maxPlayers = 10000;
    if (playersInterval) return;

    playersInterval = setInterval(() => {
        playersTai += Math.floor(Math.random() * 10) + 1;
        playersXiu += Math.floor(Math.random() * 10) + 1;

        if (playersTai > maxPlayers) playersTai = maxPlayers;
        if (playersXiu > maxPlayers) playersXiu = maxPlayers;

        if (playersTaiEl) playersTaiEl.textContent = fmt(playersTai);
        if (playersXiuEl) playersXiuEl.textContent = fmt(playersXiu);

    }, 500);
}

function stopPlayersInterval() {
    if (playersInterval) {
        clearInterval(playersInterval);
        playersInterval = null;
    }
}


/* ---------- Modal Logic ---------- */
rechargeBtn.addEventListener('click', () => {
    if (rechargeModal) rechargeModal.style.display = 'block';
});

if (closeModalBtn) closeModalBtn.addEventListener('click', () => {
    if (rechargeModal) rechargeModal.style.display = 'none';
});

if (closeModalBtnTop) closeModalBtnTop.addEventListener('click', () => {
    if (rechargeModal) rechargeModal.style.display = 'none';
});

// Close when clicking outside
window.addEventListener('click', (event) => {
    if (event.target === rechargeModal) {
        rechargeModal.style.display = 'none';
    }
    if (event.target === withdrawModal) {
        withdrawModal.style.display = 'none';
    }
});


/* ---------- Play -> start game ---------- */
document.getElementById('playBtn').addEventListener('click', () => {
    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('gameWrap').style.display = 'block';
    document.getElementById('gameWrap').setAttribute('aria-hidden','false');
    resetRound();
    startCountdown();
});

/* ---------- side selection (Nút CHỌN TÀI/XỈU) ---------- */
sideSelectBtns.forEach(b => {
    b.addEventListener('click', () => {
        if (roundFinished || placedAmount > 0) return;
        selectSide(b.dataset.side);
    });
});

function selectSide(side) {
    if (roundFinished) return;

    sideSelectBtns.forEach(b => b.classList.remove('selected'));
    sideTai.classList.remove('selected');
    sideXiu.classList.remove('selected');

    selectedSide = side;
    const targetSideBtn = document.querySelector(`.side-select-btn[data-side="${side}"]`);
    if (targetSideBtn) targetSideBtn.classList.add('selected');
    document.getElementById(`side${side.charAt(0).toUpperCase() + side.slice(1)}`).classList.add('selected');

    setStatus(`Đã chọn cửa **${side.toUpperCase()}**. Chọn số tiền và bấm "ĐẶT CƯỢC".`, true);
    updateUI();
}


/* ---------- amount buttons (Chọn số tiền) ---------- */
amtBtns.forEach(b=>{
    b.addEventListener('click', ()=>{
        if (roundFinished) return;
        amtBtns.forEach(x=>x.classList.remove('active'));
        b.classList.add('active');
        selectedAmount = Number(b.dataset.value);
        updateUI(); // Cập nhật trạng thái nút ĐẶT CƯỢC
    });
});

/* ---------- ALL-IN Button (ĐÃ SỬA LOGIC) ---------- */
allInBtn.addEventListener('click', () => {
    if (roundFinished) return;
    if (!selectedSide) {
        alert("Bạn chưa chọn cửa TÀI hoặc XỈU!");
        return;
    }
    if (balance <= 0) {
        alert("Không còn tiền để ALL-IN!");
        return;
    }

    // Số tiền ALL-IN là toàn bộ số dư hiện tại (balance)
    selectedAmount = balance;

    // Đặt cược ALL-IN ngay lập tức
    placeBet();

    // Sau khi đặt, selectedAmount sẽ được reset về 0 trong placeBet()
    // và placedAmount sẽ bằng tổng số tiền cược (placedAmount cũ + balance mới cược)
    setStatus(`✓ ALL-IN thành công **${fmt(placedAmount)} VND** vào cửa **${selectedSide.toUpperCase()}**`, true);

    amtBtns.forEach(x=>x.classList.remove('active'));
    updateUI();
});

/* ---------- place bet/add more bet (ĐẶT CƯỢC) ---------- */
betActionBtn.addEventListener('click', ()=> placeBet());

function placeBet(){
    if (roundFinished) {
        alert("Đã hết thời gian đặt cược!");
        return;
    }
    if (!selectedSide) {
        alert("Bạn phải CHỌN cửa TÀI hoặc XỈU trước!");
        return;
    }
    if (!selectedAmount || selectedAmount <= 0) {
        alert('Chưa chọn số tiền cược!');
        return;
    }
    if (balance < selectedAmount) {
        alert('Không đủ tiền!');
        return;
    }

    // Logic trừ và cộng dồn cược
    balance -= selectedAmount;
    placedAmount += selectedAmount;

    // Reset selected amount and highlight
    selectedAmount = 0;
    amtBtns.forEach(x=>x.classList.remove('active'));

    // Disable selection after first bet (prevent switching sides)
    sideSelectBtns.forEach(b => b.disabled = true);
    sideTai.classList.add('disabled');
    sideXiu.classList.add('disabled');

    // Remove selected state highlight
    sideTai.classList.remove('selected');
    sideXiu.classList.remove('selected');
    sideSelectBtns.forEach(b => b.classList.remove('selected'));

    setStatus(`✓ Đặt cược thành công **${fmt(placedAmount)} VND** vào cửa **${selectedSide.toUpperCase()}**`, true);
    updateUI();
}

/* ---------- cancel (HỦY) ---------- */
cancelBtn.addEventListener('click', ()=>{
    if (placedAmount > 0) {
        alert('Không thể HỦY sau khi đã đặt cược. Tiền đã bị trừ.');
        return;
    }
    selectedAmount = 0;
    selectedSide = null;
    amtBtns.forEach(x=>{ x.classList.remove('active'); });
    sideSelectBtns.forEach(b => {
        b.classList.remove('selected');
        b.disabled = false;
    });
    sideTai.classList.remove('selected', 'disabled');
    sideXiu.classList.remove('selected', 'disabled');
    setStatus('Đã hủy số tiền chọn.', true);
    setTimeout(()=>setStatus('', false), 1200);
    updateUI();
});

/* ---------- countdown & end betting phase ---------- */
function startCountdown(){
    timeEl.textContent = timer;
    startPlayersInterval();
    countdown = setInterval(()=>{
        timer--;
        timeEl.textContent = timer;
        if (timer <= 0){
            clearInterval(countdown);
            endBettingPhase();
        }
    }, 1000);
}

function endBettingPhase(){
    roundFinished = true;
    setStatus('Đã hết giờ đặt cược. Xóc xắc...', true);
    stopPlayersInterval();

    amtBtns.forEach(b=>b.disabled = true);
    betActionBtn.disabled = true;
    cancelBtn.disabled = true;
    allInBtn.disabled = true;
    sideSelectBtns.forEach(b=>b.disabled = true);

    const v1 = rand(), v2 = rand(), v3 = rand();
    const total = v1+v2+v3;
    const winner = (total >= 11 && total <= 17) ? 'tai' : (total >= 4 && total <= 10) ? 'xiu' : 'tai';

    diceResults = { v1, v2, v3, total, winner };

    bowl.classList.add('toss');

    setTimeout(() => {
        bowl.classList.remove('toss');
        openBowlBtn.disabled = false;
        setStatus('Bấm "**TỰ MỞ BÁT**" hoặc click vào bát để mở', true);

        // Tự động mở bát sau 12 giây nếu người dùng không làm gì
        setTimeout(() => {
            if (!bowl.classList.contains('move-up')) {
                openBowl(true);
            }
        }, 12000);

    }, 2000);
}

/* ---------- Open bowl (Player click or Auto-open) ---------- */
bowl.addEventListener('click', () => {
    if (roundFinished && !bowl.classList.contains('move-up')) {
        openBowl(false);
    }
});
openBowlBtn.addEventListener('click', () => {
    if (roundFinished && !bowl.classList.contains('move-up')) {
        openBowl(false);
    }
});

function openBowl(isAuto = false){
    if (!diceResults) return;

    openBowlBtn.disabled = true;
    bowl.style.pointerEvents = 'none';

    const {v1, v2, v3, total, winner} = diceResults;

    bowl.classList.add('move-up');
    setStatus('Đang mở bát...', true);

    setTimeout(() => {
        diceBox.innerHTML = '';
        diceBox.appendChild(createDiceElement(v1));
        diceBox.appendChild(createDiceElement(v2));
        diceBox.appendChild(createDiceElement(v3));
    }, 500);

    setTimeout(() => {
        if (winner === 'tai') {
            sideTai.classList.add('highlight');
        } else {
            sideXiu.classList.add('highlight');
        }

        let message = `Kết quả: Tổng ${total} → **${winner.toUpperCase()}**`;
        if (placedAmount > 0) {
            if (selectedSide === winner) {
                // Tính toán tiền thắng dựa trên placedAmount
                const winAmount = placedAmount * 2;
                // Chỉ cộng phần tiền thắng (1:1) vào balance, tiền gốc đã cược được tính là hòa (2x placedAmount)
                balance += winAmount;
                // Hiển thị tiền thắng (đã bao gồm tiền gốc)
                message = `✅ Bạn thắng lớn! Tổng **${total}** (🎲 ${v1}+${v2}+${v3}). **+${fmt(placedAmount)}** (được trả **${fmt(winAmount)}** VND)`;
            } else {
                message = `❌ Bạn thua. Tổng **${total}** (🎲 ${v1}+${v2}+${v3}). **-${fmt(placedAmount)}** VND`;
            }
        } else {
            message = `Kết quả: Tổng **${total}** (🎲 ${v1}+${v2}+${v3}) → **${winner.toUpperCase()}**`;
        }
        setStatus(message, true);

        history.unshift({side:winner, total});
        if (history.length > 12) history.length = 12;
        renderHistory();

    }, 1500);

    setTimeout(()=>{
        bowl.classList.add('open');
    }, 1500 + 5000);

    setTimeout(()=>{
        if (balance <= 0){
            setStatus('💀 Bạn đã hết tiền! Vui lòng nạp tiền để chơi tiếp.', true);
            lockBettingUI();
        } else {
            resetRound();
            startCountdown();
        }
    }, 1500 + 5000 + 1000);
}

function resetRound(){
    clearInterval(countdown);
    timer = 60;
    selectedAmount = 0;
    selectedSide = null;
    placedAmount = 0;
    roundFinished = false;
    diceResults = null;

    sideTaiBet.textContent = '0';
    sideXiuBet.textContent = '0';
    totalPlacedAmountEl.textContent = '0';

    sideTai.classList.remove('disabled','highlight','selected');
    sideXiu.classList.remove('disabled','highlight','selected');
    sideTai.style.pointerEvents = 'all';
    sideXiu.style.pointerEvents = 'all';

    diceBox.innerHTML = '';
    bowl.classList.remove('open', 'toss', 'move-up');
    bowl.style.pointerEvents = 'all';

    // Reset số người chơi về giá trị ban đầu và dừng interval cũ
    playersTai = 2093;
    playersXiu = 1805;
    if (playersTaiEl) playersTaiEl.textContent = fmt(playersTai);
    if (playersXiuEl) playersXiuEl.textContent = fmt(playersXiu);
    stopPlayersInterval();

    // Re-enable betting buttons for new round
    amtBtns.forEach(b=>b.disabled=false);
    betActionBtn.disabled = false;
    cancelBtn.disabled = false;
    allInBtn.disabled = false;
    openBowlBtn.disabled = true;
    amtBtns.forEach(x=>x.classList.remove('active'));
    sideSelectBtns.forEach(b => {
        b.classList.remove('selected');
        b.disabled = false;
    });

    setStatus('Bắt đầu vòng mới. Hãy chọn cửa và đặt cược!', true);
    updateUI();
}

/* ---------- dice creation (ĐÃ SỬA) ---------- */
function createDiceElement(value) {
    const d = document.createElement('div');
    // Gán class xúc xắc (one, two, three...) để CSS định vị chấm
    d.className = 'dice ' + ['one','two','three','four','five','six'][value-1];

    // Tạo và thêm chấm vào xúc xắc
    for (let i = 0; i < value; i++) {
        const dot = document.createElement('div');
        dot.className = 'dot';
        d.appendChild(dot);
    }
    return d;
}

/* ---------- history render ---------- */
function renderHistory(){
    const historyRow = document.getElementById('historyRow');
    historyRow.innerHTML = '';
    history.forEach(item=>{
        const el = document.createElement('div');
        el.className = 'hist-dot ' + (item.side === 'tai' ? 'tai' : 'xiu');
        el.title = `${item.side.toUpperCase()} — Tổng ${item.total}`;
        el.textContent = item.total;
        historyRow.appendChild(el);
    });
}

/* ---------- update UI (Sửa lỗi logic) ---------- */
function updateUI(){
    balanceVal.textContent = fmt(balance);

    // show current placed amount
    sideTaiBet.textContent = selectedSide === 'tai' ? fmt(placedAmount) : '0';
    sideXiuBet.textContent = selectedSide === 'xiu' ? fmt(placedAmount) : '0';
    totalPlacedAmountEl.textContent = fmt(placedAmount);

    if (roundFinished) {
        lockBettingUI();
        return;
    }

    const canBet = balance > 0;

    // Chỉ cho phép chọn tiền nếu có tiền
    amtBtns.forEach(b=>b.disabled = !canBet);

    // Logic cho Nút ĐẶT CƯỢC/CƯỢC THÊM
    if (placedAmount > 0) {
        // Đã cược, chỉ cho phép CƯỢC THÊM
        betActionBtn.textContent = 'CƯỢC THÊM';
        // Điều kiện: phải có tiền và phải chọn số tiền cược thêm
        betActionBtn.disabled = !canBet || selectedAmount <= 0;
        cancelBtn.disabled = true;
        allInBtn.disabled = !canBet;
    } else {
        // Chưa cược
        betActionBtn.textContent = 'ĐẶT CƯỢC';
        // Điều kiện: phải có tiền, phải chọn cửa (selectedSide), phải chọn số tiền
        betActionBtn.disabled = !canBet || !selectedSide || selectedAmount <= 0;
        cancelBtn.disabled = false;
        allInBtn.disabled = !canBet || !selectedSide;
    }

    // Cập nhật trạng thái nút Chọn TÀI/XỈU
    sideSelectBtns.forEach(b => {
        b.disabled = placedAmount > 0;
    });

    if (balance <= 0) {
        setStatus('💀 Bạn đã hết tiền! Vui lòng nạp tiền.', true);
        lockBettingUI();
    }
}

/* ---------- init Modals (Khởi tạo Modal Rút tiền) ---------- */
(function initModals() {
    // Rút tiền modal
    withdrawBtn.addEventListener('click', () => { withdrawModal.style.display = 'block'; });
    closeWithdrawModalBtn.addEventListener('click', () => { withdrawModal.style.display = 'none'; });
    confirmWithdrawBtn.addEventListener('click', () => {
        const amount = Number(document.getElementById('withdrawAmount').value);
        if (amount <= 0 || isNaN(amount)) {
            alert('Số tiền rút không hợp lệ.');
            return;
        }
        if (amount > balance) {
            alert(`Bạn chỉ có ${fmt(balance)} VND. Rút nhiều quá đấy!`);
            return;
        }
        withdrawModal.style.display = 'none';
        const withdrawnAmount = balance;
        balance = 0;
        updateUI();
        alert(`RÚT TIỀN THÀNH CÔNG: "${fmt(withdrawnAmount)}" VND. \n\nNGHÈO MÀ SĨ! 🤣`);
        setStatus(`💸 Đã rút **${fmt(withdrawnAmount)} VND**. Số dư còn lại: **0 VND**. NGHÈO MÀ SĨ! 🤣`, true);
        lockBettingUI();
    });
})();


updateUI();
renderHistory();
openBowlBtn.disabled = true;