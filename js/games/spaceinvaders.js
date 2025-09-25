// Space Invaders Game Implementation
let spaceInvadersGame = null;

class SpaceInvadersGame {
    constructor(canvas, context) {
        this.canvas = canvas;
        this.ctx = context;
        
        // Player
        this.player = {
            x: this.canvas.width / 2 - 25,
            y: this.canvas.height - 60,
            width: 50,
            height: 30,
            speed: 5
        };
        
        // Bullets
        this.bullets = [];
        this.bulletSpeed = 7;
        this.lastBulletTime = 0;
        this.bulletCooldown = 200;
        
        // Invaders
        this.invaders = [];
        this.invaderBullets = [];
        this.invaderSpeed = 1;
        this.invaderDirection = 1;
        this.invaderDropDistance = 20;
        this.lastInvaderShot = 0;
        this.invaderShootCooldown = 1000;
        
        this.initInvaders();
        
        this.score = 0;
        this.lives = 3;
        this.gameRunning = false;
        this.isPaused = false;
        this.wave = 1;
        
        // Controls
        this.keys = {};
        this.setupControls();
    }
    
    initInvaders() {
        this.invaders = [];
        const rows = 5;
        const cols = 10;
        const invaderWidth = 30;
        const invaderHeight = 20;
        const spacing = 40;
        const startX = 50;
        const startY = 50;
        
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                this.invaders.push({
                    x: startX + col * spacing,
                    y: startY + row * spacing,
                    width: invaderWidth,
                    height: invaderHeight,
                    alive: true,
                    type: row < 2 ? 'fast' : row < 4 ? 'medium' : 'slow',
                    points: row < 2 ? 30 : row < 4 ? 20 : 10
                });
            }
        }
    }
    
    setupControls() {
        this.keyDownHandler = (e) => {
            this.keys[e.key] = true;
            
            if ((e.key === ' ' || e.key === 'Spacebar') && this.gameRunning && !this.isPaused) {
                e.preventDefault();
                this.shoot();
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
            
            const touchX = e.touches[0].clientX;
            const rect = this.canvas.getBoundingClientRect();
            const relativeX = touchX - rect.left;
            
            this.player.x = relativeX - this.player.width / 2;
            if (this.player.x < 0) this.player.x = 0;
            if (this.player.x + this.player.width > this.canvas.width) {
                this.player.x = this.canvas.width - this.player.width;
            }
        };
        
        this.touchEndHandler = (e) => {
            e.preventDefault();
            if (this.gameRunning && !this.isPaused) {
                this.shoot();
            }
        };
        
        addGameEventListener(this.canvas, 'touchstart', this.touchStartHandler);
        addGameEventListener(this.canvas, 'touchmove', this.touchMoveHandler);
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
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        const now = Date.now();
        
        // Move player
        if ((this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) && this.player.x > 0) {
            this.player.x -= this.player.speed;
        }
        if ((this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) && this.player.x < this.canvas.width - this.player.width) {
            this.player.x += this.player.speed;
        }
        
        // Update bullets
        this.bullets = this.bullets.filter(bullet => {
            bullet.y -= this.bulletSpeed;
            return bullet.y > 0;
        });
        
        // Update invader bullets
        this.invaderBullets = this.invaderBullets.filter(bullet => {
            bullet.y += this.bulletSpeed - 2;
            return bullet.y < this.canvas.height;
        });
        
        // Move invaders
        this.updateInvaders();
        
        // Invader shooting
        if (now - this.lastInvaderShot > this.invaderShootCooldown) {
            this.invaderShoot();
            this.lastInvaderShot = now;
        }
        
        // Collision detection
        this.checkCollisions();
        
        // Check win condition
        const aliveInvaders = this.invaders.filter(inv => inv.alive);
        if (aliveInvaders.length === 0) {
            this.nextWave();
        }
        
        updateScore(this.score);
    }
    
    updateInvaders() {
        const aliveInvaders = this.invaders.filter(inv => inv.alive);
        if (aliveInvaders.length === 0) return;
        
        let changeDirection = false;
        
        // Check if any invader hits the edge
        for (let invader of aliveInvaders) {
            if ((invader.x <= 0 && this.invaderDirection === -1) || 
                (invader.x >= this.canvas.width - invader.width && this.invaderDirection === 1)) {
                changeDirection = true;
                break;
            }
        }
        
        if (changeDirection) {
            this.invaderDirection *= -1;
            for (let invader of this.invaders) {
                if (invader.alive) {
                    invader.y += this.invaderDropDistance;
                }
            }
        } else {
            for (let invader of this.invaders) {
                if (invader.alive) {
                    invader.x += this.invaderSpeed * this.invaderDirection;
                }
            }
        }
        
        // Check if invaders reached player
        for (let invader of aliveInvaders) {
            if (invader.y + invader.height >= this.player.y) {
                this.gameOver();
                return;
            }
        }
    }
    
    shoot() {
        const now = Date.now();
        if (now - this.lastBulletTime > this.bulletCooldown) {
            this.bullets.push({
                x: this.player.x + this.player.width / 2 - 2,
                y: this.player.y,
                width: 4,
                height: 10
            });
            this.lastBulletTime = now;
        }
    }
    
    invaderShoot() {
        const aliveInvaders = this.invaders.filter(inv => inv.alive);
        if (aliveInvaders.length === 0) return;
        
        const shooter = aliveInvaders[Math.floor(Math.random() * aliveInvaders.length)];
        this.invaderBullets.push({
            x: shooter.x + shooter.width / 2 - 2,
            y: shooter.y + shooter.height,
            width: 4,
            height: 10
        });
    }
    
    checkCollisions() {
        // Player bullets vs invaders
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            for (let invader of this.invaders) {
                if (invader.alive && this.collision(bullet, invader)) {
                    invader.alive = false;
                    this.score += invader.points;
                    this.bullets.splice(i, 1);
                    break;
                }
            }
        }
        
        // Invader bullets vs player
        for (let i = this.invaderBullets.length - 1; i >= 0; i--) {
            const bullet = this.invaderBullets[i];
            if (this.collision(bullet, this.player)) {
                this.lives--;
                this.invaderBullets.splice(i, 1);
                if (this.lives <= 0) {
                    this.gameOver();
                    return;
                }
            }
        }
    }
    
    collision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    nextWave() {
        this.wave++;
        this.initInvaders();
        this.invaderSpeed += 0.5;
        this.bullets = [];
        this.invaderBullets = [];
        
        // Bonus points for completing wave
        this.score += 100 * this.wave;
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw stars background
        this.drawStars();
        
        // Draw player
        this.drawPlayer();
        
        // Draw invaders
        this.drawInvaders();
        
        // Draw bullets
        this.drawBullets();
        
        // Draw UI
        this.drawUI();
    }
    
    drawStars() {
        this.ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 50; i++) {
            const x = (i * 37) % this.canvas.width;
            const y = (i * 23) % this.canvas.height;
            this.ctx.fillRect(x, y, 1, 1);
        }
    }
    
    drawPlayer() {
        this.ctx.fillStyle = '#00ff00';
        this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
        
        // Player details
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(this.player.x + 20, this.player.y - 5, 10, 5);
    }
    
    drawInvaders() {
        for (let invader of this.invaders) {
            if (invader.alive) {
                let color = '#ff0000';
                if (invader.type === 'medium') color = '#ffff00';
                if (invader.type === 'slow') color = '#00ffff';
                
                this.ctx.fillStyle = color;
                this.ctx.fillRect(invader.x, invader.y, invader.width, invader.height);
                
                // Invader details
                this.ctx.fillStyle = '#ffffff';
                this.ctx.fillRect(invader.x + 5, invader.y + 5, 5, 5);
                this.ctx.fillRect(invader.x + 20, invader.y + 5, 5, 5);
            }
        }
    }
    
    drawBullets() {
        // Player bullets
        this.ctx.fillStyle = '#00ff00';
        for (let bullet of this.bullets) {
            this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        }
        
        // Invader bullets
        this.ctx.fillStyle = '#ff0000';
        for (let bullet of this.invaderBullets) {
            this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        }
    }
    
    drawUI() {
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '16px Poppins';
        this.ctx.fillText(`Vies: ${this.lives}`, 8, 20);
        this.ctx.fillText(`Vague: ${this.wave}`, 8, 40);
    }
    
    gameOver() {
        this.gameRunning = false;
        
        if (typeof saveScore === 'function') {
            saveScore('spaceinvaders', this.score);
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
        this.ctx.fillText(`Vague atteinte: ${this.wave}`, this.canvas.width / 2, this.canvas.height / 2 + 25);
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
        this.player.x = this.canvas.width / 2 - 25;
        this.bullets = [];
        this.invaderBullets = [];
        this.score = 0;
        this.lives = 3;
        this.wave = 1;
        this.invaderSpeed = 1;
        this.isPaused = false;
        this.gameRunning = false;
        this.keys = {};
        
        this.initInvaders();
        updateScore(this.score);
        this.start();
    }
}

function initSpaceInvadersGame() {
    spaceInvadersGame = new SpaceInvadersGame(gameCanvas, gameContext);
    spaceInvadersGame.start();
    updateScore(0);
    return spaceInvadersGame;
}
