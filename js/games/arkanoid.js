// Arkanoid Game Implementation (Enhanced Breakout)
let arkanoidGame = null;

class ArkanoidGame {
    constructor(canvas, context) {
        this.canvas = canvas;
        this.ctx = context;
        
        // Paddle
        this.paddle = {
            x: (this.canvas.width - 100) / 2,
            y: this.canvas.height - 30,
            width: 100,
            height: 12,
            speed: 8
        };
        
        // Ball
        this.ball = {
            x: this.canvas.width / 2,
            y: this.canvas.height - 50,
            radius: 8,
            velocityX: 4,
            velocityY: -4,
            stuck: true
        };
        
        // Bricks
        this.bricks = [];
        this.brickRows = 8;
        this.brickCols = 12;
        this.brickWidth = 50;
        this.brickHeight = 20;
        this.brickPadding = 5;
        this.brickOffsetTop = 60;
        this.brickOffsetLeft = 35;
        
        // Power-ups
        this.powerUps = [];
        this.activePowerUps = {
            multiball: 0,
            largePaddle: 0,
            slowBall: 0,
            fastBall: 0,
            stickyPaddle: 0
        };
        
        // Additional balls for multiball
        this.balls = [];
        
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.gameRunning = false;
        this.isPaused = false;
        
        // Controls
        this.keys = {};
        this.setupControls();
        this.initBricks();
    }
    
    setupControls() {
        this.keyDownHandler = (e) => {
            this.keys[e.key] = true;
            
            if (e.key === ' ' || e.key === 'Spacebar') {
                e.preventDefault();
                if (this.gameRunning && !this.isPaused && this.ball.stuck) {
                    this.launchBall();
                }
            }
        };
        
        this.keyUpHandler = (e) => {
            this.keys[e.key] = false;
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
            
            const rect = this.canvas.getBoundingClientRect();
            const touchX = e.touches[0].clientX - rect.left;
            
            this.paddle.x = touchX - this.paddle.width / 2;
            if (this.paddle.x < 0) this.paddle.x = 0;
            if (this.paddle.x + this.paddle.width > this.canvas.width) {
                this.paddle.x = this.canvas.width - this.paddle.width;
            }
        };
        
        this.touchEndHandler = (e) => {
            e.preventDefault();
            if (this.gameRunning && !this.isPaused && this.ball.stuck) {
                this.launchBall();
            }
        };
        
        addGameEventListener(this.canvas, 'touchstart', this.touchStartHandler);
        addGameEventListener(this.canvas, 'touchmove', this.touchMoveHandler);
        addGameEventListener(this.canvas, 'touchend', this.touchEndHandler);
    }
    
    initBricks() {
        this.bricks = [];
        
        for (let row = 0; row < this.brickRows; row++) {
            for (let col = 0; col < this.brickCols; col++) {
                const brickX = col * (this.brickWidth + this.brickPadding) + this.brickOffsetLeft;
                const brickY = row * (this.brickHeight + this.brickPadding) + this.brickOffsetTop;
                
                // Different brick types based on row
                let type = 'normal';
                let hits = 1;
                let color = this.getBrickColor(row);
                
                if (row < 2) {
                    type = 'hard';
                    hits = 2;
                } else if (row === 2 || row === 3) {
                    if (Math.random() < 0.1) {
                        type = 'powerup';
                    }
                }
                
                this.bricks.push({
                    x: brickX,
                    y: brickY,
                    width: this.brickWidth,
                    height: this.brickHeight,
                    type: type,
                    hits: hits,
                    maxHits: hits,
                    color: color,
                    visible: true
                });
            }
        }
    }
    
    getBrickColor(row) {
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', '#ff9ff3', '#54a0ff', '#5f27cd'];
        return colors[row % colors.length];
    }
    
