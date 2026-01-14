// Game State
class GameState {
    constructor() {
        this.currentPosition = 0;
        this.score = 0;
        this.combo = 0;
        this.timeRemaining = 60;
        this.totalTiles = 10;
        this.correctAnswers = 0;
        this.totalQuestions = 0;
        this.isPlaying = false;
        this.timerInterval = null;
        this.currentQuestion = null;
        this.tiles = [];
        this.usedTiles = new Set();
    }

    reset() {
        this.currentPosition = 0;
        this.score = 0;
        this.combo = 0;
        this.timeRemaining = 60;
        this.correctAnswers = 0;
        this.totalQuestions = 0;
        this.isPlaying = false;
        this.usedTiles.clear();
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
}

// Question Generator
class QuestionGenerator {
    constructor() {
        this.difficulty = 'grade3'; // Can be grade3, grade4, grade5
    }

    generateQuestion() {
        const type = Math.random() < 0.7 ? 'addition' : 'subtraction';
        let a, b, answer, wrongAnswers;

        if (type === 'addition') {
            a = Math.floor(Math.random() * 20) + 1;
            b = Math.floor(Math.random() * 20) + 1;
            answer = a + b;
            wrongAnswers = this.generateWrongAnswers(answer, 3);
        } else {
            // Subtraction
            a = Math.floor(Math.random() * 30) + 10;
            b = Math.floor(Math.random() * a) + 1;
            answer = a - b;
            wrongAnswers = this.generateWrongAnswers(answer, 3);
        }

        const allAnswers = [answer, ...wrongAnswers];
        this.shuffleArray(allAnswers);

        return {
            question: type === 'addition' 
                ? `Which answer makes ${a} + ${b}?`
                : `Which answer makes ${a} - ${b}?`,
            correctAnswer: answer,
            answers: allAnswers,
            type: type
        };
    }

    generateWrongAnswers(correctAnswer, count) {
        const wrong = new Set();
        while (wrong.size < count) {
            const offset = Math.floor(Math.random() * 10) + 1;
            const sign = Math.random() < 0.5 ? -1 : 1;
            let wrongAnswer = correctAnswer + (offset * sign);
            
            // Ensure wrong answers are positive and different
            if (wrongAnswer > 0 && wrongAnswer !== correctAnswer) {
                wrong.add(wrongAnswer);
            }
        }
        return Array.from(wrong);
    }

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }
}

// Game Manager
class GameManager {
    constructor() {
        this.state = new GameState();
        this.questionGenerator = new QuestionGenerator();
        this.initializeElements();
        this.setupEventListeners();
    }

    initializeElements() {
        this.startScreen = document.getElementById('startScreen');
        this.startButton = document.getElementById('startButton');
        this.questionText = document.getElementById('questionText');
        this.tilePath = document.getElementById('tilePath');
        this.character = document.getElementById('character');
        this.timerValue = document.getElementById('timerValue');
        this.timerCircle = document.getElementById('timerCircle');
        this.scoreValue = document.getElementById('scoreValue');
        this.comboDisplay = document.getElementById('comboDisplay');
        this.comboValue = document.getElementById('comboValue');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.modalOverlay = document.getElementById('modalOverlay');
        this.restartButton = document.getElementById('restartButton');
        this.finalScoreValue = document.getElementById('finalScoreValue');
        this.gameStats = document.getElementById('gameStats');
        this.modalTitle = document.getElementById('modalTitle');
    }

    setupEventListeners() {
        this.startButton.addEventListener('click', () => this.startGame());
        this.restartButton.addEventListener('click', () => this.restartGame());
    }

    startGame() {
        this.startScreen.classList.add('hidden');
        this.state.reset();
        this.state.isPlaying = true;
        this.state.timeRemaining = 60;
        this.timerCircle.classList.remove('warning');
        this.hideCombo();
        this.progressFill.style.width = '0%';
        this.progressText.textContent = '0/10';
        this.createTilePath();
        
        setTimeout(() => {
            this.generateNewQuestion();
            this.startTimer();
            this.updateDisplay();
        }, 150);
    }

