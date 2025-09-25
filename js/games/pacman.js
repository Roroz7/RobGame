// Pac-Man Game Implementation
let pacmanGame = null;

class PacManGame {
    constructor(canvas, context) {
        this.canvas = canvas;
        this.ctx = context;
        
        // Game grid
        this.gridSize = 20;
        this.cols = Math.floor(this.canvas.width / this.gridSize);
        this.rows = Math.floor(this.canvas.height / this.gridSize);
        
        // Player
        this.pacman = {
            x: 1,
            y: 1,
            direction: 'right',
            nextDirection: 'right',
            mouth: 0
        };
        
        // Ghosts
        this.ghosts = [
            { x: 10, y: 8, direction: 'up', color: '#ff0000', name: 'blinky' },
            { x: 11, y: 8, direction: 'down', color: '#ffb8ff', name: 'pinky' },
            { x: 12, y: 8, direction: 'left', color: '#00ffff', name: 'inky' },
            { x: 13, y: 8, direction: 'right', color: '#ffb852', name: 'clyde' }
        ];
        
        this.maze = [];
        this.dots = [];
        this.powerPellets = [];
        this.powerMode = false;
        this.powerModeTimer = 0;
        
        this.score = 0;
        this.lives = 3;
        this.gameRunning = false;
        this.isPaused = false;
        
        this.initMaze();
        this.setupControls();
    }
    