    launchBall() {
        this.ball.stuck = false;
        this.ball.velocityX = (Math.random() - 0.5) * 6;
        this.ball.velocityY = -Math.abs(this.ball.velocityY);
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
        // Update power-ups timers
        this.updatePowerUps();
        
        // Move paddle
        this.updatePaddle();
        
        // Update main ball
        this.updateBall(this.ball);
        
        // Update additional balls
        for (let i = this.balls.length - 1; i >= 0; i--) {
            this.updateBall(this.balls[i]);
            
            // Remove balls that fell off screen
            if (this.balls[i].y > this.canvas.height + 50) {
                this.balls.splice(i, 1);
            }
        }
        
        // Update falling power-ups
        this.updateFallingPowerUps();
        
        // Check if main ball fell
        if (this.ball.y > this.canvas.height + 50) {
            if (this.balls.length > 0) {
                // Transfer one of the additional balls to main ball
                this.ball = this.balls.pop();
            } else {
                this.loseLife();
            }
        }
        
        // Check win condition
        const activeBricks = this.bricks.filter(brick => brick.visible && brick.type !== 'indestructible');
        if (activeBricks.length === 0) {
            this.nextLevel();
        }
        
        updateScore(this.score);
    }
    
    updatePowerUps() {
        for (let powerUp in this.activePowerUps) {
            if (this.activePowerUps[powerUp] > 0) {
                this.activePowerUps[powerUp]--;
                
                if (this.activePowerUps[powerUp] === 0) {
                    this.deactivatePowerUp(powerUp);
                }
            }
        }
    }
    
    updatePaddle() {
        if ((this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) && this.paddle.x > 0) {
            this.paddle.x -= this.paddle.speed;
        }
        if ((this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) && 
            this.paddle.x < this.canvas.width - this.paddle.width) {
            this.paddle.x += this.paddle.speed;
        }
        
        // Keep ball with paddle when stuck
        if (this.ball.stuck) {
            this.ball.x = this.paddle.x + this.paddle.width / 2;
        }
    }
    
    updateBall(ball) {
        if (ball.stuck) return;
        
        ball.x += ball.velocityX;
        ball.y += ball.velocityY;
        
        // Wall collisions
        if (ball.x <= ball.radius || ball.x >= this.canvas.width - ball.radius) {
            ball.velocityX = -ball.velocityX;
        }
        if (ball.y <= ball.radius) {
            ball.velocityY = -ball.velocityY;
        }
        
        // Paddle collision
        if (ball.y + ball.radius >= this.paddle.y && 
            ball.y - ball.radius <= this.paddle.y + this.paddle.height &&
            ball.x >= this.paddle.x && 
            ball.x <= this.paddle.x + this.paddle.width) {
            
            if (this.activePowerUps.stickyPaddle > 0) {
                ball.stuck = true;
                ball.velocityY = -Math.abs(ball.velocityY);
            } else {
                // Calculate bounce angle based on hit position
                const hitPos = (ball.x - this.paddle.x) / this.paddle.width;
                const bounceAngle = (hitPos - 0.5) * Math.PI / 3; // Max 60 degrees
                
                const speed = Math.sqrt(ball.velocityX ** 2 + ball.velocityY ** 2);
                ball.velocityX = Math.sin(bounceAngle) * speed;
                ball.velocityY = -Math.cos(bounceAngle) * speed;
            }
        }
        
        // Brick collisions
        this.checkBrickCollisions(ball);
    }
    
    checkBrickCollisions(ball) {
        for (let brick of this.bricks) {
            if (!brick.visible) continue;
            
            if (ball.x + ball.radius >= brick.x && 
                ball.x - ball.radius <= brick.x + brick.width &&
                ball.y + ball.radius >= brick.y && 
                ball.y - ball.radius <= brick.y + brick.height) {
                
                // Determine collision side
                const overlapLeft = (ball.x + ball.radius) - brick.x;
                const overlapRight = (brick.x + brick.width) - (ball.x - ball.radius);
                const overlapTop = (ball.y + ball.radius) - brick.y;
                const overlapBottom = (brick.y + brick.height) - (ball.y - ball.radius);
                
                const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
                
                if (minOverlap === overlapLeft || minOverlap === overlapRight) {
                    ball.velocityX = -ball.velocityX;
                } else {
                    ball.velocityY = -ball.velocityY;
                }
                
                this.hitBrick(brick);
                break;
            }
        }
    }
    
    hitBrick(brick) {
        brick.hits--;
        
        if (brick.hits <= 0) {
            brick.visible = false;
            
            // Score based on brick type
            let points = 10;
            if (brick.type === 'hard') points = 20;
            if (brick.type === 'powerup') points = 50;
            
            this.score += points;
            
            // Spawn power-up
            if (brick.type === 'powerup' || Math.random() < 0.05) {
                this.spawnPowerUp(brick.x + brick.width / 2, brick.y + brick.height);
            }
        }
    }
    
