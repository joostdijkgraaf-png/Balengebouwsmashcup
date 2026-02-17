// Firebase Configuration - VERVANG DIT MET JOUW EIGEN CONFIG!
const firebaseConfig = {
    apiKey: "JOUW_API_KEY_HIER",
    authDomain: "JOUW_PROJECT_ID.firebaseapp.com",
    databaseURL: "https://JOUW_PROJECT_ID-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "JOUW_PROJECT_ID",
    storageBucket: "JOUW_PROJECT_ID.appspot.com",
    messagingSenderId: "JOUW_SENDER_ID",
    appId: "JOUW_APP_ID"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// Tournament Constants
const PASSWORD = "balengebouw2026";
let isLoggedIn = false;

const players = {
    A: [
        {name: "Maarten Schoon", company: "Tubantia"},
        {name: "Ravand Suleiman", company: "Architecten VOORMORGEN"},
        {name: "Lucien Baard", company: "Tubantia"},
        {name: "Frank Timmers", company: "Tubantia"},
        {name: "Arent Kappelhof", company: "Architecten VOORMORGEN"}
    ],
    B: [
        {name: "Chiel Morshuis", company: "Tubantia"},
        {name: "Sam Knuif", company: "Architecten VOORMORGEN"},
        {name: "Martijn ter Huerne", company: "Architecten VOORMORGEN"},
        {name: "Raymond Korse", company: "Tubantia"}
    ],
    C: [
        {name: "Daan Bonenkamp", company: "Tubantia"},
        {name: "Niels Veurink", company: "1Twente"},
        {name: "Ferry de Goeijen", company: "Tubantia"},
        {name: "Aileen Slot", company: "Tubantia"}
    ],
    D: [
        {name: "Joost Dijkgraaf", company: "Tubantia"},
        {name: "Sander ter Harmsel", company: "Architecten VOORMORGEN"},
        {name: "Tim Bielevelt", company: "Architecten VOORMORGEN"},
        {name: "Stan Waning", company: "TC Tubantia"}
    ]
};

// Initialize tournament data in Firebase
async function initializeTournament() {
    const tournamentRef = database.ref('tournament');
    const snapshot = await tournamentRef.once('value');
    
    if (!snapshot.exists()) {
        const initialData = {
            poules: {
                A: generateMatches('A'),
                B: generateMatches('B'),
                C: generateMatches('C'),
                D: generateMatches('D')
            },
            knockout: {
                qf1: null, qf2: null, qf3: null, qf4: null,
                sf1: null, sf2: null,
                final: null, third: null
            }
        };
        
        await tournamentRef.set(initialData);
    }
}

function generateMatches(poule) {
    const matches = [];
    const pouplePlayers = players[poule];
    
    for (let i = 0; i < pouplePlayers.length; i++) {
        for (let j = i + 1; j < pouplePlayers.length; j++) {
            matches.push({
                player1: pouplePlayers[i].name,
                player2: pouplePlayers[j].name,
                score: null
            });
        }
    }
    
    return matches;
}

// Setup real-time listeners
function setupRealtimeListeners() {
    // Listen to all poules
    ['A', 'B', 'C', 'D'].forEach(poule => {
        database.ref(`tournament/poules/${poule}`).on('value', (snapshot) => {
            if (snapshot.exists()) {
                updatePouleDisplay(poule, snapshot.val());
            }
        });
    });
    
    // Listen to knockout matches
    database.ref('tournament/knockout').on('value', (snapshot) => {
        if (snapshot.exists()) {
            updateKnockoutDisplay(snapshot.val());
        }
    });
}

// Navigation
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav button').forEach(b => b.classList.remove('active'));
    
    document.getElementById(sectionId).classList.add('active');
    document.querySelector(`[data-section="${sectionId}"]`).classList.add('active');
}

// Login
function login() {
    const password = document.getElementById('password').value;
    if (password === PASSWORD) {
        isLoggedIn = true;
        document.getElementById('loginForm').style.display = 'none';
        document.getElementById('inputForm').style.display = 'block';
        document.getElementById('loginError').style.display = 'none';
    } else {
        document.getElementById('loginError').style.display = 'block';
    }
}

// Match selection
function updateMatchSelect() {
    const matchType = document.getElementById('matchType').value;
    const pouleSelect = document.getElementById('pouleSelect');
    const matchSelect = document.getElementById('matchSelect');
    
    document.getElementById('poule').value = '';
    document.getElementById('match').innerHTML = '<option value="">-- Selecteer wedstrijd --</option>';
    document.getElementById('scoreInputs').style.display = 'none';
    
    if (matchType === 'poule') {
        pouleSelect.style.display = 'block';
        matchSelect.style.display = 'none';
    } else if (matchType === 'knockout') {
        pouleSelect.style.display = 'none';
        updateKnockoutMatches();
        matchSelect.style.display = 'block';
    } else {
        pouleSelect.style.display = 'none';
        matchSelect.style.display = 'none';
    }
}

