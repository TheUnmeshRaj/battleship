/**
 * 2-Player & 3-Player Battleship Engine
 * Pass-and-play, AI automation, fleet management, playground SVG ship view, and hit detection.
 */

class BattleshipGame {
    constructor() {
        this.gridSize = 8;
        this.numPlayers = 3;
        this.shipTypes = [
            { id: 'battleship', name: 'Battleship', size: 4 },
            { id: 'cruiser', name: 'Cruiser', size: 3 },
            { id: 'destroyer', name: 'Destroyer', size: 2 },
            { id: 'submarine', name: 'Submarine', size: 2 },
            { id: 'patrol', name: 'Patrol Boat', size: 1 }
        ];

        this.players = [];
        this.activePlayerIndex = 0;
        this.targetOpponentIndex = 1;
        this.combatViewMode = 'target'; // 'target' or 'fleet'
        this.gameState = 'SETUP';

        // Placement temporary state
        this.placementPlayerIndex = 0;
        this.selectedShipId = 'battleship';
        this.orientation = 'H';
        this.placementBoard = null;
        this.placementShipsPlaced = [];

        this.initDOMReferences();
        this.bindEvents();
    }

    initDOMReferences() {
        this.screens = {
            setup: document.getElementById('setup-screen'),
            placement: document.getElementById('placement-screen'),
            combat: document.getElementById('combat-screen')
        };

        this.modals = {
            privacy: document.getElementById('privacy-modal'),
            gameover: document.getElementById('gameover-modal')
        };

        this.elements = {
            soundBtn: document.getElementById('sound-toggle-btn'),
            restartBtn: document.getElementById('restart-btn'),
            playerCountSelect: document.getElementById('player-count-select'),
            modeBadge: document.getElementById('mode-badge'),
            
            p1ConfigRow: document.getElementById('p1-config-row'),
            p2ConfigRow: document.getElementById('p2-config-row'),
            p3ConfigRow: document.getElementById('p3-config-row'),

            p1Name: document.getElementById('p1-name-input'),
            p1Type: document.getElementById('p1-type-select'),
            p2Name: document.getElementById('p2-name-input'),
            p2Type: document.getElementById('p2-type-select'),
            p3Name: document.getElementById('p3-name-input'),
            p3Type: document.getElementById('p3-type-select'),
            gridSizeSelect: document.getElementById('grid-size-select'),
            startGameBtn: document.getElementById('start-config-btn'),
            
            // Placement DOM
            placementPlayerTitle: document.getElementById('placement-player-title'),
            orientHBtn: document.getElementById('orient-h-btn'),
            orientVBtn: document.getElementById('orient-v-btn'),
            rotateShipBtn: document.getElementById('rotate-ship-btn'),
            randomPlaceBtn: document.getElementById('random-place-btn') || document.getElementById('auto-place-btn'),
            autoPlaceBtn: document.getElementById('auto-place-btn') || document.getElementById('random-place-btn'),
            resetPlaceBtn: document.getElementById('reset-place-btn'),
            confirmPlaceBtn: document.getElementById('confirm-place-btn'),
            shipsDock: document.getElementById('ships-dock'),
            placementGrid: document.getElementById('placement-grid'),

            // Combat DOM
            activePlayerNameBanner: document.getElementById('active-player-banner'),
            viewTargetBtn: document.getElementById('view-target-mode-btn'),
            viewFleetBtn: document.getElementById('view-fleet-mode-btn'),
            targetTabsContainer: document.getElementById('target-tabs'),
            combatGrid: document.getElementById('combat-grid'),
            battleLog: document.getElementById('battle-log'),
            tacticalStatus: document.getElementById('tactical-status'),

            // Privacy Modal DOM
            nextPlayerNameSpan: document.getElementById('next-player-name'),
            privacyReadyBtn: document.getElementById('privacy-ready-btn'),

            // GameOver Modal DOM
            winnerNameSpan: document.getElementById('winner-name'),
            winnerScoreSpan: document.getElementById('winner-score'),
            playAgainBtn: document.getElementById('play-again-btn')
        };
    }