    spawnPowerUp(x, y) {
        const powerUpTypes = ['multiball', 'largePaddle', 'slowBall', 'fastBall', 'stickyPaddle', 'extraLife'];
        const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
        
        this.powerUps.push({
            x: x,
            y: y,
            width: 30,
            height: 15,
            type: type,
            velocityY: 2,
            color: this.getPowerUpColor(type)
        });
    }
    
    getPowerUpColor(type) {
        const colors = {
            multiball: '#ff6b6b',
            largePaddle: '#4ecdc4',
            slowBall: '#45b7d1',
            fastBall: '#feca57',
            stickyPaddle: '#ff9ff3',
            extraLife: '#00ff00'
        };
        return colors[type] || '#ffffff';
    }
    
    updateFallingPowerUps() {
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const powerUp = this.powerUps[i];
            powerUp.y += powerUp.velocityY;
            
            // Check collision with paddle
            if (powerUp.y + powerUp.height >= this.paddle.y &&
                powerUp.y <= this.paddle.y + this.paddle.height &&
                powerUp.x + powerUp.width >= this.paddle.x &&
                powerUp.x <= this.paddle.x + this.paddle.width) {
                
                this.activatePowerUp(powerUp.type);
                this.powerUps.splice(i, 1);
            } else if (powerUp.y > this.canvas.height) {
                this.powerUps.splice(i, 1);
            }
        }
    }
    
    activatePowerUp(type) {
        switch (type) {
            case 'multiball':
                for (let i = 0; i < 2; i++) {
                    this.balls.push({
                        x: this.ball.x,
                        y: this.ball.y,
                        radius: this.ball.radius,
                        velocityX: (Math.random() - 0.5) * 8,
                        velocityY: this.ball.velocityY,
                        stuck: false
                    });
                }
                break;
                
            case 'largePaddle':
                this.paddle.width = 150;
                this.activePowerUps.largePaddle = 600; // 10 seconds
                break;
                
            case 'slowBall':
                this.ball.velocityX *= 0.5;
                this.ball.velocityY *= 0.5;
                this.activePowerUps.slowBall = 600;
                break;
                
            case 'fastBall':
                this.ball.velocityX *= 1.5;
                this.ball.velocityY *= 1.5;
                this.activePowerUps.fastBall = 300;
                break;
                
            case 'stickyPaddle':
                this.activePowerUps.stickyPaddle = 600;
                break;
                
            case 'extraLife':
                this.lives++;
                break;
        }
        
        this.score += 100;
    }
    
    deactivatePowerUp(type) {
        switch (type) {
            case 'largePaddle':
                this.paddle.width = 100;
                break;
                
            case 'slowBall':
                this.ball.velocityX *= 2;
                this.ball.velocityY *= 2;
                break;
                
            case 'fastBall':
                this.ball.velocityX /= 1.5;
                this.ball.velocityY /= 1.5;
                break;
        }
    }
    
    loseLife() {
        this.lives--;
        
        if (this.lives <= 0) {
            this.gameOver();
        } else {
            this.resetBall();
        }
    }
    
    resetBall() {
        this.ball.x = this.canvas.width / 2;
        this.ball.y = this.canvas.height - 50;
        this.ball.velocityX = 4;
        this.ball.velocityY = -4;
        this.ball.stuck = true;
        this.balls = [];
        
        this.paddle.x = (this.canvas.width - this.paddle.width) / 2;
    }
    
    nextLevel() {
        this.level++;
        this.score += 1000;
        
        // Reset power-ups
        for (let powerUp in this.activePowerUps) {
            this.activePowerUps[powerUp] = 0;
        }
        this.deactivatePowerUp('largePaddle');
        this.deactivatePowerUp('slowBall');
        this.deactivatePowerUp('fastBall');
        
        this.initBricks();
        this.resetBall();
        this.powerUps = [];
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#0f172a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw bricks
        this.drawBricks();
        
        // Draw paddle
        this.drawPaddle();
        
        // Draw balls
        this.drawBall(this.ball);
        for (let ball of this.balls) {
            this.drawBall(ball);
        }
        
        // Draw power-ups
        this.drawPowerUps();
        
        // Draw UI
        this.drawUI();
    }
    
    drawBricks() {
        for (let brick of this.bricks) {
            if (!brick.visible) continue;
            
            // Brick color based on hits remaining
            let alpha = brick.hits / brick.maxHits;
            this.ctx.fillStyle = brick.color;
            this.ctx.globalAlpha = alpha;
            
            this.ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
            
            // Brick border
            this.ctx.globalAlpha = 1;
            this.ctx.strokeStyle = '#1e293b';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(brick.x, brick.y, brick.width, brick.height);
            
            // Power-up indicator
            if (brick.type === 'powerup') {
                this.ctx.fillStyle = '#ffffff';
                this.ctx.font = '12px Poppins';
                this.ctx.textAlign = 'center';
                this.ctx.fillText('P', brick.x + brick.width / 2, brick.y + brick.height / 2 + 4);
            }
        }
    }
    
    drawPaddle() {
        // Paddle glow effect for power-ups
        if (this.activePowerUps.largePaddle > 0) {
            this.ctx.shadowColor = '#4ecdc4';
            this.ctx.shadowBlur = 10;
        } else if (this.activePowerUps.stickyPaddle > 0) {
            this.ctx.shadowColor = '#ff9ff3';
            this.ctx.shadowBlur = 10;
        }
        
        this.ctx.fillStyle = '#6366f1';
        this.ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height);
        
        // Reset shadow
        this.ctx.shadowBlur = 0;
        
        // Paddle highlight
        this.ctx.fillStyle = '#8b5cf6';
        this.ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, 3);
    }
    
    drawBall(ball) {
        // Ball glow effect for power-ups
        if (this.activePowerUps.slowBall > 0) {
            this.ctx.shadowColor = '#45b7d1';
            this.ctx.shadowBlur = 8;
        } else if (this.activePowerUps.fastBall > 0) {
            this.ctx.shadowColor = '#feca57';
            this.ctx.shadowBlur = 8;
        }
        
        this.ctx.fillStyle = '#f59e0b';
        this.ctx.beginPath();
        this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Reset shadow
        this.ctx.shadowBlur = 0;
    }
    
    drawPowerUps() {
        for (let powerUp of this.powerUps) {
            this.ctx.fillStyle = powerUp.color;
            this.ctx.fillRect(powerUp.x, powerUp.y, powerUp.width, powerUp.height);
            
            // Power-up label
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = '10px Poppins';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(powerUp.type[0].toUpperCase(), 
                            powerUp.x + powerUp.width / 2, 
                            powerUp.y + powerUp.height / 2 + 3);
        }
    }
    
    drawUI() {
        this.ctx.fillStyle = '#f8fafc';
        this.ctx.font = '16px Poppins';
        this.ctx.textAlign = 'left';
        
        this.ctx.fillText(`Vies: ${this.lives}`, 8, 20);
        this.ctx.fillText(`Niveau: ${this.level}`, 8, 40);
        
        // Active power-ups indicator
        let powerUpY = 60;
        for (let powerUp in this.activePowerUps) {
            if (this.activePowerUps[powerUp] > 0) {
                this.ctx.fillStyle = this.getPowerUpColor(powerUp);
                this.ctx.fillText(`${powerUp}: ${Math.ceil(this.activePowerUps[powerUp] / 60)}s`, 8, powerUpY);
                powerUpY += 20;
            }
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        
        if (typeof saveScore === 'function') {
            saveScore('arkanoid', this.score);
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
        this.ctx.fillText(`Niveau atteint: ${this.level}`, this.canvas.width / 2, this.canvas.height / 2 + 25);
        this.ctx.fillText('Cliquez pour recommencer', this.canvas.width / 2, this.canvas.height / 2 + 50);
        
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
        this.paddle.x = (this.canvas.width - 100) / 2;
        this.paddle.width = 100;
        
        this.ball.x = this.canvas.width / 2;
        this.ball.y = this.canvas.height - 50;
        this.ball.velocityX = 4;
        this.ball.velocityY = -4;
        this.ball.stuck = true;
        
        this.balls = [];
        this.powerUps = [];
        this.activePowerUps = {
            multiball: 0,
            largePaddle: 0,
            slowBall: 0,
            fastBall: 0,
            stickyPaddle: 0
        };
        
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.isPaused = false;
        this.gameRunning = false;
        this.keys = {};
        
        this.initBricks();
        updateScore(this.score);
        this.start();
    }
}

function initArkanoidGame() {
    arkanoidGame = new ArkanoidGame(gameCanvas, gameContext);
    arkanoidGame.start();
    updateScore(0);
    return arkanoidGame;
}