    restartGame() {
        this.modalOverlay.classList.remove('show');
        this.startGame();
    }

    createTilePath() {
        this.tilePath.innerHTML = '';
        this.state.tiles = [];
        this.state.usedTiles.clear();
        this.state.currentPosition = 0;

        // Generate tiles
        for (let i = 0; i < this.state.totalTiles; i++) {
            const tile = document.createElement('div');
            tile.className = 'tile';
            tile.dataset.index = i;
            tile.addEventListener('click', (e) => this.handleTileClick(e));
            this.tilePath.appendChild(tile);
            this.state.tiles.push(tile);
        }

        // Reset character position to start
        setTimeout(() => {
            if (this.state.tiles.length > 0) {
                const firstTile = this.state.tiles[0];
                const tileRect = firstTile.getBoundingClientRect();
                const pathRect = this.tilePath.getBoundingClientRect();
                const relativeLeft = tileRect.left - pathRect.left;
                this.character.style.left = `${relativeLeft + 50}px`;
            }
        }, 100);
    }

    generateNewQuestion() {
        if (!this.state.isPlaying) return;

        this.state.currentQuestion = this.questionGenerator.generateQuestion();
        this.questionText.textContent = this.state.currentQuestion.question;

        // Find how many tiles ahead we can show answers (max 4 tiles)
        const answersToShow = Math.min(4, this.state.totalTiles - this.state.currentPosition);
        const answers = this.state.currentQuestion.answers.slice(0, answersToShow);

        // Assign answers to tiles starting from current position
        for (let i = 0; i < answers.length; i++) {
            const tileIndex = this.state.currentPosition + i;
            if (tileIndex < this.state.tiles.length) {
                const tile = this.state.tiles[tileIndex];
                // Only update if tile is not already used
                if (!this.state.usedTiles.has(tileIndex)) {
                    tile.textContent = answers[i];
                    tile.dataset.answer = answers[i];
                    tile.classList.remove('correct', 'incorrect', 'disabled');
                }
            }
        }

        // Disable tiles beyond the answer range
        for (let i = answers.length; i < 4; i++) {
            const tileIndex = this.state.currentPosition + i;
            if (tileIndex < this.state.tiles.length) {
                const tile = this.state.tiles[tileIndex];
                if (!this.state.usedTiles.has(tileIndex)) {
                    tile.textContent = '';
                    tile.dataset.answer = '';
                    tile.classList.add('disabled');
                }
            }
        }

        this.state.totalQuestions++;
    }

    handleTileClick(event) {
        if (!this.state.isPlaying) return;

        const tile = event.currentTarget;
        const tileIndex = parseInt(tile.dataset.index);

        // Prevent clicking on used tiles or disabled tiles
        if (this.state.usedTiles.has(tileIndex) || tile.classList.contains('disabled')) return;
        
        // Only allow clicking tiles near current position (within next 4 tiles)
        if (tileIndex < this.state.currentPosition || tileIndex > this.state.currentPosition + 3) return;

        const selectedAnswer = parseInt(tile.dataset.answer);
        if (!selectedAnswer) return;

        const isCorrect = selectedAnswer === this.state.currentQuestion.correctAnswer;

        if (isCorrect) {
            this.handleCorrectAnswer(tile, tileIndex);
        } else {
            this.handleIncorrectAnswer(tile);
        }
    }

    handleCorrectAnswer(tile, tileIndex) {
        tile.classList.add('correct');
        this.state.usedTiles.add(tileIndex);
        this.state.correctAnswers++;
        this.state.combo++;

        // Calculate score with combo multiplier
        const baseScore = 10;
        const comboMultiplier = Math.min(this.state.combo, 5); // Max 5x combo
        const points = baseScore * comboMultiplier;
        this.state.score += points;

        // Update combo display
        this.showCombo(this.state.combo);

        // Update score display
        this.updateDisplay();

        // Move character to this tile
        this.moveCharacterToTile(tileIndex);

        // Update current position (next position after this tile)
        this.state.currentPosition = tileIndex + 1;

        // Update progress
        const progress = (this.state.correctAnswers / this.state.totalTiles) * 100;
        this.progressFill.style.width = `${progress}%`;
        this.progressText.textContent = `${this.state.correctAnswers}/${this.state.totalTiles}`;

        // Check if level complete
        if (this.state.correctAnswers >= this.state.totalTiles || this.state.currentPosition >= this.state.totalTiles) {
            this.handleLevelComplete();
            return;
        }

        // Generate new question after animation
        setTimeout(() => {
            this.generateNewQuestion();
        }, 800);
    }