async function updateMatchList() {
    const poule = document.getElementById('poule').value;
    const matchSelect = document.getElementById('match');
    
    if (!poule) {
        matchSelect.style.display = 'none';
        document.getElementById('scoreInputs').style.display = 'none';
        return;
    }

    const snapshot = await database.ref(`tournament/poules/${poule}`).once('value');
    const matches = snapshot.val();

    matchSelect.innerHTML = '<option value="">-- Selecteer wedstrijd --</option>';
    
    matches.forEach((match, index) => {
        const status = match.score ? '✓' : '○';
        matchSelect.innerHTML += `<option value="${index}">${status} ${match.player1} vs ${match.player2}</option>`;
    });

    matchSelect.style.display = 'block';
}

function showScoreInputs() {
    const matchType = document.getElementById('matchType').value;
    const matchValue = document.getElementById('match').value;
    
    if (!matchValue) {
        document.getElementById('scoreInputs').style.display = 'none';
        return;
    }

    if (matchType === 'poule') {
        loadPouleMatchScore();
    } else if (matchType === 'knockout') {
        loadKnockoutMatchScore();
    }
    
    document.getElementById('scoreInputs').style.display = 'block';
}

async function loadPouleMatchScore() {
    const poule = document.getElementById('poule').value;
    const matchIndex = document.getElementById('match').value;
    
    const snapshot = await database.ref(`tournament/poules/${poule}/${matchIndex}`).once('value');
    const match = snapshot.val();
    
    document.getElementById('playerNames').innerHTML = `
        <div>Speler 1: <strong>${match.player1}</strong></div>
        <div>Speler 2: <strong>${match.player2}</strong></div>
    `;
    
    if (match.score) {
        document.getElementById('p1s1').value = match.score.p1s1 || '';
        document.getElementById('p2s1').value = match.score.p2s1 || '';
        document.getElementById('p1s2').value = match.score.p1s2 || '';
        document.getElementById('p2s2').value = match.score.p2s2 || '';
        document.getElementById('p1s3').value = match.score.p1s3 || '';
        document.getElementById('p2s3').value = match.score.p2s3 || '';
    } else {
        clearScoreInputs();
    }
}

async function loadKnockoutMatchScore() {
    const matchId = document.getElementById('match').value;
    
    document.getElementById('playerNames').innerHTML = `
        <div>Speler 1: <strong>Zie bracket</strong></div>
        <div>Speler 2: <strong>Zie bracket</strong></div>
    `;
    
    const snapshot = await database.ref(`tournament/knockout/${matchId}`).once('value');
    const score = snapshot.val();
    
    if (score) {
        document.getElementById('p1s1').value = score.p1s1 || '';
        document.getElementById('p2s1').value = score.p2s1 || '';
        document.getElementById('p1s2').value = score.p1s2 || '';
        document.getElementById('p2s2').value = score.p2s2 || '';
        document.getElementById('p1s3').value = score.p1s3 || '';
        document.getElementById('p2s3').value = score.p2s3 || '';
    } else {
        clearScoreInputs();
    }
}

async function updateKnockoutMatches() {
    const matchSelect = document.getElementById('match');
    matchSelect.innerHTML = '<option value="">-- Selecteer wedstrijd --</option>';
    
    const knockoutMatches = [
        {id: 'qf1', label: 'Kwartfinale 1'},
        {id: 'qf2', label: 'Kwartfinale 2'},
        {id: 'qf3', label: 'Kwartfinale 3'},
        {id: 'qf4', label: 'Kwartfinale 4'},
        {id: 'sf1', label: 'Halve Finale 1'},
        {id: 'sf2', label: 'Halve Finale 2'},
        {id: 'final', label: 'Finale'},
        {id: 'third', label: '3e/4e Plaats'}
    ];

    const snapshot = await database.ref('tournament/knockout').once('value');
    const knockoutData = snapshot.val();

    knockoutMatches.forEach(match => {
        const status = knockoutData[match.id] ? '✓' : '○';
        matchSelect.innerHTML += `<option value="${match.id}">${status} ${match.label}</option>`;
    });
}

