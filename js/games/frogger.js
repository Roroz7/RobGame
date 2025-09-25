// Frogger Game Implementation
let froggerGame = null;

class FroggerGame {
    constructor(canvas, context) {
        this.canvas = canvas;
        this.ctx = context;
        
        // Game settings
        this.laneHeight = 40;
        this.lanes = Math.floor(this.canvas.height / this.laneHeight);
        
        // Player (frog)
        this.frog = {
            x: this.canvas.width / 2 - 15,
            y: this.canvas.height - this.laneHeight,
            width: 30,
            height: 30,
            lane: this.lanes - 1
        };
        
        // Traffic lanes
        this.cars = [];
        this.carLanes = [1, 2, 3, 5, 6, 7]; // Skip lane 4 (middle safe zone)
        this.carSpeeds = [2, -3, 1.5, -2.5, 3, -1.5];
        this.carColors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'];
        
        // Water lanes with logs
        this.logs = [];
        this.logLanes = [9, 10, 11, 13, 14, 15]; // Water lanes
        this.logSpeeds = [1, -1.5, 2, -2, 1.5, -1];
        this.logColors = ['#8b4513', '#a0522d', '#cd853f', '#daa520', '#b8860b', '#d2691e'];
        
        this.score = 0;
        this.lives = 3;
        this.gameRunning = false;
        this.isPaused = false;
        this.timeLeft = 60;
        this.onLog = false;
        this.currentLogSpeed = 0;
        
        this.initObstacles();
        this.setupControls();
    }
    
    initObstacles() {
        this.cars = [];
        this.logs = [];
        
        // Initialize cars
        for (let i = 0; i < this.carLanes.length; i++) {
            const lane = this.carLanes[i];
            const speed = this.carSpeeds[i];
            const color = this.carColors[i];
            
            for (let j = 0; j < 3; j++) {
                this.cars.push({
                    x: j * 150 + (speed > 0 ? -100 : this.canvas.width + 100),
                    y: (this.lanes - lane - 1) * this.laneHeight + 5,
                    width: 60,
                    height: 30,
                    speed: speed,
                    color: color,
                    lane: lane
                });
            }
        }
        
        // Initialize logs
        for (let i = 0; i < this.logLanes.length; i++) {
            const lane = this.logLanes[i];
            const speed = this.logSpeeds[i];
            const color = this.logColors[i];
            
            for (let j = 0; j < 2; j++) {
                this.logs.push({
                    x: j * 200 + (speed > 0 ? -100 : this.canvas.width + 100),
                    y: (this.lanes - lane - 1) * this.laneHeight + 5,
                    width: 120,
                    height: 30,
                    speed: speed,
                    color: color,
                    lane: lane
                });
            }
        }
    }
    
    setupControls() {
        this.keyDownHandler = (e) => {
            if (!this.gameRunning || this.isPaused) return;
            
            switch(e.key) {
                case 'ArrowUp':
                case 'w':
                case 'W':
                    this.moveFrog('up');
                    break;
                case 'ArrowDown':
                case 's':
                case 'S':
                    this.moveFrog('down');
                    break;
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    this.moveFrog('left');
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    this.moveFrog('right');
                    break;
            }
        };
        
        addGameEventListener(document, 'keydown', this.keyDownHandler);
        
        // Touch controls
        this.touchStartX = 0;
        this.touchStartY = 0;
        
        this.touchStartHandler = (e) => {
            e.preventDefault();
            this.touchStartX = e.touches[0].clientX;
            this.touchStartY = e.touches[0].clientY;
        };
        
        this.touchEndHandler = (e) => {
            e.preventDefault();
            if (!this.gameRunning || this.isPaused) return;
            
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            
            const deltaX = touchEndX - this.touchStartX;
            const deltaY = touchEndY - this.touchStartY;
            
            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                this.moveFrog(deltaX > 0 ? 'right' : 'left');
            } else {
                this.moveFrog(deltaY > 0 ? 'down' : 'up');
            }
        };
        