    initMaze() {
        // Simple maze layout (1 = wall, 0 = empty, 2 = dot, 3 = power pellet)
        const mazeLayout = [
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
            [1,2,2,2,2,2,2,2,2,1,1,2,2,2,2,2,2,2,2,1],
            [1,3,1,1,2,1,1,1,2,1,1,2,1,1,1,2,1,1,3,1],
            [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
            [1,2,1,1,2,1,2,1,1,1,1,1,1,2,1,2,1,1,2,1],
            [1,2,2,2,2,1,2,2,2,1,1,2,2,2,1,2,2,2,2,1],
            [1,1,1,1,2,1,1,1,0,1,1,0,1,1,1,2,1,1,1,1],
            [1,1,1,1,2,1,0,0,0,0,0,0,0,0,1,2,1,1,1,1],
            [1,1,1,1,2,1,0,1,0,0,0,0,1,0,1,2,1,1,1,1],
            [0,0,0,0,2,0,0,1,0,0,0,0,1,0,0,2,0,0,0,0],
            [1,1,1,1,2,1,0,1,1,1,1,1,1,0,1,2,1,1,1,1],
            [1,1,1,1,2,1,0,0,0,0,0,0,0,0,1,2,1,1,1,1],
            [1,1,1,1,2,1,1,1,0,1,1,0,1,1,1,2,1,1,1,1],
            [1,2,2,2,2,2,2,2,2,1,1,2,2,2,2,2,2,2,2,1],
            [1,2,1,1,2,1,1,1,2,1,1,2,1,1,1,2,1,1,2,1],
            [1,3,2,1,2,2,2,2,2,2,2,2,2,2,2,2,1,2,3,1],
            [1,1,2,1,2,1,2,1,1,1,1,1,1,2,1,2,1,2,1,1],
            [1,2,2,2,2,1,2,2,2,1,1,2,2,2,1,2,2,2,2,1],
            [1,2,1,1,1,1,1,1,2,1,1,2,1,1,1,1,1,1,2,1],
            [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
        ];
        
        this.maze = [];
        this.dots = [];
        this.powerPellets = [];
        
        for (let row = 0; row < Math.min(mazeLayout.length, this.rows); row++) {
            this.maze[row] = [];
            for (let col = 0; col < Math.min(mazeLayout[row].length, this.cols); col++) {
                this.maze[row][col] = mazeLayout[row][col];
                
                if (mazeLayout[row][col] === 2) {
                    this.dots.push({ x: col, y: row });
                } else if (mazeLayout[row][col] === 3) {
                    this.powerPellets.push({ x: col, y: row });
                }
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
                    this.pacman.nextDirection = 'up';
                    break;
                case 'ArrowDown':
                case 's':
                case 'S':
                    this.pacman.nextDirection = 'down';
                    break;
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    this.pacman.nextDirection = 'left';
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    this.pacman.nextDirection = 'right';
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
                this.pacman.nextDirection = deltaX > 0 ? 'right' : 'left';
            } else {
                this.pacman.nextDirection = deltaY > 0 ? 'down' : 'up';
            }
        };
        
        addGameEventListener(this.canvas, 'touchstart', this.touchStartHandler);
        addGameEventListener(this.canvas, 'touchend', this.touchEndHandler);
    }
    
    start() {
        this.gameRunning = true;
        this.gameLoop();
    }
    
    gameLoop() {
        if (!this.gameRunning || this.isPaused) return;
        
        this.update();
        this.draw();
        
        setTimeout(() => {
            if (this.gameRunning && !this.isPaused) {
                this.gameLoop();
            }
        }, 150);
    }
    
    update() {
        // Update power mode timer
        if (this.powerMode) {
            this.powerModeTimer--;
            if (this.powerModeTimer <= 0) {
                this.powerMode = false;
            }
        }
        
        // Move Pac-Man
        this.movePacman();
        
        // Move ghosts
        this.moveGhosts();
        
        // Check collisions
        this.checkCollisions();
        
        // Check win condition
        if (this.dots.length === 0 && this.powerPellets.length === 0) {
            this.levelComplete();
        }
        
        // Update mouth animation
        this.pacman.mouth = (this.pacman.mouth + 1) % 20;
        
        updateScore(this.score);
    }
    
    movePacman() {
        const newPos = this.getNewPosition(this.pacman, this.pacman.nextDirection);
        
        if (this.canMove(newPos.x, newPos.y)) {
            this.pacman.direction = this.pacman.nextDirection;
        }
        
        const currentPos = this.getNewPosition(this.pacman, this.pacman.direction);
        if (this.canMove(currentPos.x, currentPos.y)) {
            this.pacman.x = currentPos.x;
            this.pacman.y = currentPos.y;
            
            // Tunnel effect
            if (this.pacman.x < 0) this.pacman.x = this.cols - 1;
            if (this.pacman.x >= this.cols) this.pacman.x = 0;
            
            // Collect dots
            this.collectDot();
        }
    }
    
    moveGhosts() {
        for (let ghost of this.ghosts) {
            const directions = ['up', 'down', 'left', 'right'];
            let validDirections = [];
            
            for (let dir of directions) {
                const newPos = this.getNewPosition(ghost, dir);
                if (this.canMove(newPos.x, newPos.y) && dir !== this.getOppositeDirection(ghost.direction)) {
                    validDirections.push(dir);
                }
            }
            
            if (validDirections.length > 0) {
                if (validDirections.length === 1 || Math.random() < 0.1) {
                    ghost.direction = validDirections[Math.floor(Math.random() * validDirections.length)];
                }
            }
            
            const newPos = this.getNewPosition(ghost, ghost.direction);
            if (this.canMove(newPos.x, newPos.y)) {
                ghost.x = newPos.x;
                ghost.y = newPos.y;
                
                // Tunnel effect for ghosts
                if (ghost.x < 0) ghost.x = this.cols - 1;
                if (ghost.x >= this.cols) ghost.x = 0;
            }
        }
    }
    
    getNewPosition(entity, direction) {
        let newX = entity.x;
        let newY = entity.y;
        
        switch(direction) {
            case 'up': newY--; break;
            case 'down': newY++; break;
            case 'left': newX--; break;
            case 'right': newX++; break;
        }
        
        return { x: newX, y: newY };
    }
    
    getOppositeDirection(direction) {
        const opposites = {
            'up': 'down',
            'down': 'up',
            'left': 'right',
            'right': 'left'
        };
        return opposites[direction];
    }
    
    canMove(x, y) {
        if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) {
            return x < 0 || x >= this.cols; // Allow horizontal tunneling
        }
        return this.maze[y] && this.maze[y][x] !== 1;
    }
    
    collectDot() {
        // Check for regular dots
        for (let i = this.dots.length - 1; i >= 0; i--) {
            const dot = this.dots[i];
            if (dot.x === this.pacman.x && dot.y === this.pacman.y) {
                this.dots.splice(i, 1);
                this.score += 10;
                break;
            }
        }
        
        // Check for power pellets
        for (let i = this.powerPellets.length - 1; i >= 0; i--) {
            const pellet = this.powerPellets[i];
            if (pellet.x === this.pacman.x && pellet.y === this.pacman.y) {
                this.powerPellets.splice(i, 1);
                this.score += 50;
                this.powerMode = true;
                this.powerModeTimer = 100; // About 15 seconds
                break;
            }
        }
    }
    
    checkCollisions() {
        for (let ghost of this.ghosts) {
            if (ghost.x === this.pacman.x && ghost.y === this.pacman.y) {
                if (this.powerMode) {
                    // Eat ghost
                    this.score += 200;
                    // Reset ghost position
                    ghost.x = 10 + this.ghosts.indexOf(ghost);
                    ghost.y = 8;
                } else {
                    // Pac-Man dies
                    this.lives--;
                    if (this.lives <= 0) {
                        this.gameOver();
                        return;
                    } else {
                        this.resetPositions();
                    }
                }
            }
        }
    }
    
    resetPositions() {
        this.pacman.x = 1;
        this.pacman.y = 1;
        this.pacman.direction = 'right';
        this.pacman.nextDirection = 'right';
        
        this.ghosts.forEach((ghost, index) => {
            ghost.x = 10 + index;
            ghost.y = 8;
            ghost.direction = ['up', 'down', 'left', 'right'][index];
        });
        
        this.powerMode = false;
        this.powerModeTimer = 0;
    }
    
    levelComplete() {
        this.score += 1000;
        this.initMaze();
        this.resetPositions();
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw maze
        this.drawMaze();
        
        // Draw dots and power pellets
        this.drawCollectibles();
        
        // Draw Pac-Man
        this.drawPacman();
        
        // Draw ghosts
        this.drawGhosts();
        
        // Draw UI
        this.drawUI();
    }
    
    drawMaze() {
        this.ctx.fillStyle = '#0000ff';
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.maze[row] && this.maze[row][col] === 1) {
                    this.ctx.fillRect(
                        col * this.gridSize,
                        row * this.gridSize,
                        this.gridSize,
                        this.gridSize
                    );
                }
            }
        }
    }
    
    drawCollectibles() {
        // Draw dots
        this.ctx.fillStyle = '#ffff00';
        for (let dot of this.dots) {
            this.ctx.beginPath();
            this.ctx.arc(
                dot.x * this.gridSize + this.gridSize / 2,
                dot.y * this.gridSize + this.gridSize / 2,
                2,
                0,
                Math.PI * 2
            );
            this.ctx.fill();
        }
        
        // Draw power pellets
        this.ctx.fillStyle = '#ffff00';
        for (let pellet of this.powerPellets) {
            this.ctx.beginPath();
            this.ctx.arc(
                pellet.x * this.gridSize + this.gridSize / 2,
                pellet.y * this.gridSize + this.gridSize / 2,
                6,
                0,
                Math.PI * 2
            );
            this.ctx.fill();
        }
    }
    
    drawPacman() {
        const centerX = this.pacman.x * this.gridSize + this.gridSize / 2;
        const centerY = this.pacman.y * this.gridSize + this.gridSize / 2;
        const radius = this.gridSize / 2 - 2;
        
        this.ctx.fillStyle = '#ffff00';
        this.ctx.beginPath();
        
        let startAngle = 0;
        let endAngle = Math.PI * 2;
        
        if (this.pacman.mouth < 10) {
            const mouthSize = 0.7;
            switch(this.pacman.direction) {
                case 'right':
                    startAngle = mouthSize;
                    endAngle = Math.PI * 2 - mouthSize;
                    break;
                case 'left':
                    startAngle = Math.PI + mouthSize;
                    endAngle = Math.PI - mouthSize;
                    break;
                case 'up':
                    startAngle = Math.PI / 2 + mouthSize;
                    endAngle = Math.PI / 2 - mouthSize;
                    break;
                case 'down':
                    startAngle = -Math.PI / 2 + mouthSize;
                    endAngle = -Math.PI / 2 - mouthSize;
                    break;
            }
        }
        
        this.ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        this.ctx.lineTo(centerX, centerY);
        this.ctx.fill();
    }
    
    drawGhosts() {
        for (let ghost of this.ghosts) {
            const centerX = ghost.x * this.gridSize + this.gridSize / 2;
            const centerY = ghost.y * this.gridSize + this.gridSize / 2;
            const radius = this.gridSize / 2 - 2;
            
            this.ctx.fillStyle = this.powerMode ? '#0000ff' : ghost.color;
            
            // Ghost body
            this.ctx.beginPath();
            this.ctx.arc(centerX, centerY - radius / 2, radius, Math.PI, 0);
            this.ctx.lineTo(centerX + radius, centerY + radius / 2);
            this.ctx.lineTo(centerX + radius / 2, centerY + radius);
            this.ctx.lineTo(centerX, centerY + radius / 2);
            this.ctx.lineTo(centerX - radius / 2, centerY + radius);
            this.ctx.lineTo(centerX - radius, centerY + radius / 2);
            this.ctx.closePath();
            this.ctx.fill();
            
            // Ghost eyes
            this.ctx.fillStyle = '#ffffff';
            this.ctx.fillRect(centerX - radius / 2, centerY - radius / 2, radius / 3, radius / 3);
            this.ctx.fillRect(centerX + radius / 6, centerY - radius / 2, radius / 3, radius / 3);
            
            this.ctx.fillStyle = '#000000';
            this.ctx.fillRect(centerX - radius / 3, centerY - radius / 3, radius / 6, radius / 6);
            this.ctx.fillRect(centerX + radius / 4, centerY - radius / 3, radius / 6, radius / 6);
        }
    }
    
    drawUI() {
        this.ctx.fillStyle = '#ffff00';
        this.ctx.font = '16px Poppins';
        this.ctx.fillText(`Vies: ${this.lives}`, 8, 20);
        
        if (this.powerMode) {
            this.ctx.fillStyle = '#ff0000';
            this.ctx.fillText('POWER MODE!', this.canvas.width - 120, 20);
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        
        if (typeof saveScore === 'function') {
            saveScore('pacman', this.score);
        }
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#ffff00';
        this.ctx.font = 'bold 24px Poppins';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('Game Over!', this.canvas.width / 2, this.canvas.height / 2 - 40);
        
        this.ctx.font = '18px Poppins';
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillText(`Score: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2);
        this.ctx.fillText('Cliquez pour recommencer', this.canvas.width / 2, this.canvas.height / 2 + 40);
        
        this.restartHandler = () => this.restart();
        addGameEventListener(this.canvas, 'click', this.restartHandler);
    }
    
    togglePause() {
        this.isPaused = !this.isPaused;
        if (!this.isPaused && this.gameRunning) {
            this.gameLoop();
        }
    }
    
    restart() {
        this.score = 0;
        this.lives = 3;
        this.powerMode = false;
        this.powerModeTimer = 0;
        this.isPaused = false;
        this.gameRunning = false;
        
        this.initMaze();
        this.resetPositions();
        updateScore(this.score);
        this.start();
    }
}

function initPacManGame() {
    pacmanGame = new PacManGame(gameCanvas, gameContext);
    pacmanGame.start();
    updateScore(0);
    return pacmanGame;
}