function clearScoreInputs() {
    ['p1s1', 'p2s1', 'p1s2', 'p2s2', 'p1s3', 'p2s3'].forEach(id => {
        document.getElementById(id).value = '';
    });
}

async function submitScore() {
    const matchType = document.getElementById('matchType').value;
    const score = {
        p1s1: parseInt(document.getElementById('p1s1').value) || 0,
        p2s1: parseInt(document.getElementById('p2s1').value) || 0,
        p1s2: parseInt(document.getElementById('p1s2').value) || 0,
        p2s2: parseInt(document.getElementById('p2s2').value) || 0,
        p1s3: parseInt(document.getElementById('p1s3').value) || 0,
        p2s3: parseInt(document.getElementById('p2s3').value) || 0
    };

    if (score.p1s1 === 0 && score.p2s1 === 0) {
        showAlert('Vul minimaal de eerste set in!', 'error');
        return;
    }

    try {
        if (matchType === 'poule') {
            const poule = document.getElementById('poule').value;
            const matchIndex = document.getElementById('match').value;
            
            await database.ref(`tournament/poules/${poule}/${matchIndex}/score`).set(score);
            showAlert('Uitslag opgeslagen!', 'success');
            updateMatchList();
        } else if (matchType === 'knockout') {
            const matchId = document.getElementById('match').value;
            
            await database.ref(`tournament/knockout/${matchId}`).set(score);
            showAlert('Uitslag opgeslagen!', 'success');
            updateKnockoutMatches();
        }
    } catch (error) {
        showAlert('Er ging iets mis: ' + error.message, 'error');
    }
}

function showAlert(message, type) {
    const alertDiv = document.getElementById('inputAlert');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    alertDiv.style.display = 'block';
    
    setTimeout(() => {
        alertDiv.style.display = 'none';
    }, 3000);
}

// Calculate standings
function calculateStandings(poule, matches) {
    const standings = players[poule].map(player => ({
        name: player.name,
        company: player.company,
        played: 0,
        won: 0,
        lost: 0,
        setsDiff: 0,
        points: 0
    }));

    matches.forEach(match => {
        if (!match.score) return;

        const p1Index = standings.findIndex(p => p.name === match.player1);
        const p2Index = standings.findIndex(p => p.name === match.player2);

        const p1Sets = getSetWins(match.score, 1);
        const p2Sets = getSetWins(match.score, 2);

        standings[p1Index].played++;
        standings[p2Index].played++;
        standings[p1Index].setsDiff += (p1Sets - p2Sets);
        standings[p2Index].setsDiff += (p2Sets - p1Sets);

        if (p1Sets > p2Sets) {
            standings[p1Index].won++;
            standings[p1Index].points += 2;
            standings[p2Index].lost++;
        } else {
            standings[p2Index].won++;
            standings[p2Index].points += 2;
            standings[p1Index].lost++;
        }
    });

    standings.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        return b.setsDiff - a.setsDiff;
    });

    return standings;
}

function getSetWins(score, player) {
    let wins = 0;
    const prefix = player === 1 ? 'p1' : 'p2';
    const opPrefix = player === 1 ? 'p2' : 'p1';
    
    if (score[`${prefix}s1`] > score[`${opPrefix}s1`]) wins++;
    if (score[`${prefix}s2`] > score[`${opPrefix}s2`]) wins++;
    if (score[`${prefix}s3`] > score[`${opPrefix}s3`]) wins++;
    
    return wins;
}

// Display functions
function updatePouleDisplay(poule, matches) {
    const standings = calculateStandings(poule, matches);
    const standingsBody = document.getElementById(`standings${poule}`);
    
    standingsBody.innerHTML = standings.map((player, index) => `
        <tr>
            <td>${index + 1}</td>
            <td><strong>${player.name}</strong></td>
            <td>${player.company}</td>
            <td>${player.played}</td>
            <td>${player.won}</td>
            <td>${player.lost}</td>
            <td>${player.setsDiff > 0 ? '+' : ''}${player.setsDiff}</td>
            <td><strong>${player.points}</strong></td>
        </tr>
    `).join('');

    const matchesDiv = document.getElementById(`matches${poule}`);
    matchesDiv.innerHTML = matches.map(match => {
        if (!match.score) {
            return `
                <div class="match">
                    <div class="match-players">${match.player1} vs ${match.player2}</div>
                    <div class="match-score">-</div>
                </div>
            `;
        }

        const p1Sets = getSetWins(match.score, 1);
        const p2Sets = getSetWins(match.score, 2);
        const winner = p1Sets > p2Sets ? match.player1 : match.player2;

        return `
            <div class="match winner">
                <div class="match-players">
                    <strong>${winner === match.player1 ? '🏆 ' : ''}${match.player1}</strong> vs 
                    <strong>${winner === match.player2 ? '🏆 ' : ''}${match.player2}</strong>
                </div>
                <div class="match-score">${p1Sets} - ${p2Sets}</div>
            </div>
        `;
    }).join('');
}