    bindEvents() {
        this.elements.playerCountSelect.addEventListener('change', () => {
            window.soundEngine.playClick();
            this.numPlayers = parseInt(this.elements.playerCountSelect.value, 10);
            this.updatePlayerCountUI();
        });

        this.elements.startGameBtn.addEventListener('click', () => {
            window.soundEngine.playClick();
            this.startPlacementPhase();
        });

        if (this.elements.orientHBtn && this.elements.orientVBtn) {
            this.elements.orientHBtn.addEventListener('click', () => {
                window.soundEngine.playClick();
                this.setOrientation('H');
            });
            this.elements.orientVBtn.addEventListener('click', () => {
                window.soundEngine.playClick();
                this.setOrientation('V');
            });
        }

        if (this.elements.randomPlaceBtn) {
            this.elements.randomPlaceBtn.addEventListener('click', () => {
                window.soundEngine.playClick();
                this.autoPlaceCurrentPlayerShips();
            });
        }

        this.elements.resetPlaceBtn.addEventListener('click', () => {
            window.soundEngine.playClick();
            this.resetCurrentPlayerPlacement();
        });

        this.elements.confirmPlaceBtn.addEventListener('click', () => {
            window.soundEngine.playClick();
            this.confirmCurrentPlayerPlacement();
        });

        // View mode tabs (Target Opponents vs View My Fleet)
        this.elements.viewTargetBtn.addEventListener('click', () => {
            window.soundEngine.playClick();
            this.combatViewMode = 'target';
            this.elements.viewTargetBtn.classList.add('active-mode');
            this.elements.viewFleetBtn.classList.remove('active-mode');
            this.elements.targetTabsContainer.style.display = 'flex';
            this.renderCombatGrid();
        });

        this.elements.viewFleetBtn.addEventListener('click', () => {
            window.soundEngine.playClick();
            this.combatViewMode = 'fleet';
            this.elements.viewFleetBtn.classList.add('active-mode');
            this.elements.viewTargetBtn.classList.remove('active-mode');
            this.elements.targetTabsContainer.style.display = 'none';
            this.renderCombatGrid();
        });

        this.elements.privacyReadyBtn.addEventListener('click', () => {
            window.soundEngine.playClick();
            this.modals.privacy.classList.add('hidden');
            this.combatViewMode = 'target';
            this.elements.viewTargetBtn.classList.add('active-mode');
            this.elements.viewFleetBtn.classList.remove('active-mode');
            this.elements.targetTabsContainer.style.display = 'flex';
            this.renderCombatUI();
            
            if (this.players[this.activePlayerIndex].type !== 'human') {
                this.executeAITurn();
            }
        });

        this.elements.playAgainBtn.addEventListener('click', () => {
            window.soundEngine.playClick();
            this.modals.gameover.classList.add('hidden');
            this.showScreen('setup');
        });

        this.elements.soundBtn.addEventListener('click', () => {
            const muted = window.soundEngine.toggleMute();
            this.elements.soundBtn.innerText = muted ? 'MUTED' : 'SOUND';
        });

        this.elements.restartBtn.addEventListener('click', () => {
            if (confirm('Restart game back to setup screen?')) {
                window.soundEngine.playClick();
                this.showScreen('setup');
            }
        });
    }

    updatePlayerCountUI() {
        const is2P = this.numPlayers === 2;
        this.elements.p3ConfigRow.style.display = is2P ? 'none' : 'grid';
        this.elements.modeBadge.innerText = is2P ? '2-PLAYER' : '3-PLAYER';
        
        const p3Card = document.getElementById('player-card-2');
        if (p3Card) p3Card.style.display = is2P ? 'none' : 'flex';

        const statusBar = document.querySelector('.players-status-bar');
        if (statusBar) statusBar.classList.toggle('mode-2p', is2P);
    }

    setOrientation(newOrientation) {
        this.orientation = newOrientation;
        if (this.elements.orientHBtn && this.elements.orientVBtn) {
            this.elements.orientHBtn.classList.toggle('active', newOrientation === 'H');
            this.elements.orientVBtn.classList.toggle('active', newOrientation === 'V');
        }
        this.renderShipsDock();
    }