        addGameEventListener(this.canvas, 'touchstart', this.touchStartHandler);
        addGameEventListener(this.canvas, 'touchend', this.touchEndHandler);
    }
    
    moveFrog(direction) {
        const oldX = this.frog.x;
        const oldY = this.frog.y;
        const oldLane = this.frog.lane;
        
        switch(direction) {
            case 'up':
                if (this.frog.lane > 0) {
                    this.frog.y -= this.laneHeight;
                    this.frog.lane--;
                    if (this.frog.lane === 0) {
                        // Reached the top!
                        this.score += 100;
                        this.resetFrog();
                    }
                }
                break;
            case 'down':
                if (this.frog.lane < this.lanes - 1) {
                    this.frog.y += this.laneHeight;
                    this.frog.lane++;
                }
                break;
            case 'left':
                if (this.frog.x > 0) {
                    this.frog.x -= this.laneHeight;
                }
                break;
            case 'right':
                if (this.frog.x < this.canvas.width - this.frog.width) {
                    this.frog.x += this.laneHeight;
                }
                break;
        }
        
        // Award points for forward progress
        if (direction === 'up' && this.frog.lane < oldLane) {
            this.score += 10;
        }
    }
    
    start() {
        this.gameRunning = true;
        this.startTime = Date.now();
        this.gameLoop();
    }
    
    gameLoop() {
        if (!this.gameRunning || this.isPaused) return;
        
        this.update();
        this.draw();
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        // Update timer
        const elapsed = (Date.now() - this.startTime) / 1000;
        this.timeLeft = Math.max(0, 60 - elapsed);
        
        if (this.timeLeft <= 0) {
            this.gameOver();
            return;
        }
        
        // Update cars
        this.updateCars();
        
        // Update logs
        this.updateLogs();
        
        // Check collisions
        this.checkCollisions();
        
        // Update frog position if on log
        if (this.onLog) {
            this.frog.x += this.currentLogSpeed;
            
            // Check if frog fell off the log or screen
            if (this.frog.x < -this.frog.width || this.frog.x > this.canvas.width) {
                this.frogDied();
            }
        }
        
        updateScore(this.score);
    }
    
    updateCars() {
        for (let car of this.cars) {
            car.x += car.speed;
            
            // Wrap around screen
            if (car.speed > 0 && car.x > this.canvas.width + 50) {
                car.x = -car.width - 50;
            } else if (car.speed < 0 && car.x < -car.width - 50) {
                car.x = this.canvas.width + 50;
            }
        }
    }
    
    updateLogs() {
        for (let log of this.logs) {
            log.x += log.speed;
            
            // Wrap around screen
            if (log.speed > 0 && log.x > this.canvas.width + 50) {
                log.x = -log.width - 50;
            } else if (log.speed < 0 && log.x < -log.width - 50) {
                log.x = this.canvas.width + 50;
            }
        }
    }
    
    checkCollisions() {
        this.onLog = false;
        this.currentLogSpeed = 0;
        
        // Check if frog is in water lanes
        const isInWater = this.logLanes.includes(this.lanes - this.frog.lane - 1);
        
        if (isInWater) {
            // Check if frog is on a log
            for (let log of this.logs) {
                if (this.collision(this.frog, log)) {
                    this.onLog = true;
                    this.currentLogSpeed = log.speed;
                    break;
                }
            }
            
            // If in water and not on log, frog dies
            if (!this.onLog) {
                this.frogDied();
                return;
            }
        }
        
        // Check car collisions
        for (let car of this.cars) {
            if (this.collision(this.frog, car)) {
                this.frogDied();
                return;
            }
        }
    }
    
    collision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    frogDied() {
        this.lives--;
        if (this.lives <= 0) {
            this.gameOver();
        } else {
            this.resetFrog();
        }
    }
    
    resetFrog() {
        this.frog.x = this.canvas.width / 2 - 15;
        this.frog.y = this.canvas.height - this.laneHeight;
        this.frog.lane = this.lanes - 1;
        this.onLog = false;
        this.currentLogSpeed = 0;
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#228b22';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw lanes
        this.drawLanes();
        
        // Draw cars
        this.drawCars();
        
        // Draw logs
        this.drawLogs();
        
        // Draw frog
        this.drawFrog();
        
        // Draw UI
        this.drawUI();
    }
    
    drawLanes() {
        // Road lanes (gray)
        this.ctx.fillStyle = '#404040';
        for (let lane of this.carLanes) {
            const y = (this.lanes - lane - 1) * this.laneHeight;
            this.ctx.fillRect(0, y, this.canvas.width, this.laneHeight);
        }
        
        // Water lanes (blue)
        this.ctx.fillStyle = '#4169e1';
        for (let lane of this.logLanes) {
            const y = (this.lanes - lane - 1) * this.laneHeight;
            this.ctx.fillRect(0, y, this.canvas.width, this.laneHeight);
        }
        
        // Safe zone (middle)
        this.ctx.fillStyle = '#90ee90';
        const safeY = (this.lanes - 4 - 1) * this.laneHeight;
        this.ctx.fillRect(0, safeY, this.canvas.width, this.laneHeight);
        
        // Goal zone (top)
        this.ctx.fillStyle = '#ffd700';
        this.ctx.fillRect(0, 0, this.canvas.width, this.laneHeight);
        
        // Lane dividers
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        for (let i = 1; i < this.lanes; i++) {
            const y = i * this.laneHeight;
            this.ctx.beginPath();
            this.ctx.setLineDash([10, 10]);
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
        this.ctx.setLineDash([]);
    }
    
    drawCars() {
        for (let car of this.cars) {
            this.ctx.fillStyle = car.color;
            this.ctx.fillRect(car.x, car.y, car.width, car.height);
            
            // Car details
            this.ctx.fillStyle = '#000000';
            this.ctx.fillRect(car.x + 5, car.y + 5, car.width - 10, car.height - 10);
            
            // Headlights/taillights
            this.ctx.fillStyle = '#ffffff';
            if (car.speed > 0) {
                this.ctx.fillRect(car.x + car.width - 5, car.y + 5, 3, 8);
                this.ctx.fillRect(car.x + car.width - 5, car.y + car.height - 13, 3, 8);
            } else {
                this.ctx.fillRect(car.x + 2, car.y + 5, 3, 8);
                this.ctx.fillRect(car.x + 2, car.y + car.height - 13, 3, 8);
            }
        }
    }
    
    drawLogs() {
        for (let log of this.logs) {
            this.ctx.fillStyle = log.color;
            this.ctx.fillRect(log.x, log.y, log.width, log.height);
            
            // Log texture
            this.ctx.strokeStyle = '#654321';
            this.ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
                const lineY = log.y + (i + 1) * (log.height / 4);
                this.ctx.beginPath();
                this.ctx.moveTo(log.x, lineY);
                this.ctx.lineTo(log.x + log.width, lineY);
                this.ctx.stroke();
            }
        }
    }
    
    drawFrog() {
        this.ctx.fillStyle = '#00ff00';
        this.ctx.fillRect(this.frog.x, this.frog.y, this.frog.width, this.frog.height);
        
        // Frog details
        this.ctx.fillStyle = '#008000';
        this.ctx.fillRect(this.frog.x + 5, this.frog.y + 5, this.frog.width - 10, this.frog.height - 10);
        
        // Eyes
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(this.frog.x + 8, this.frog.y + 8, 4, 0, Math.PI * 2);
        this.ctx.arc(this.frog.x + 22, this.frog.y + 8, 4, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#000000';
        this.ctx.beginPath();
        this.ctx.arc(this.frog.x + 8, this.frog.y + 8, 2, 0, Math.PI * 2);
        this.ctx.arc(this.frog.x + 22, this.frog.y + 8, 2, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawUI() {
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '16px Poppins';
        this.ctx.fillText(`Vies: ${this.lives}`, 8, 20);
        this.ctx.fillText(`Temps: ${Math.ceil(this.timeLeft)}s`, this.canvas.width - 100, 20);
        
        if (this.onLog) {
            this.ctx.fillStyle = '#ffff00';
            this.ctx.fillText('Sur un tronc!', this.canvas.width / 2 - 50, 20);
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        
        if (typeof saveScore === 'function') {
            saveScore('frogger', this.score);
        }
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 24px Poppins';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('Game Over!', this.canvas.width / 2, this.canvas.height / 2 - 40);
        
        this.ctx.font = '18px Poppins';
        this.ctx.fillStyle = '#00ff00';
        this.ctx.fillText(`Score: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2);
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillText('Cliquez pour recommencer', this.canvas.width / 2, this.canvas.height / 2 + 40);
        
        this.restartHandler = () => this.restart();
        addGameEventListener(this.canvas, 'click', this.restartHandler);
    }
    
    togglePause() {
        this.isPaused = !this.isPaused;
        if (!this.isPaused && this.gameRunning) {
            this.startTime += Date.now() - this.pauseTime;
            this.gameLoop();
        } else {
            this.pauseTime = Date.now();
        }
    }
    
    restart() {
        this.score = 0;
        this.lives = 3;
        this.timeLeft = 60;
        this.isPaused = false;
        this.gameRunning = false;
        this.onLog = false;
        this.currentLogSpeed = 0;
        
        this.resetFrog();
        this.initObstacles();
        updateScore(this.score);
        this.start();
    }
}

function initFroggerGame() {
    froggerGame = new FroggerGame(gameCanvas, gameContext);
    froggerGame.start();
    updateScore(0);
    return froggerGame;
}