async function updateKnockoutDisplay(knockoutData) {
    // Get all poule standings
    const standingsPromises = ['A', 'B', 'C', 'D'].map(async poule => {
        const snapshot = await database.ref(`tournament/poules/${poule}`).once('value');
        return calculateStandings(poule, snapshot.val());
    });
    
    const [standingsA, standingsB, standingsC, standingsD] = await Promise.all(standingsPromises);

    // Update bracket display
    updateBracketMatch('qf1', standingsA[0]?.name, standingsB[1]?.name, knockoutData.qf1);
    updateBracketMatch('qf2', standingsB[0]?.name, standingsA[1]?.name, knockoutData.qf2);
    updateBracketMatch('qf3', standingsC[0]?.name, standingsD[1]?.name, knockoutData.qf3);
    updateBracketMatch('qf4', standingsD[0]?.name, standingsC[1]?.name, knockoutData.qf4);

    // Semifinals
    if (knockoutData.qf1 && knockoutData.qf2) {
        const qf1Winner = getMatchWinner(knockoutData.qf1, standingsA[0]?.name, standingsB[1]?.name);
        const qf2Winner = getMatchWinner(knockoutData.qf2, standingsB[0]?.name, standingsA[1]?.name);
        updateBracketMatch('sf1', qf1Winner, qf2Winner, knockoutData.sf1);
    }

    if (knockoutData.qf3 && knockoutData.qf4) {
        const qf3Winner = getMatchWinner(knockoutData.qf3, standingsC[0]?.name, standingsD[1]?.name);
        const qf4Winner = getMatchWinner(knockoutData.qf4, standingsD[0]?.name, standingsC[1]?.name);
        updateBracketMatch('sf2', qf3Winner, qf4Winner, knockoutData.sf2);
    }

    // Finals
    if (knockoutData.sf1 && knockoutData.sf2) {
        const qf1Winner = getMatchWinner(knockoutData.qf1, standingsA[0]?.name, standingsB[1]?.name);
        const qf2Winner = getMatchWinner(knockoutData.qf2, standingsB[0]?.name, standingsA[1]?.name);
        const sf1Winner = getMatchWinner(knockoutData.sf1, qf1Winner, qf2Winner);
        
        const qf3Winner = getMatchWinner(knockoutData.qf3, standingsC[0]?.name, standingsD[1]?.name);
        const qf4Winner = getMatchWinner(knockoutData.qf4, standingsD[0]?.name, standingsC[1]?.name);
        const sf2Winner = getMatchWinner(knockoutData.sf2, qf3Winner, qf4Winner);
        
        updateBracketMatch('final', sf1Winner, sf2Winner, knockoutData.final);

        if (knockoutData.final) {
            const champion = getMatchWinner(knockoutData.final, sf1Winner, sf2Winner);
            document.getElementById('champion').style.display = 'block';
            document.getElementById('championName').textContent = champion;
        }
    }
}

function updateBracketMatch(matchId, player1, player2, score) {
    const matchDiv = document.getElementById(matchId);
    const resultDiv = document.getElementById(`${matchId}-result`);
    
    if (!matchDiv) return;
    
    if (!player1 || !player2) {
        matchDiv.querySelector('.bracket-label').textContent = 'Wacht op resultaten...';
        resultDiv.textContent = '';
        matchDiv.classList.remove('winner');
        return;
    }

    matchDiv.querySelector('.bracket-label').textContent = `${player1} vs ${player2}`;
    
    if (score) {
        const p1Sets = getSetWins(score, 1);
        const p2Sets = getSetWins(score, 2);
        const winner = p1Sets > p2Sets ? player1 : player2;
        resultDiv.textContent = `${winner} wint ${p1Sets}-${p2Sets}`;
        matchDiv.classList.add('winner');
    } else {
        resultDiv.textContent = '';
        matchDiv.classList.remove('winner');
    }
}

function getMatchWinner(score, player1, player2) {
    if (!score) return null;
    
    const p1Sets = getSetWins(score, 1);
    const p2Sets = getSetWins(score, 2);
    return p1Sets > p2Sets ? player1 : player2;
}

// Initialize on load
window.addEventListener('DOMContentLoaded', async () => {
    await initializeTournament();
    setupRealtimeListeners();
});