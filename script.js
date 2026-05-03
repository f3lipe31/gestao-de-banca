let bets = JSON.parse(localStorage.getItem('betTrackerData')) || [];
// Nova chave para as Casas de Apostas (Substitui o antigo capitalHistory)
let bookmakersList = JSON.parse(localStorage.getItem('betTrackerHouses')) || [];
let currentViewDate = new Date();

let itemToDeleteId = null;
let itemToDeleteRow = null;
let itemToDeleteType = null; 

// Utilitários de Data para Lucro Semanal e Mensal
function isCurrentWeek(dateString) {
    const date = new Date(dateString + 'T12:00:00');
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay()); 
    startOfWeek.setHours(0,0,0,0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6); 
    endOfWeek.setHours(23,59,59,999);
    return date >= startOfWeek && date <= endOfWeek;
}

function isCurrentMonth(dateString) {
    const date = new Date(dateString + 'T12:00:00');
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
}

// NAVEGAÇÃO
window.switchTab = function(tabId) {
    document.querySelectorAll('.view-section').forEach(sec => sec.style.display = 'none');
    document.querySelectorAll('.menu-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`tab-${tabId}`).style.display = 'block';
    
    if(tabId === 'calendar') renderCalendar();
    
    event.currentTarget.classList.add('active');
}

// MODAL DE APOSTAS
const betModal = document.getElementById('betModal');
window.openModal = () => { 
    document.getElementById('betForm').reset(); 
    document.getElementById('editId').value = ''; 
    document.getElementById('formTitle').innerText = 'NOVA OPERAÇÃO'; 
    betModal.classList.add('show'); 
}
window.closeModal = () => betModal.classList.remove('show');

window.editBet = (id) => {
    const bet = bets.find(b => b.id === id);
    if(!bet) return;
    document.getElementById('editId').value = bet.id;
    document.getElementById('betDate').value = bet.betDate;
    document.getElementById('matchDate').value = bet.matchDate;
    document.getElementById('bookmaker').value = bet.bookmaker;
    document.getElementById('event').value = bet.event;
    document.getElementById('stake').value = bet.stake;
    document.getElementById('odd').value = bet.odd;
    document.getElementById('status').value = bet.status;

    document.getElementById('formTitle').innerText = 'EDITAR OPERAÇÃO';
    betModal.classList.add('show');
}

// EXCLUSÃO
const confirmModal = document.getElementById('confirmModal');
function openConfirmModal(id, btn, type) {
    itemToDeleteId = id;
    itemToDeleteRow = btn.closest('tr');
    itemToDeleteType = type;
    confirmModal.classList.add('show');
}
window.closeConfirmModal = () => {
    confirmModal.classList.remove('show');
    itemToDeleteId = null; itemToDeleteRow = null; itemToDeleteType = null;
}
document.getElementById('btnConfirmDelete').addEventListener('click', () => {
    if(itemToDeleteId && itemToDeleteRow) {
        confirmModal.classList.remove('show');
        itemToDeleteRow.classList.add('fade-out');
        
        setTimeout(() => {
            if(itemToDeleteType === 'bet') {
                bets = bets.filter(b => b.id !== itemToDeleteId);
                updateBetsUI();
            } else if(itemToDeleteType === 'house') {
                bookmakersList = bookmakersList.filter(h => h.id !== itemToDeleteId);
                updateBankrollUI(parseFloat(document.getElementById('totalProfit').innerText.replace('R$ ', '')));
            }
            itemToDeleteId = null; itemToDeleteRow = null; itemToDeleteType = null;
        }, 400);
    }
});

window.deleteBet = (id, btn) => openConfirmModal(id, btn, 'bet');
window.delHouse = (id, btn) => openConfirmModal(id, btn, 'house');


// OPERAÇÕES E DASHBOARD
function updateBetsUI() {
    const tableBody = document.getElementById('tableBody');
    tableBody.innerHTML = '';
    
    let totalProfit = 0;
    let monthProfit = 0;
    let weekProfit = 0;
    let wins = 0;
    let totalFinished = 0;

    bets.sort((a, b) => a.id - b.id).forEach(bet => {
        let netProfit = 0; 
        let totalReturn = 0;
        let resClass = ''; 
        let badge = 'badge-pending'; 
        let bText = 'PENDENTE';
        
        if(bet.status === 'win') {
            totalReturn = bet.stake * bet.odd;
            netProfit = totalReturn - bet.stake;
            wins++; totalFinished++;
            resClass = 'text-green'; badge = 'badge-win'; bText = 'GREEN';
        } else if(bet.status === 'loss') {
            totalReturn = 0;
            netProfit = -bet.stake;
            totalFinished++;
            resClass = 'text-red'; badge = 'badge-loss'; bText = 'RED';
        } else {
            resClass = 'text-blue'; 
        }

        if(bet.status !== 'pending') {
            totalProfit += netProfit;
            if(isCurrentMonth(bet.matchDate)) monthProfit += netProfit;
            if(isCurrentWeek(bet.matchDate)) weekProfit += netProfit;
        }

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${bet.betDate.split('-').reverse().join('/')}</td>
            <td><strong>${bet.matchDate.split('-').reverse().join('/')}</strong></td>
            <td>${bet.bookmaker}</td>
            <td>${bet.event}</td>
            <td>R$ ${bet.stake.toFixed(2)}</td>
            <td>${bet.odd.toFixed(2)}</td>
            <td><span class="badge ${badge}">${bText}</span></td>
            <td style="color:var(--accent-cyan)">${bet.status === 'pending' ? '-' : 'R$ ' + totalReturn.toFixed(2)}</td>
            <td class="${resClass}">${bet.status === 'pending' ? '-' : 'R$ ' + netProfit.toFixed(2)}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-edit" onclick="editBet('${bet.id}')" title="Editar">✎</button>
                    <button class="btn-delete" onclick="deleteBet('${bet.id}', this)" title="Excluir">✖</button>
                </div>
            </td>
        `;
        tableBody.appendChild(tr);
    });

    // Atualiza KPIs da Tela Principal
    document.getElementById('totalProfit').innerText = `R$ ${totalProfit.toFixed(2)}`;
    document.getElementById('totalProfit').className = totalProfit >= 0 ? 'text-green' : 'text-red';
    
    document.getElementById('monthProfit').innerText = `R$ ${monthProfit.toFixed(2)}`;
    document.getElementById('monthProfit').className = monthProfit >= 0 ? 'text-green' : 'text-red';
    
    document.getElementById('weekProfit').innerText = `R$ ${weekProfit.toFixed(2)}`;
    document.getElementById('weekProfit').className = weekProfit >= 0 ? 'text-green' : 'text-red';

    document.getElementById('winRate').innerText = totalFinished > 0 ? `${((wins/totalFinished)*100).toFixed(1)}%` : '0%';
    
    localStorage.setItem('betTrackerData', JSON.stringify(bets));
    updateBankrollUI(totalProfit);
    
    if(document.getElementById('tab-calendar').style.display === 'block') renderCalendar();
}

document.getElementById('betForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const editId = document.getElementById('editId').value;
    const betData = {
        id: editId ? editId : Date.now().toString(),
        betDate: document.getElementById('betDate').value,
        matchDate: document.getElementById('matchDate').value,
        bookmaker: document.getElementById('bookmaker').value,
        event: document.getElementById('event').value,
        stake: parseFloat(document.getElementById('stake').value),
        odd: parseFloat(document.getElementById('odd').value),
        status: document.getElementById('status').value
    };

    if(editId) {
        const index = bets.findIndex(b => b.id === editId);
        bets[index] = betData;
    } else {
        bets.push(betData);
    }
    
    closeModal();
    updateBetsUI();
});


// GESTÃO DE BANCAS (CASAS DE APOSTAS)
function updateBankrollUI(globalProfit) {
    const tableBody = document.getElementById('housesTableBody');
    tableBody.innerHTML = '';

    let totalInitial = 0;
    let totalCurrent = 0;

    bookmakersList.forEach(house => {
        totalInitial += house.balance;

        // Calcula o lucro específico DESTA casa lendo as apostas
        let houseProfit = 0;
        bets.filter(b => b.bookmaker.toLowerCase().trim() === house.name.toLowerCase().trim()).forEach(b => {
            if(b.status === 'win') houseProfit += (b.stake * b.odd) - b.stake;
            else if(b.status === 'loss') houseProfit -= b.stake;
        });

        const currentHouseBalance = house.balance + houseProfit;
        totalCurrent += currentHouseBalance;

        const pnlClass = houseProfit > 0 ? 'text-green' : (houseProfit < 0 ? 'text-red' : 'text-muted');

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${house.name}</strong></td>
            <td>R$ ${house.balance.toFixed(2)}</td>
            <td class="${pnlClass}">${houseProfit > 0 ? '+' : ''}R$ ${houseProfit.toFixed(2)}</td>
            <td style="color:var(--accent-cyan); font-weight:bold;">R$ ${currentHouseBalance.toFixed(2)}</td>
            <td><button class="btn-delete" onclick="delHouse('${house.id}', this)" title="Excluir Casa">✖</button></td>
        `;
        tableBody.appendChild(tr);
    });

    // Atualiza Painel de Bancas (Aba 2)
    document.getElementById('bankrollAlocated').innerText = `R$ ${totalInitial.toFixed(2)}`;
    document.getElementById('bankrollPNL').innerText = `R$ ${globalProfit.toFixed(2)}`;
    document.getElementById('bankrollPNL').className = globalProfit >= 0 ? 'text-green' : 'text-red';
    document.getElementById('bankrollUpdated').innerText = `R$ ${totalCurrent.toFixed(2)}`;

    // Atualiza Painel Principal (Aba 1)
    document.getElementById('initialBankroll').innerText = `R$ ${totalInitial.toFixed(2)}`;
    document.getElementById('currentBankroll').innerText = `R$ ${totalCurrent.toFixed(2)}`;

    localStorage.setItem('betTrackerHouses', JSON.stringify(bookmakersList));
}

document.getElementById('houseForm').addEventListener('submit', (e) => {
    e.preventDefault();
    bookmakersList.push({
        id: Date.now().toString(),
        name: document.getElementById('houseName').value,
        balance: parseFloat(document.getElementById('houseBalance').value)
    });
    document.getElementById('houseForm').reset();
    updateBankrollUI(parseFloat(document.getElementById('totalProfit').innerText.replace('R$ ', '')));
});

// CALENDÁRIO COM CÁLCULO DE SEMANA E MÊS (MANTIDO)
window.changeMonth = function(step) {
    currentViewDate.setMonth(currentViewDate.getMonth() + step);
    renderCalendar();
}

function renderCalendar() {
    const grid = document.getElementById('calendarGrid');
    const monthNames = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
    
    const year = currentViewDate.getFullYear();
    const month = currentViewDate.getMonth();
    
    document.getElementById('calendarMonthTitle').innerHTML = `${monthNames[month]} ${year} <span class="slashes">///</span>`;
    grid.innerHTML = '';

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const dailyStats = {};
    let monthProfit = 0;
    let monthBetsCount = 0;
    let monthWins = 0;
    let monthFinished = 0;

    bets.forEach(b => {
        const bDate = new Date(b.matchDate + 'T12:00:00'); 
        if(bDate.getFullYear() === year && bDate.getMonth() === month) {
            if(b.status !== 'pending') {
                const val = b.status === 'win' ? (b.stake * b.odd) - b.stake : -b.stake;
                if(!dailyStats[b.matchDate]) dailyStats[b.matchDate] = { profit: 0, count: 0 };
                dailyStats[b.matchDate].profit += val;
                dailyStats[b.matchDate].count++;

                monthProfit += val;
                monthBetsCount++;
                monthFinished++;
                if(b.status === 'win') monthWins++;
            } else {
                if(!dailyStats[b.matchDate]) dailyStats[b.matchDate] = { profit: 0, count: 0 };
                dailyStats[b.matchDate].count++;
                monthBetsCount++;
            }
        }
    });

    let currentDayOfWeek = 0;
    let currentWeekProfit = 0;

    for (let i = 0; i < firstDay; i++) {
        grid.innerHTML += `<div class="cal-cell empty"></div>`;
        currentDayOfWeek++;
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const stats = dailyStats[dateStr];
        
        const profit = stats ? stats.profit : 0;
        const count = stats ? stats.count : 0;

        currentWeekProfit += profit;

        let cellClass = "cal-cell";
        let profitHtml = `<span class="cal-profit" style="color:var(--text-muted); opacity:0.2">-</span>`;
        let countHtml = ``;

        if (stats && count > 0) {
            if (profit > 0) { cellClass += " win"; profitHtml = `<span class="cal-profit text-green">+R$ ${profit.toFixed(2)}</span>`; }
            else if (profit < 0) { cellClass += " loss"; profitHtml = `<span class="cal-profit text-red">-R$ ${Math.abs(profit).toFixed(2)}</span>`; }
            else { profitHtml = `<span class="cal-profit text-yellow">R$ 0.00</span>`; }
            countHtml = `<span class="cal-trades">${count} op.</span>`;
        }

        grid.innerHTML += `<div class="${cellClass}" onclick="handleDayClick(this, '${dateStr}', ${profit})"><span class="cal-date">${day}</span>${profitHtml}${countHtml}</div>`;
        currentDayOfWeek++;

        if (currentDayOfWeek === 7) {
            let wkClass = currentWeekProfit > 0 ? 'text-green' : (currentWeekProfit < 0 ? 'text-red' : 'text-white');
            let wkSign = currentWeekProfit > 0 ? '+' : '';
            grid.innerHTML += `<div class="cal-cell wk-cell"><span class="wk-label">RESULTADO</span><span class="cal-profit ${wkClass}">${wkSign}R$ ${currentWeekProfit.toFixed(2)}</span></div>`;
            currentDayOfWeek = 0;
            currentWeekProfit = 0;
        }
    }

    if (currentDayOfWeek > 0) {
        const emptyDays = 7 - currentDayOfWeek;
        for (let i = 0; i < emptyDays; i++) { grid.innerHTML += `<div class="cal-cell empty"></div>`; }
        let wkClass = currentWeekProfit > 0 ? 'text-green' : (currentWeekProfit < 0 ? 'text-red' : 'text-white');
        let wkSign = currentWeekProfit > 0 ? '+' : '';
        grid.innerHTML += `<div class="cal-cell wk-cell"><span class="wk-label">RESULTADO</span><span class="cal-profit ${wkClass}">${wkSign}R$ ${currentWeekProfit.toFixed(2)}</span></div>`;
    }

    document.getElementById('calMonthProfit').innerText = `R$ ${monthProfit.toFixed(2)}`;
    document.getElementById('calMonthProfit').className = monthProfit >= 0 ? 'text-green' : 'text-red';
    document.getElementById('calMonthBets').innerText = monthBetsCount;
    document.getElementById('calMonthWinRate').innerText = monthFinished > 0 ? `${((monthWins / monthFinished) * 100).toFixed(1)}%` : '0%';

    const activeDaysCount = Object.values(dailyStats).filter(s => s.profit !== 0).length;
    const avgDaily = activeDaysCount > 0 ? (monthProfit / activeDaysCount) : 0;
    document.getElementById('calAvgDaily').innerText = `R$ ${avgDaily.toFixed(2)}`;
    document.getElementById('calAvgDaily').className = avgDaily >= 0 ? 'text-green' : 'text-red';
    
    document.getElementById('calendarDayBets').innerHTML = '';
    document.getElementById('detailDateTitle').innerText = 'CLIQUE EM UM DIA';
    document.getElementById('detailDayBadge').style.display = 'none';
}

window.handleDayClick = function(element, dateStr, total) {
    document.querySelectorAll('.cal-cell').forEach(d => d.classList.remove('active'));
    element.classList.add('active');
    
    const list = document.getElementById('calendarDayBets');
    list.innerHTML = '';
    
    document.getElementById('detailDateTitle').innerText = dateStr.split('-').reverse().join('/');
    const badge = document.getElementById('detailDayBadge');
    badge.style.display = 'inline-block';
    badge.innerText = total ? `R$ ${total.toFixed(2)}` : 'R$ 0.00';
    badge.className = `badge ${total > 0 ? 'badge-win' : (total < 0 ? 'badge-loss' : 'badge-pending')}`;

    const dayBets = bets.filter(b => b.matchDate === dateStr);
    if (dayBets.length === 0) {
        list.innerHTML = '<p style="font-size:0.8rem; color:var(--text-muted);">Nenhuma operação registrada para este dia.</p>';
        return;
    }

    dayBets.forEach(b => {
        const item = document.createElement('div');
        item.className = 'bet-item';
        let resClass = b.status === 'win' ? 'text-green' : (b.status === 'loss' ? 'text-red' : 'text-yellow');
        let resVal = b.status === 'win' ? ((b.stake * b.odd) - b.stake) : (b.status === 'loss' ? -b.stake : 0);
        let resSign = resVal > 0 ? '+' : '';
        
        item.innerHTML = `
            <div>
                <strong style="color:#fff; font-size:0.85rem">${b.event}</strong><br>
                <small style="color:var(--text-muted); font-size:0.7rem">${b.bookmaker} • @${b.odd.toFixed(2)}</small>
            </div>
            <div class="${resClass}" style="font-weight:bold; font-size:0.9rem">
                ${b.status === 'pending' ? '🔒' : resSign + 'R$ ' + resVal.toFixed(2)}
            </div>
        `;
        list.appendChild(item);
    });
}

updateBetsUI();