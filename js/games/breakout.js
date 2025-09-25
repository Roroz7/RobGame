// Breakout Game Implementation
let breakoutGame = null;

class BreakoutGame {
    constructor(canvas, context) {
        this.canvas = canvas;
        this.ctx = context;
        
        // Paddle
        this.paddleWidth = 80;
        this.paddleHeight = 10;
        this.paddleX = (this.canvas.width - this.paddleWidth) / 2;
        this.paddleSpeed = 7;
        
        // Ball
        this.ballRadius = 8;
        this.ballX = this.canvas.width / 2;
        this.ballY = this.canvas.height - 30;
        this.ballDX = 3;
        this.ballDY = -3;
        
        // Bricks
        this.brickRowCount = 5;
        this.brickColumnCount = 8;
        this.brickWidth = 65;
        this.brickHeight = 20;
        this.brickPadding = 10;
        this.brickOffsetTop = 60;
        this.brickOffsetLeft = 30;
        
        this.bricks = [];
        this.initBricks();
        
        this.score = 0;
        this.lives = 3;
        this.gameRunning = false;
        this.isPaused = false;
        
        // Controls
        this.rightPressed = false;
        this.leftPressed = false;
        
        this.setupControls();
    }
    
    initBricks() {
        for (let c = 0; c < this.brickColumnCount; c++) {
            this.bricks[c] = [];
            for (let r = 0; r < this.brickRowCount; r++) {
                this.bricks[c][r] = { 
                    x: 0, 
                    y: 0, 
                    status: 1,
                    color: this.getBrickColor(r)
                };
            }
        }
    }
    
    getBrickColor(row) {
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57'];
        return colors[row % colors.length];
    }
    
    setupControls() {
        this.keyDownHandler = (e) => {
            if (!this.gameRunning || this.isPaused) return;
            
            if (e.key === 'Right' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
                this.rightPressed = true;
            } else if (e.key === 'Left' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
                this.leftPressed = true;
            }
        };
        
        this.keyUpHandler = (e) => {
            if (e.key === 'Right' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
                this.rightPressed = false;
            } else if (e.key === 'Left' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
                this.leftPressed = false;
            }
        };
        
        addGameEventListener(document, 'keydown', this.keyDownHandler);
        addGameEventListener(document, 'keyup', this.keyUpHandler);
        
        // Touch controls
        this.touchStartX = 0;
        this.touchStartHandler = (e) => {
            e.preventDefault();
            this.touchStartX = e.touches[0].clientX;
        };
        
        this.touchMoveHandler = (e) => {
            e.preventDefault();
            if (!this.gameRunning || this.isPaused) return;
            
            const touchX = e.touches[0].clientX;
            const rect = this.canvas.getBoundingClientRect();
            const relativeX = touchX - rect.left;
            
            this.paddleX = relativeX - this.paddleWidth / 2;
            if (this.paddleX < 0) this.paddleX = 0;
            if (this.paddleX + this.paddleWidth > this.canvas.width) {
                this.paddleX = this.canvas.width - this.paddleWidth;
            }
        };
        
        addGameEventListener(this.canvas, 'touchstart', this.touchStartHandler);
        addGameEventListener(this.canvas, 'touchmove', this.touchMoveHandler);
    }
    
    start() {
        this.gameRunning = true;
        this.gameLoop();
    }
    
    gameLoop() {
        if (!this.gameRunning || this.isPaused) return;
        
        this.update();
        this.draw();
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        // Move paddle
        if (this.rightPressed && this.paddleX < this.canvas.width - this.paddleWidth) {
            this.paddleX += this.paddleSpeed;
        } else if (this.leftPressed && this.paddleX > 0) {
            this.paddleX -= this.paddleSpeed;
        }
        
        // Move ball
        this.ballX += this.ballDX;
        this.ballY += this.ballDY;
        
        // Ball collision with walls
        if (this.ballX + this.ballDX > this.canvas.width - this.ballRadius || this.ballX + this.ballDX < this.ballRadius) {
            this.ballDX = -this.ballDX;
        }
        if (this.ballY + this.ballDY < this.ballRadius) {
            this.ballDY = -this.ballDY;
        } else if (this.ballY + this.ballDY > this.canvas.height - this.ballRadius) {
            // Ball hit bottom
            if (this.ballX > this.paddleX && this.ballX < this.paddleX + this.paddleWidth) {
                // Hit paddle
                const hitPos = (this.ballX - this.paddleX) / this.paddleWidth;
                this.ballDX = 8 * (hitPos - 0.5);
                this.ballDY = -Math.abs(this.ballDY);
            } else {
                // Missed paddle
                this.lives--;
                if (this.lives === 0) {
                    this.gameOver();
                    return;
                } else {
                    this.resetBall();
                }
            }
        }
        
        // Ball collision with bricks
        this.collisionDetection();
        
        updateScore(this.score);
    }
    