    handleIncorrectAnswer(tile) {
        tile.classList.add('incorrect');
        this.state.combo = 0;
        this.hideCombo();

        // Visual feedback
        setTimeout(() => {
            tile.classList.remove('incorrect');
        }, 500);

        // Small penalty delay before continuing
        setTimeout(() => {
            if (this.state.isPlaying) {
                this.generateNewQuestion();
            }
        }, 800);
    }

    moveCharacterToTile(tileIndex) {
        const tile = this.state.tiles[tileIndex];
        
        if (tile) {
            const tileRect = tile.getBoundingClientRect();
            const pathRect = this.tilePath.getBoundingClientRect();
            const relativeLeft = tileRect.left - pathRect.left;
            
            this.character.classList.add('move');
            this.character.style.left = `${relativeLeft + 50}px`;
            
            setTimeout(() => {
                this.character.classList.remove('move');
            }, 500);
        }
    }

    showCombo(combo) {
        if (combo > 1) {
            this.comboDisplay.classList.add('active');
            this.comboValue.textContent = `x${combo}`;
        } else {
            this.comboDisplay.classList.remove('active');
        }
    }

    hideCombo() {
        this.comboDisplay.classList.remove('active');
    }

    startTimer() {
        if (this.state.timerInterval) {
            clearInterval(this.state.timerInterval);
        }

        this.state.timerInterval = setInterval(() => {
            this.state.timeRemaining--;
            this.updateTimer();

            if (this.state.timeRemaining <= 0) {
                this.handleTimeUp();
            } else if (this.state.timeRemaining <= 10) {
                this.timerCircle.classList.add('warning');
            }
        }, 1000);
    }

    updateTimer() {
        this.timerValue.textContent = this.state.timeRemaining;
    }

    updateDisplay() {
        this.scoreValue.textContent = this.state.score;
        this.updateTimer();
    }

    handleTimeUp() {
        this.state.isPlaying = false;
        if (this.state.timerInterval) {
            clearInterval(this.state.timerInterval);
            this.state.timerInterval = null;
        }
        this.showGameOver('Time\'s Up!', false);
    }

    handleLevelComplete() {
        this.state.isPlaying = false;
        if (this.state.timerInterval) {
            clearInterval(this.state.timerInterval);
            this.state.timerInterval = null;
        }

        // Perfect run bonus
        const perfectRun = this.state.totalQuestions === this.state.correctAnswers;
        let bonusScore = 0;
        
        if (perfectRun) {
            bonusScore = 100;
            this.state.score += bonusScore;
        }

        this.showGameOver('Level Complete!', perfectRun, bonusScore);
    }

    showGameOver(title, isPerfect = false, bonusScore = 0) {
        this.modalTitle.textContent = title;
        this.finalScoreValue.textContent = this.state.score;

        let statsHTML = `
            <div style="margin-top: 20px; padding-top: 20px; border-top: 2px solid rgba(26, 188, 156, 0.3);">
                <div>Correct Answers: ${this.state.correctAnswers}/${this.state.totalTiles}</div>
                <div>Questions Answered: ${this.state.totalQuestions}</div>
        `;

        if (isPerfect) {
            statsHTML += `
                <div style="color: var(--yellow); font-weight: 700; margin-top: 10px;">
                    ⭐ Perfect Run Bonus: +${bonusScore} points!
                </div>
            `;
        }

        statsHTML += `</div>`;
        this.gameStats.innerHTML = statsHTML;

        this.modalOverlay.classList.add('show');
        this.updateDisplay();
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const game = new GameManager();
});