    showScreen(screenName) {
        Object.keys(this.screens).forEach(key => {
            this.screens[key].classList.toggle('hidden', key !== screenName);
        });
        this.gameState = screenName.toUpperCase();
    }

    getShipSVG(shipId, isVertical = false) {
        const rotationClass = isVertical ? 'vertical-preview' : '';
        const svgs = {
            battleship: `<svg viewBox="0 0 160 40" class="ship-svg ${rotationClass}"><path d="M 10 20 L 30 5 L 140 5 L 155 20 L 140 35 L 30 35 Z" fill="#0284c7" stroke="#00e5ff" stroke-width="2"/><circle cx="50" cy="20" r="6" fill="#00ff9d"/><circle cx="90" cy="20" r="6" fill="#00ff9d"/><rect x="110" y="14" width="20" height="12" rx="2" fill="#00e5ff"/></svg>`,
            cruiser: `<svg viewBox="0 0 120 40" class="ship-svg ${rotationClass}"><path d="M 8 20 L 25 7 L 105 7 L 115 20 L 105 33 L 25 33 Z" fill="#0369a1" stroke="#00e5ff" stroke-width="2"/><circle cx="45" cy="20" r="5" fill="#00ff9d"/><rect x="75" y="14" width="16" height="12" rx="2" fill="#00e5ff"/></svg>`,
            destroyer: `<svg viewBox="0 0 80 40" class="ship-svg ${rotationClass}"><path d="M 5 20 L 18 8 L 72 8 L 78 20 L 72 32 L 18 32 Z" fill="#0f766e" stroke="#00ff9d" stroke-width="2"/><circle cx="35" cy="20" r="4" fill="#00e5ff"/></svg>`,
            submarine: `<svg viewBox="0 0 80 40" class="ship-svg ${rotationClass}"><path d="M 10 20 C 10 10, 30 8, 70 8 C 76 8, 78 12, 78 20 C 78 28, 76 32, 70 32 C 30 32, 10 30, 10 20 Z" fill="#475569" stroke="#00e5ff" stroke-width="2"/><rect x="38" y="4" width="12" height="6" rx="2" fill="#00ff9d"/></svg>`,
            patrol: `<svg viewBox="0 0 40 40" class="ship-svg ${rotationClass}"><path d="M 5 20 L 15 10 L 35 10 L 38 20 L 35 30 L 15 30 Z" fill="#3b82f6" stroke="#00e5ff" stroke-width="2"/><circle cx="22" cy="20" r="3" fill="#00ff9d"/></svg>`
        };
        return svgs[shipId] || svgs.patrol;
    }

    // --- SETUP PHASE ---
    startPlacementPhase() {
        this.gridSize = parseInt(this.elements.gridSizeSelect.value, 10);
        this.numPlayers = parseInt(this.elements.playerCountSelect.value, 10);

        this.players = [
            { id: 0, name: this.elements.p1Name.value.trim() || 'Player 1', type: this.elements.p1Type.value, score: 0, board: this.createEmptyBoard(), ships: [], hitsReceived: 0, totalShipTiles: 0, eliminated: false, aiTargetStack: [] },
            { id: 1, name: this.elements.p2Name.value.trim() || 'Player 2', type: this.elements.p2Type.value, score: 0, board: this.createEmptyBoard(), ships: [], hitsReceived: 0, totalShipTiles: 0, eliminated: false, aiTargetStack: [] }
        ];

        if (this.numPlayers === 3) {
            this.players.push({ id: 2, name: this.elements.p3Name.value.trim() || 'Player 3', type: this.elements.p3Type.value, score: 0, board: this.createEmptyBoard(), ships: [], hitsReceived: 0, totalShipTiles: 0, eliminated: false, aiTargetStack: [] });
        }

        this.updatePlayerCountUI();
        this.placementPlayerIndex = 0;
        this.setupPlacementForPlayer(this.placementPlayerIndex);
        this.showScreen('placement');
    }

