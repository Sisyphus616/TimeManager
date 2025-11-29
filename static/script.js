// 全局变量
let timerInterval;
let startTime;
let mode = 'stopwatch'; // or 'countdown'
let countdownDuration = 0; // ms

// Removed audioCtx and playBeep function as requested

function setMode(m) {
    mode = m;
    const settings = document.getElementById('countdownSettings');
    if (settings) {
        settings.classList.toggle('d-none', mode !== 'countdown');
    }

    // 切换按钮高亮状态
    const btnStopwatch = document.getElementById('btnModeStopwatch');
    const btnCountdown = document.getElementById('btnModeCountdown');
    
    if (btnStopwatch && btnCountdown) {
        if (mode === 'stopwatch') {
            btnStopwatch.classList.add('active');
            btnCountdown.classList.remove('active');
        } else {
            btnStopwatch.classList.remove('active');
            btnCountdown.classList.add('active');
        }
    }

    resetDisplay();
}

function resetDisplay() {
    const display = document.getElementById('timeDisplay');
    if(display) display.innerText = "00:00:00";
}

function startTimer() {
    const name = document.getElementById('timerName').value;
    if(!name) return alert("请输入事件名称");

    startTime = new Date();
    document.getElementById('btnStart').disabled = true;
    document.getElementById('btnStop').disabled = false;
    document.getElementById('timerName').disabled = true;

    if (mode === 'countdown') {
        let mins = parseInt(document.getElementById('countdownMinutes').value);
        countdownDuration = mins * 60 * 1000;
    }

    timerInterval = setInterval(updateDisplay, 1000);
}

function updateDisplay() {
    const now = new Date();
    let diff = now - startTime;

    if (mode === 'countdown') {
        let remaining = countdownDuration - diff;
        if (remaining <= 0) {
            clearInterval(timerInterval);
            document.getElementById('timeDisplay').innerText = "00:00:00";
            // Removed playBeep() call
            alert("倒计时结束！");
            stopTimer(true); // 自动保存
            return;
        }
        diff = remaining;
    }

    // 格式化时间 HH:MM:SS
    // 处理时区偏移 (如果只用UTC会导致小时计算需要调整，这里简易处理)
    let str = new Date(diff).toISOString().substr(11, 8);
    document.getElementById('timeDisplay').innerText = str;
}

function stopTimer(auto = false) {
    clearInterval(timerInterval);
    const endTime = new Date();
    
    // 恢复UI
    document.getElementById('btnStart').disabled = false;
    document.getElementById('btnStop').disabled = true;
    document.getElementById('timerName').disabled = false;

    // 如果不是倒计时结束自动触发的，需要确认是否保存
    if(!auto && !confirm("计时停止。是否保存这段记录？")) {
        resetDisplay();
        return;
    }

    const name = document.getElementById('timerName').value;
    
    // 发送数据到后台
    saveToServer(name, startTime, endTime);
    resetDisplay();
}

// --- API 交互 ---

function submitManual() {
    const name = document.getElementById('manualName').value;
    const start = document.getElementById('manualStart').value;
    const end = document.getElementById('manualEnd').value;

    if(!name || !start || !end) return alert("请填写完整");

    saveToServer(name, new Date(start), new Date(end));
}

function saveToServer(name, startObj, endObj) {
    // 转换为ISO本地时间字符串 (YYYY-MM-DDTHH:MM)
    const toLocalISO = (date) => {
        const offset = date.getTimezoneOffset() * 60000;
        return new Date(date.getTime() - offset).toISOString().slice(0, 16);
    };

    const payload = {
        name: name,
        start: toLocalISO(startObj),
        end: toLocalISO(endObj)
    };

    fetch('/api/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        alert("保存成功！");
        location.reload(); // 刷新页面以显示新数据
    });
}