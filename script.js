///changes


// 1. Variable Declarations & Memory
let taskHistory = JSON.parse(localStorage.getItem("taskHistory")) || [];
const toggleBtn = document.getElementById("toggleTheme");
const motivation = document.getElementById("motivation");
const lists = document.querySelectorAll(".list");

// 2. Initialize the Board
loadBoard(); 
updateDailyMotivation();

lists.forEach(list => {
    list.addEventListener("dragover", dragOver);
    list.addEventListener("dragenter", dragEnter);
    list.addEventListener("dragleave", dragLeave);
    list.addEventListener("drop", dragDrop);
});

// 3. Drag and Drop Core Logic
function addDragEvents(card) {
    card.addEventListener("dragstart", dragStart);
    card.addEventListener("dragend", dragEnd);
}

function dragStart(e) {
    e.dataTransfer.setData("text/plain", this.id);
    this.classList.add("dragging");
}

function dragEnd() {
    this.classList.remove("dragging");
}

function dragOver(e) { e.preventDefault(); }
function dragEnter(e) { e.preventDefault(); this.classList.add("over"); }
function dragLeave() { this.classList.remove("over"); }

function dragDrop(e) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    const card = document.getElementById(id);
    const dropZone = this.querySelector(".cards");

    if (dropZone && card) {
        dropZone.appendChild(card);
        
        // If moved to "Done" (list3)
        if (this.id === "list3") {
            const taskName = card.querySelector(".card-text") ? card.querySelector(".card-text").innerText : card.innerText.replace("✖", "");
            const finishTime = new Date().toLocaleString();
            
            taskHistory.push({ name: taskName.trim(), date: finishTime });
            localStorage.setItem("taskHistory", JSON.stringify(taskHistory));
            
            updateDailyMotivation();
            
            card.style.opacity = "0.5";
            setTimeout(() => {
                card.remove();
                saveBoard();
            }, 2000);
        }
        saveBoard();
    }
    this.classList.remove("over");
}

// 4. Card Creation & Timer
function showInput(button) {
    if (button.previousElementSibling?.className === "input-group") return;

    const div = document.createElement("div");
    div.className = "input-group";
    div.style.padding = "10px 0";

    const input = document.createElement("input");
    input.className = "card-input";
    input.placeholder = "Task (e.g. Math)";
    input.style.width = "100%";

    const timeInput = document.createElement("input");
    timeInput.className = "card-input";
    timeInput.placeholder = "Hours (e.g. 2.5)";
    timeInput.style.width = "100%";
    timeInput.style.marginTop = "5px";

    div.appendChild(input);
    div.appendChild(timeInput);
    button.parentNode.insertBefore(div, button);
    input.focus();

    const handleCreate = () => {
        if (input.value.trim() !== "") {
            const hours = parseFloat(timeInput.value) || 0;
            createNewCard(input.value, hours, button);
            div.remove();
        }
    };

    input.onkeypress = (e) => { if (e.key === "Enter") timeInput.focus(); };
    timeInput.onkeypress = (e) => { if (e.key === "Enter") handleCreate(); };
}

function createNewCard(text, hours, button) {
    const newCard = document.createElement("div");
    newCard.className = "card";
    newCard.draggable = true;
    newCard.id = `card-${Date.now()}`;

    let totalSeconds = hours * 3600;

    newCard.innerHTML = `
        <div class="card-text">${text}</div>
        <div class="timer-container" style="pointer-events: none;">
            <span>🕒</span>
            <span class="timer-display">${formatTime(totalSeconds)}</span>
            <button class="start-timer-btn" style="pointer-events: auto;">Start</button>
        </div>
        <span class="delete-btn">✖</span>
    `;

    addDragEvents(newCard);
    setupTimerLogic(newCard, totalSeconds);

    newCard.querySelector(".delete-btn").onclick = (e) => {
        e.stopPropagation();
        newCard.remove();
        saveBoard();
    };

    button.parentNode.querySelector(".cards").appendChild(newCard);
    saveBoard();
}