    createEmptyBoard() {
        const board = [];
        for (let r = 0; r < this.gridSize; r++) {
            const row = [];
            for (let c = 0; c < this.gridSize; c++) {
                row.push({ shipId: null, hit: false, miss: false });
            }
            board.push(row);
        }
        return board;
    }

    // --- SHIP PLACEMENT PHASE ---
    setupPlacementForPlayer(pIdx) {
        const player = this.players[pIdx];
        this.elements.placementPlayerTitle.innerText = `${player.name} - Deploy Fleet`;
        this.placementBoard = this.createEmptyBoard();
        this.placementShipsPlaced = [];
        this.selectedShipId = this.shipTypes[0].id;
        this.setOrientation('H');
        
        this.renderShipsDock();
        this.renderPlacementGrid();

        if (player.type !== 'human') {
            this.autoPlaceCurrentPlayerShips();
            setTimeout(() => this.confirmCurrentPlayerPlacement(), 100);
        }
    }

    renderShipsDock() {
        this.elements.shipsDock.innerHTML = '';
        this.shipTypes.forEach(ship => {
            const isPlaced = this.placementShipsPlaced.some(s => s.id === ship.id);
            const isSelected = this.selectedShipId === ship.id && !isPlaced;

            const shipEl = document.createElement('div');
            shipEl.className = `ship-item ${isPlaced ? 'placed' : ''} ${isSelected ? 'selected' : ''}`;

            shipEl.innerHTML = `
                <div class="ship-name">${ship.name}</div>
                ${this.getShipSVG(ship.id, this.orientation === 'V')}
            `;

            if (!isPlaced) {
                shipEl.addEventListener('click', () => {
                    window.soundEngine.playClick();
                    if (this.selectedShipId === ship.id) {
                        this.setOrientation(this.orientation === 'H' ? 'V' : 'H');
                    } else {
                        this.selectedShipId = ship.id;
                        this.renderShipsDock();
                    }
                });
            }

            this.elements.shipsDock.appendChild(shipEl);
        });

        const allPlaced = this.placementShipsPlaced.length === this.shipTypes.length;
        this.elements.confirmPlaceBtn.style.display = allPlaced ? 'flex' : 'none';
    }