    collisionDetection() {
        for (let c = 0; c < this.brickColumnCount; c++) {
            for (let r = 0; r < this.brickRowCount; r++) {
                const b = this.bricks[c][r];
                if (b.status === 1) {
                    if (this.ballX > b.x && this.ballX < b.x + this.brickWidth && 
                        this.ballY > b.y && this.ballY < b.y + this.brickHeight) {
                        this.ballDY = -this.ballDY;
                        b.status = 0;
                        this.score += 10;
                        
                        // Check if all bricks destroyed
                        let allDestroyed = true;
                        for (let cc = 0; cc < this.brickColumnCount; cc++) {
                            for (let rr = 0; rr < this.brickRowCount; rr++) {
                                if (this.bricks[cc][rr].status === 1) {
                                    allDestroyed = false;
                                    break;
                                }
                            }
                            if (!allDestroyed) break;
                        }
                        
                        if (allDestroyed) {
                            this.victory();
                            return;
                        }
                    }
                }
            }
        }
    }
    
    resetBall() {
        this.ballX = this.canvas.width / 2;
        this.ballY = this.canvas.height - 30;
        this.ballDX = 3;
        this.ballDY = -3;
        this.paddleX = (this.canvas.width - this.paddleWidth) / 2;
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#0f172a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw bricks
        this.drawBricks();
        
        // Draw ball
        this.ctx.beginPath();
        this.ctx.arc(this.ballX, this.ballY, this.ballRadius, 0, Math.PI * 2);
        this.ctx.fillStyle = '#f59e0b';
        this.ctx.fill();
        this.ctx.closePath();
        
        // Draw paddle
        this.ctx.fillStyle = '#6366f1';
        this.ctx.fillRect(this.paddleX, this.canvas.height - this.paddleHeight - 10, this.paddleWidth, this.paddleHeight);
        
        // Draw lives
        this.ctx.fillStyle = '#f8fafc';
        this.ctx.font = '16px Poppins';
        this.ctx.fillText(`Vies: ${this.lives}`, 8, 20);
    }
    
    drawBricks() {
        for (let c = 0; c < this.brickColumnCount; c++) {
            for (let r = 0; r < this.brickRowCount; r++) {
                if (this.bricks[c][r].status === 1) {
                    const brickX = (c * (this.brickWidth + this.brickPadding)) + this.brickOffsetLeft;
                    const brickY = (r * (this.brickHeight + this.brickPadding)) + this.brickOffsetTop;
                    this.bricks[c][r].x = brickX;
                    this.bricks[c][r].y = brickY;
                    
                    this.ctx.fillStyle = this.bricks[c][r].color;
                    this.ctx.fillRect(brickX, brickY, this.brickWidth, this.brickHeight);
                    
                    // Brick border
                    this.ctx.strokeStyle = '#1e293b';
                    this.ctx.lineWidth = 2;
                    this.ctx.strokeRect(brickX, brickY, this.brickWidth, this.brickHeight);
                }
            }
        }
    }
    
    victory() {
        this.gameRunning = false;
        
        if (typeof saveScore === 'function') {
            saveScore('breakout', this.score);
        }
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#10b981';
        this.ctx.font = 'bold 24px Poppins';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('Victoire!', this.canvas.width / 2, this.canvas.height / 2 - 40);
        
        this.ctx.font = '18px Poppins';
        this.ctx.fillStyle = '#cbd5e1';
        this.ctx.fillText(`Score: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2);
        this.ctx.fillText('Cliquez pour recommencer', this.canvas.width / 2, this.canvas.height / 2 + 40);
        
        this.restartHandler = () => this.restart();
        addGameEventListener(this.canvas, 'click', this.restartHandler);
    }
    
    gameOver() {
        this.gameRunning = false;
        
        if (typeof saveScore === 'function') {
            saveScore('breakout', this.score);
        }
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#f8fafc';
        this.ctx.font = 'bold 24px Poppins';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('Game Over!', this.canvas.width / 2, this.canvas.height / 2 - 40);
        
        this.ctx.font = '18px Poppins';
        this.ctx.fillStyle = '#cbd5e1';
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
        this.paddleX = (this.canvas.width - this.paddleWidth) / 2;
        this.ballX = this.canvas.width / 2;
        this.ballY = this.canvas.height - 30;
        this.ballDX = 3;
        this.ballDY = -3;
        this.score = 0;
        this.lives = 3;
        this.isPaused = false;
        this.gameRunning = false;
        this.rightPressed = false;
        this.leftPressed = false;
        
        this.initBricks();
        updateScore(this.score);
        this.start();
    }
}

function initBreakoutGame() {
    breakoutGame = new BreakoutGame(gameCanvas, gameContext);
    breakoutGame.start();
    updateScore(0);
    return breakoutGame;
}