function setupTimerLogic(card, seconds) {
    const startBtn = card.querySelector(".start-timer-btn");
    const display = card.querySelector(".timer-display");
    let totalSeconds = seconds;
    let interval = null;

    if (!startBtn) return;

    startBtn.onclick = (e) => {
        e.stopPropagation();
        if (interval) return;
        
        startBtn.textContent = "Running";
        interval = setInterval(() => {
            if (totalSeconds <= 0) {
                clearInterval(interval);
                display.textContent = "Done!";
                return;
            }
            totalSeconds--;
            display.textContent = formatTime(totalSeconds);
        }, 1000);
    };
}

function formatTime(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}:${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
}

// 5. Persistence (Save/Load)
function saveBoard() {
    const boardState = {
        todo: document.querySelector("#list1 .cards").innerHTML,
        inProgress: document.querySelector("#list2 .cards").innerHTML,
        done: document.querySelector("#list3 .cards").innerHTML
    };
    localStorage.setItem("kanbanData", JSON.stringify(boardState));
}

function loadBoard() {
    const savedData = localStorage.getItem("kanbanData");
    if (!savedData) return;

    const boardState = JSON.parse(savedData);
    document.querySelector("#list1 .cards").innerHTML = boardState.todo;
    document.querySelector("#list2 .cards").innerHTML = boardState.inProgress;
    document.querySelector("#list3 .cards").innerHTML = boardState.done;

    document.querySelectorAll(".card").forEach(card => {
        addDragEvents(card);
        const delBtn = card.querySelector(".delete-btn");
        if (delBtn) {
            delBtn.onclick = (e) => { e.stopPropagation(); card.remove(); saveBoard(); };
        }
        const timerDisp = card.querySelector(".timer-display");
        if (timerDisp && timerDisp.innerText !== "Done!") {
            const timeParts = timerDisp.innerText.split(':');
            const sec = (+timeParts[0]) * 3600 + (+timeParts[1]) * 60 + (+timeParts[2]);
            setupTimerLogic(card, sec);
        }
    });
}

// 6. Motivation & History
function updateDailyMotivation() {
    const messageBox = document.getElementById("dailyMessage");
    if (!messageBox) return;

    const todayDate = new Date().toLocaleDateString();
    const todayTasks = taskHistory.filter(item => new Date(item.date).toLocaleDateString() === todayDate);
    const count = todayTasks.length;

    if (count > 0) {
        messageBox.style.display = "block";
        messageBox.innerHTML = `<strong>Wow, you're doing great!</strong><br>You've finished <b>${count}</b> tasks today! That's amazing!`;
    } else {
        messageBox.style.display = "none";
    }
}

// History Modal
const modal = document.getElementById("historyModal");
const btn = document.getElementById("historyBtn");
const span = document.querySelector(".close-modal");
const historyList = document.getElementById("historyList");

if (btn) btn.onclick = () => { modal.style.display = "block"; renderHistory(); };
if (span) span.onclick = () => modal.style.display = "none";
window.onclick = (e) => { if (e.target == modal) modal.style.display = "none"; };

function renderHistory() {
    historyList.innerHTML = "";
    taskHistory.forEach(item => {
        const div = document.createElement("div");
        div.className = "history-item";
        div.innerHTML = `<strong>${item.name}</strong><br><small>Finished: ${item.date}</small>`;
        historyList.appendChild(div);
    });
}

// 7. Visuals
document.addEventListener("mousemove", (e) => {
    const star = document.createElement("div");
    star.className = "star";
    star.style.left = (e.pageX - 5) + "px";
    star.style.top = (e.pageY - 5) + "px";
    document.body.appendChild(star);
    setTimeout(() => star.remove(), 800);
});

if (toggleBtn) {
    toggleBtn.onclick = () => {
        document.body.classList.toggle("dark");
        toggleBtn.textContent = document.body.classList.contains("dark") ? "☀️" : "🌙";
    };
}

// Save motivation text when the user stops typing
motivation.addEventListener("blur", () => {
    localStorage.setItem("customMotivation", motivation.innerText);
});

// Load the saved motivation on page load
window.addEventListener("DOMContentLoaded", () => {
    const savedMotivation = localStorage.getItem("customMotivation");
    if (savedMotivation) {
        motivation.innerText = savedMotivation;
    }
});


// Save when the "Enter" key is pressed
motivation.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault(); // Prevents a new line from being added
        motivation.blur();   // Removes focus from the text (this triggers your existing 'blur' save logic)
    }
});