    renderPlacementGrid() {
        const grid = this.elements.placementGrid;
        grid.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
        grid.innerHTML = '';

        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                const cell = document.createElement('div');
                cell.className = 'board-cell';
                cell.dataset.row = r;
                cell.dataset.col = c;

                const shipId = this.placementBoard[r][c].shipId;
                if (shipId) {
                    cell.classList.add('has-ship');
                    cell.innerHTML = this.getShipSVG(shipId, false);
                }

                cell.addEventListener('mouseenter', (e) => this.handlePlacementHover(r, c, true));
                cell.addEventListener('mouseleave', (e) => this.handlePlacementHover(r, c, false));
                cell.addEventListener('click', () => this.handlePlacementClick(r, c));

                grid.appendChild(cell);
            }
        }
    }

    handlePlacementHover(r, c, isHovering) {
        if (!this.selectedShipId || this.placementShipsPlaced.some(s => s.id === this.selectedShipId)) return;

        const ship = this.shipTypes.find(s => s.id === this.selectedShipId);
        const valid = this.canPlaceShip(this.placementBoard, r, c, ship.size, this.orientation);

        for (let i = 0; i < ship.size; i++) {
            const tr = this.orientation === 'H' ? r : r + i;
            const tc = this.orientation === 'H' ? c + i : c;
            
            if (tr >= 0 && tr < this.gridSize && tc >= 0 && tc < this.gridSize) {
                const cellEl = this.elements.placementGrid.querySelector(`[data-row="${tr}"][data-col="${tc}"]`);
                if (cellEl) {
                    if (isHovering) {
                        cellEl.classList.add(valid ? 'preview-valid' : 'preview-invalid');
                    } else {
                        cellEl.classList.remove('preview-valid', 'preview-invalid');
                    }
                }
            }
        }
    }

    canPlaceShip(board, r, c, size, orientation) {
        if (orientation === 'H') {
            if (c + size > this.gridSize) return false;
            for (let i = 0; i < size; i++) {
                if (board[r][c + i].shipId) return false;
            }
        } else {
            if (r + size > this.gridSize) return false;
            for (let i = 0; i < size; i++) {
                if (board[r + i][c].shipId) return false;
            }
        }
        return true;
    }

    handlePlacementClick(r, c) {
        const clickedShipId = this.placementBoard[r][c].shipId;

        // 1. IF TAPPING AN ALREADY PLACED SHIP ON THE GRID: ROTATE IT!
        if (clickedShipId) {
            window.soundEngine.playClick();

            const shipObj = this.placementShipsPlaced.find(s => s.id === clickedShipId);
            if (!shipObj) return;

            const isHoriz = shipObj.coords.length > 1 && shipObj.coords[0].r === shipObj.coords[1].r;
            const targetOrient = isHoriz ? 'V' : 'H';

            const minR = Math.min(...shipObj.coords.map(co => co.r));
            const minC = Math.min(...shipObj.coords.map(co => co.c));

            shipObj.coords.forEach(co => {
                this.placementBoard[co.r][co.c].shipId = null;
            });

            let newPlacement = null;
            const offsets = [0, -1, -2, 1];

            for (let offset of offsets) {
                const testR = targetOrient === 'V' ? Math.max(0, Math.min(minR + offset, this.gridSize - shipObj.size)) : minR;
                const testC = targetOrient === 'H' ? Math.max(0, Math.min(minC + offset, this.gridSize - shipObj.size)) : minC;

                if (this.canPlaceShip(this.placementBoard, testR, testC, shipObj.size, targetOrient)) {
                    newPlacement = { r: testR, c: testC, orient: targetOrient };
                    break;
                }
            }

            if (newPlacement) {
                const newCoords = [];
                for (let i = 0; i < shipObj.size; i++) {
                    const tr = newPlacement.orient === 'H' ? newPlacement.r : newPlacement.r + i;
                    const tc = newPlacement.orient === 'H' ? newPlacement.c + i : newPlacement.c;
                    this.placementBoard[tr][tc].shipId = shipObj.id;
                    newCoords.push({ r: tr, c: tc, hit: false });
                }
                shipObj.coords = newCoords;
            } else {
                shipObj.coords.forEach(co => {
                    this.placementBoard[co.r][co.c].shipId = shipObj.id;
                });
            }

            this.renderShipsDock();
            this.renderPlacementGrid();
            return;
        }

        // 2. PLACE SELECTED SHIP FROM DOCK
        if (!this.selectedShipId || this.placementShipsPlaced.some(s => s.id === this.selectedShipId)) return;

        const ship = this.shipTypes.find(s => s.id === this.selectedShipId);
        if (!this.canPlaceShip(this.placementBoard, r, c, ship.size, this.orientation)) {
            return;
        }

        window.soundEngine.playClick();

        const occupiedCoords = [];
        for (let i = 0; i < ship.size; i++) {
            const tr = this.orientation === 'H' ? r : r + i;
            const tc = this.orientation === 'H' ? c + i : c;
            this.placementBoard[tr][tc].shipId = ship.id;
            occupiedCoords.push({ r: tr, c: tc, hit: false });
        }

        this.placementShipsPlaced.push({
            id: ship.id,
            name: ship.name,
            size: ship.size,
            coords: occupiedCoords,
            sunk: false
        });

        const nextUnplaced = this.shipTypes.find(s => !this.placementShipsPlaced.some(ps => ps.id === s.id));
        this.selectedShipId = nextUnplaced ? nextUnplaced.id : null;

        this.renderShipsDock();
        this.renderPlacementGrid();
    }

    autoPlaceCurrentPlayerShips() {
        this.placementBoard = this.createEmptyBoard();
        this.placementShipsPlaced = [];

        this.shipTypes.forEach(ship => {
            let placed = false;
            let attempts = 0;
            while (!placed && attempts < 500) {
                attempts++;
                const orientation = Math.random() < 0.5 ? 'H' : 'V';
                const r = Math.floor(Math.random() * this.gridSize);
                const c = Math.floor(Math.random() * this.gridSize);

                if (this.canPlaceShip(this.placementBoard, r, c, ship.size, orientation)) {
                    const occupiedCoords = [];
                    for (let i = 0; i < ship.size; i++) {
                        const tr = orientation === 'H' ? r : r + i;
                        const tc = orientation === 'H' ? c + i : c;
                        this.placementBoard[tr][tc].shipId = ship.id;
                        occupiedCoords.push({ r: tr, c: tc, hit: false });
                    }
                    this.placementShipsPlaced.push({
                        id: ship.id,
                        name: ship.name,
                        size: ship.size,
                        coords: occupiedCoords,
                        sunk: false
                    });
                    placed = true;
                }
            }
        });

        this.selectedShipId = null;
        this.renderShipsDock();
        this.renderPlacementGrid();
    }

    resetCurrentPlayerPlacement() {
        this.placementBoard = this.createEmptyBoard();
        this.placementShipsPlaced = [];
        this.selectedShipId = this.shipTypes[0].id;
        this.renderShipsDock();
        this.renderPlacementGrid();
    }

    confirmCurrentPlayerPlacement() {
        const player = this.players[this.placementPlayerIndex];
        player.board = this.placementBoard;
        player.ships = this.placementShipsPlaced;
        player.totalShipTiles = player.ships.reduce((acc, s) => acc + s.size, 0);

        this.placementPlayerIndex++;

        if (this.placementPlayerIndex < this.numPlayers) {
            this.setupPlacementForPlayer(this.placementPlayerIndex);
        } else {
            this.startCombatPhase();
        }
    }

    // --- COMBAT PHASE ---
    startCombatPhase() {
        this.activePlayerIndex = 0;
        this.elements.battleLog.innerHTML = '';
        this.addBattleLog('Combat operations commenced! Tactical grids active.');
        this.showScreen('combat');
        
        this.promptTurnTransition(this.activePlayerIndex);
    }

    promptTurnTransition(pIdx) {
        this.activePlayerIndex = pIdx;
        const player = this.players[pIdx];

        const opponentIndices = [];
        for (let i = 0; i < this.numPlayers; i++) {
            if (i !== pIdx && !this.players[i].eliminated) {
                opponentIndices.push(i);
            }
        }
        this.targetOpponentIndex = opponentIndices[0];

        if (player.type === 'human') {
            this.elements.nextPlayerNameSpan.innerText = player.name;
            this.modals.privacy.classList.remove('hidden');
        } else {
            this.renderCombatUI();
            setTimeout(() => this.executeAITurn(), 600);
        }
    }

    renderCombatUI() {
        this.renderPlayerHeader();
        this.renderTargetTabs();
        this.renderCombatGrid();
    }

    renderPlayerHeader() {
        const activePlayer = this.players[this.activePlayerIndex];
        this.elements.activePlayerNameBanner.innerText = `${activePlayer.name}'s Turn`;

        for (let i = 0; i < 3; i++) {
            const pCard = document.getElementById(`player-card-${i}`);
            if (!pCard) continue;

            if (i >= this.numPlayers) {
                pCard.style.display = 'none';
                continue;
            }

            const player = this.players[i];
            pCard.style.display = 'flex';
            pCard.className = `player-card p${i + 1} ${i === this.activePlayerIndex ? 'active' : ''} ${player.eliminated ? 'eliminated' : ''}`;
            
            const healthFill = pCard.querySelector('.player-health-fill');
            const remainingTiles = player.totalShipTiles - player.hitsReceived;
            const hpPercent = Math.max(0, Math.round((remainingTiles / player.totalShipTiles) * 100));
            healthFill.style.width = `${hpPercent}%`;

            const scoreEl = pCard.querySelector('.player-score');
            scoreEl.innerText = `Score: ${player.score} | HP: ${hpPercent}%`;
        }
    }

    renderTargetTabs() {
        const tabsContainer = this.elements.targetTabsContainer;
        tabsContainer.innerHTML = '';

        for (let pIdx = 0; pIdx < this.numPlayers; pIdx++) {
            if (pIdx === this.activePlayerIndex) continue;

            const opponent = this.players[pIdx];
            const tab = document.createElement('button');
            tab.className = `target-tab ${pIdx === this.targetOpponentIndex ? 'active' : ''} ${opponent.eliminated ? 'disabled' : ''}`;
            
            tab.innerHTML = `
                <span>Target ${opponent.name}</span>
                ${opponent.eliminated ? '<small>(ELIMINATED)</small>' : ''}
            `;

            if (!opponent.eliminated) {
                tab.addEventListener('click', () => {
                    window.soundEngine.playClick();
                    this.targetOpponentIndex = pIdx;
                    this.renderTargetTabs();
                    this.renderCombatGrid();
                });
            }

            tabsContainer.appendChild(tab);
        }
    }

    renderCombatGrid() {
        const grid = this.elements.combatGrid;
        grid.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
        grid.innerHTML = '';

        const activePlayer = this.players[this.activePlayerIndex];

        if (this.combatViewMode === 'fleet') {
            // RENDER ACTIVE PLAYER'S OWN FLEET & ENEMY HITS IN PLAYGROUND
            const board = activePlayer.board;
            for (let r = 0; r < this.gridSize; r++) {
                for (let c = 0; c < this.gridSize; c++) {
                    const cellData = board[r][c];
                    const cell = document.createElement('div');
                    cell.className = 'board-cell';
                    
                    if (cellData.shipId) {
                        cell.classList.add('has-ship');
                        cell.innerHTML = this.getShipSVG(cellData.shipId, false);
                    }

                    if (cellData.hit) {
                        cell.classList.add('hit');
                    } else if (cellData.miss) {
                        cell.classList.add('miss');
                    }

                    grid.appendChild(cell);
                }
            }
            this.elements.tacticalStatus.innerText = `Viewing your fleet (${activePlayer.name}). Green SVG ships active.`;
            return;
        }

        // RENDER TARGET OPPONENT GRID IN PLAYGROUND
        const targetOpponent = this.players[this.targetOpponentIndex];
        const board = targetOpponent.board;

        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                const cellData = board[r][c];
                const cell = document.createElement('div');
                cell.className = 'board-cell';
                cell.dataset.row = r;
                cell.dataset.col = c;

                if (cellData.hit) {
                    const ship = targetOpponent.ships.find(s => s.id === cellData.shipId);
                    if (ship && ship.sunk) {
                        cell.classList.add('sunk');
                        // Render sunk warship SVG in the playground cell!
                        cell.innerHTML = this.getShipSVG(ship.id, false);
                    } else {
                        cell.classList.add('hit');
                    }
                } else if (cellData.miss) {
                    cell.classList.add('miss');
                }

                if (activePlayer.type === 'human' && !cellData.hit && !cellData.miss && !targetOpponent.eliminated) {
                    cell.addEventListener('click', () => this.handleCombatShot(r, c));
                }

                grid.appendChild(cell);
            }
        }

        this.elements.tacticalStatus.innerText = `Targeting ${targetOpponent.name}'s fleet coordinates`;
    }

    handleCombatShot(r, c) {
        const activePlayer = this.players[this.activePlayerIndex];
        const targetOpponent = this.players[this.targetOpponentIndex];
        const cellData = targetOpponent.board[r][c];

        if (cellData.hit || cellData.miss) return;

        window.soundEngine.playLaunch();

        let shotResult = 'miss';
        if (cellData.shipId) {
            cellData.hit = true;
            targetOpponent.hitsReceived++;
            activePlayer.score += 100;
            shotResult = 'hit';

            const ship = targetOpponent.ships.find(s => s.id === cellData.shipId);
            const coord = ship.coords.find(co => co.r === r && co.c === c);
            if (coord) coord.hit = true;

            const isSunk = ship.coords.every(co => co.hit);
            if (isSunk) {
                ship.sunk = true;
                activePlayer.score += 250;
                shotResult = 'sunk';
                window.soundEngine.playSunk();
                this.addBattleLog(`${activePlayer.name} SUNK ${targetOpponent.name}'s ${ship.name}!`, 'sunk');
            } else {
                window.soundEngine.playHit();
                this.addBattleLog(`${activePlayer.name} HIT ${targetOpponent.name}'s ship at (${String.fromCharCode(65+r)}${c+1})!`, 'hit');
            }

            if (targetOpponent.hitsReceived >= targetOpponent.totalShipTiles) {
                targetOpponent.eliminated = true;
                this.addBattleLog(`${targetOpponent.name} HAS BEEN ELIMINATED!`, 'sunk');
            }

        } else {
            cellData.miss = true;
            window.soundEngine.playMiss();
            this.addBattleLog(`${activePlayer.name} fired at ${targetOpponent.name} (${String.fromCharCode(65+r)}${c+1}) - SPLASH!`);
        }

        this.renderCombatUI();

        const remainingPlayers = this.players.filter(p => !p.eliminated);
        if (remainingPlayers.length === 1) {
            const winner = remainingPlayers[0];
            this.triggerGameOver(winner);
            return;
        }

        setTimeout(() => {
            this.advanceTurn();
        }, 900);
    }

    advanceTurn() {
        let nextIdx = (this.activePlayerIndex + 1) % this.numPlayers;
        while (this.players[nextIdx].eliminated) {
            nextIdx = (nextIdx + 1) % this.numPlayers;
        }
        this.promptTurnTransition(nextIdx);
    }

    // --- AI BOT LOGIC ---
    executeAITurn() {
        const activePlayer = this.players[this.activePlayerIndex];
        if (activePlayer.type === 'human' || activePlayer.eliminated) return;

        const validOpponents = [];
        for (let i = 0; i < this.numPlayers; i++) {
            if (i !== this.activePlayerIndex && !this.players[i].eliminated) {
                validOpponents.push(i);
            }
        }
        
        this.targetOpponentIndex = validOpponents[Math.floor(Math.random() * validOpponents.length)];
        const targetOpponent = this.players[this.targetOpponentIndex];

        let targetCell = null;

        if (activePlayer.type === 'ai-hard' && activePlayer.aiTargetStack.length > 0) {
            while (activePlayer.aiTargetStack.length > 0) {
                const candidate = activePlayer.aiTargetStack.pop();
                const cell = targetOpponent.board[candidate.r][candidate.c];
                if (!cell.hit && !cell.miss) {
                    targetCell = candidate;
                    break;
                }
            }
        }

        if (!targetCell) {
            const unshotCoords = [];
            for (let r = 0; r < this.gridSize; r++) {
                for (let c = 0; c < this.gridSize; c++) {
                    const cell = targetOpponent.board[r][c];
                    if (!cell.hit && !cell.miss) {
                        unshotCoords.push({ r, c });
                    }
                }
            }
            if (unshotCoords.length > 0) {
                targetCell = unshotCoords[Math.floor(Math.random() * unshotCoords.length)];
            }
        }

        if (targetCell) {
            const r = targetCell.r;
            const c = targetCell.c;
            const cellData = targetOpponent.board[r][c];

            if (cellData.shipId && activePlayer.type === 'ai-hard') {
                const adjacents = [
                    { r: r - 1, c }, { r: r + 1, c },
                    { r, c: c - 1 }, { r, c: c + 1 }
                ];
                adjacents.forEach(adj => {
                    if (adj.r >= 0 && adj.r < this.gridSize && adj.c >= 0 && adj.c < this.gridSize) {
                        activePlayer.aiTargetStack.push(adj);
                    }
                });
            }

            this.renderCombatUI();
            this.handleCombatShot(r, c);
        }
    }

    addBattleLog(msg, type = 'normal') {
        const entry = document.createElement('div');
        entry.className = `log-entry ${type}`;
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        entry.innerHTML = `<span class="time">[${time}]</span> <span>${msg}</span>`;
        this.elements.battleLog.prepend(entry);
    }

    triggerGameOver(winner) {
        window.soundEngine.playWin();
        this.elements.winnerNameSpan.innerText = winner.name;
        this.elements.winnerScoreSpan.innerText = `Final Score: ${winner.score} pts`;
        this.modals.gameover.classList.remove('hidden');
    }
}

// Instantiate game engine on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    window.game = new BattleshipGame();
});
