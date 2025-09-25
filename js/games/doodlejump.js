// Doodle Jump Game Implementation
let doodleJumpGame = null;

class DoodleJumpGame {
    constructor(canvas, context) {
        this.canvas = canvas;
        this.ctx = context;
        
        // Player (Doodler)
        this.player = {
            x: this.canvas.width / 2 - 15,
            y: this.canvas.height - 100,
            width: 30,
            height: 30,
            velocityX: 0,
            velocityY: 0,
            onPlatform: false,
            direction: 1 // 1 for right, -1 for left
        };
        
        // Platforms
        this.platforms = [];
        this.platformWidth = 80;
        this.platformHeight = 15;
        
        // Camera
        this.camera = {
            y: 0
        };
        
        // Game state
        this.score = 0;
        this.highestY = this.canvas.height - 100;
        this.gameRunning = false;
        this.isPaused = false;
        
        // Physics
        this.gravity = 0.4;
        this.jumpPower = -12;
        this.moveSpeed = 5;
        
        // Controls
        this.keys = {};
        this.setupControls();
        this.initPlatforms();
    }
    
    setupControls() {
        this.keyDownHandler = (e) => {
            this.keys[e.key] = true;
        };
        
        this.keyUpHandler = (e) => {
            this.keys[e.key] = false;
        };
        
        addGameEventListener(document, 'keydown', this.keyDownHandler);
        addGameEventListener(document, 'keyup', this.keyUpHandler);
        
        // Touch controls
        this.touchStartX = 0;
        this.touchActive = false;
        
        this.touchStartHandler = (e) => {
            e.preventDefault();
            this.touchStartX = e.touches[0].clientX;
            this.touchActive = true;
        };
        
        this.touchMoveHandler = (e) => {
            e.preventDefault();
            if (!this.gameRunning || this.isPaused || !this.touchActive) return;
            
            const currentX = e.touches[0].clientX;
            const deltaX = currentX - this.touchStartX;
            
            if (Math.abs(deltaX) > 10) {
                if (deltaX > 0) {
                    this.player.velocityX = this.moveSpeed;
                    this.player.direction = 1;
                } else {
                    this.player.velocityX = -this.moveSpeed;
                    this.player.direction = -1;
                }
            }
        };
        
        this.touchEndHandler = (e) => {
            e.preventDefault();
            this.touchActive = false;
            this.player.velocityX = 0;
        };
        
        addGameEventListener(this.canvas, 'touchstart', this.touchStartHandler);
        addGameEventListener(this.canvas, 'touchmove', this.touchMoveHandler);
        addGameEventListener(this.canvas, 'touchend', this.touchEndHandler);
    }
    
    initPlatforms() {
        this.platforms = [];
        
        // Starting platform
        this.platforms.push({
            x: this.canvas.width / 2 - this.platformWidth / 2,
            y: this.canvas.height - 50,
            width: this.platformWidth,
            height: this.platformHeight,
            type: 'normal'
        });
        
        // Generate initial platforms
        for (let i = 1; i < 20; i++) {
            this.generatePlatform(this.canvas.height - 50 - i * 100);
        }
    }
    
    generatePlatform(y) {
        const x = Math.random() * (this.canvas.width - this.platformWidth);
        const type = Math.random() < 0.1 ? 'spring' : 'normal';
        
        this.platforms.push({
            x: x,
            y: y,
            width: this.platformWidth,
            height: this.platformHeight,
            type: type
        });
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
        // Handle input
        this.handleInput();
        
        // Update player physics
        this.updatePlayer();
        
        // Update camera
        this.updateCamera();
        
        // Generate new platforms
        this.managePlatforms();
        
        // Check game over
        if (this.player.y > this.camera.y + this.canvas.height + 100) {
            this.gameOver();
        }
        
        updateScore(this.score);
    }
    
    handleInput() {
        if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) {
            this.player.velocityX = -this.moveSpeed;
            this.player.direction = -1;
        } else if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) {
            this.player.velocityX = this.moveSpeed;
            this.player.direction = 1;
        } else if (!this.touchActive) {
            this.player.velocityX *= 0.8; // Friction
        }
    }
    
    updatePlayer() {
        // Apply gravity
        this.player.velocityY += this.gravity;
        
        // Update position
        this.player.x += this.player.velocityX;
        this.player.y += this.player.velocityY;
        
        // Wrap around screen horizontally
        if (this.player.x < -this.player.width) {
            this.player.x = this.canvas.width;
        } else if (this.player.x > this.canvas.width) {
            this.player.x = -this.player.width;
        }
        
        // Check platform collisions (only when falling)
        if (this.player.velocityY > 0) {
            this.checkPlatformCollisions();
        }
        
        // Update score based on height
        if (this.player.y < this.highestY) {
            const heightGain = this.highestY - this.player.y;
            this.score += Math.floor(heightGain / 10);
            this.highestY = this.player.y;
        }
    }
    
    checkPlatformCollisions() {
        for (let platform of this.platforms) {
            if (this.player.x < platform.x + platform.width &&
                this.player.x + this.player.width > platform.x &&
                this.player.y + this.player.height > platform.y &&
                this.player.y + this.player.height < platform.y + platform.height + 10) {
                
                // Land on platform
                this.player.y = platform.y - this.player.height;
                
                if (platform.type === 'spring') {
                    this.player.velocityY = this.jumpPower * 1.5; // Super jump
                    this.score += 50;
                } else {
                    this.player.velocityY = this.jumpPower;
                }
                
                this.player.onPlatform = true;
                break;
            }
        }
    }
    
    updateCamera() {
        // Camera follows player when going up
        if (this.player.y < this.camera.y + this.canvas.height * 0.3) {
            this.camera.y = this.player.y - this.canvas.height * 0.3;
        }
    }
    
    managePlatforms() {
        // Remove platforms that are too far below
        this.platforms = this.platforms.filter(platform => 
            platform.y < this.camera.y + this.canvas.height + 100
        );
        
        // Add new platforms above
        const highestPlatform = Math.min(...this.platforms.map(p => p.y));
        if (highestPlatform > this.camera.y - 200) {
            for (let i = 0; i < 5; i++) {
                this.generatePlatform(highestPlatform - 100 - i * 100);
            }
        }
    }
    
    draw() {
        // Clear canvas with gradient background
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(1, '#E0F6FF');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Save context for camera transform
        this.ctx.save();
        this.ctx.translate(0, -this.camera.y);
        
        // Draw platforms
        this.drawPlatforms();
        
        // Draw player
        this.drawPlayer();
        
        // Restore context
        this.ctx.restore();
        
        // Draw UI (not affected by camera)
        this.drawUI();
    }
    
    drawPlatforms() {
        for (let platform of this.platforms) {
            if (platform.y > this.camera.y - 50 && platform.y < this.camera.y + this.canvas.height + 50) {
                if (platform.type === 'spring') {
                    // Spring platform
                    this.ctx.fillStyle = '#ff6b6b';
                    this.ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
                    
                    // Spring coil effect
                    this.ctx.strokeStyle = '#ffffff';
                    this.ctx.lineWidth = 2;
                    this.ctx.beginPath();
                    for (let i = 0; i < 5; i++) {
                        const x = platform.x + 10 + i * 15;
                        this.ctx.moveTo(x, platform.y + 5);
                        this.ctx.lineTo(x + 5, platform.y - 5);
                        this.ctx.lineTo(x + 10, platform.y + 5);
                    }
                    this.ctx.stroke();
                } else {
                    // Normal platform
                    this.ctx.fillStyle = '#4ecdc4';
                    this.ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
                    
                    // Platform highlight
                    this.ctx.fillStyle = '#ffffff';
                    this.ctx.fillRect(platform.x, platform.y, platform.width, 3);
                }
            }
        }
    }
    
    drawPlayer() {
        // Player body
        this.ctx.fillStyle = '#f39c12';
        this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
        
        // Player face
        this.ctx.fillStyle = '#ffffff';
        
        // Eyes
        const eyeY = this.player.y + 8;
        if (this.player.direction === 1) {
            // Looking right
            this.ctx.fillRect(this.player.x + 18, eyeY, 4, 4);
            this.ctx.fillRect(this.player.x + 24, eyeY, 4, 4);
        } else {
            // Looking left
            this.ctx.fillRect(this.player.x + 2, eyeY, 4, 4);
            this.ctx.fillRect(this.player.x + 8, eyeY, 4, 4);
        }
        
        // Mouth
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(this.player.x + 12, this.player.y + 18, 6, 2);
        
        // Legs (simple animation based on velocity)
        this.ctx.fillStyle = '#e67e22';
        const legOffset = Math.sin(Date.now() * 0.01) * 2;
        this.ctx.fillRect(this.player.x + 5, this.player.y + this.player.height, 6, 8 + legOffset);
        this.ctx.fillRect(this.player.x + 19, this.player.y + this.player.height, 6, 8 - legOffset);
    }
    
    drawUI() {
        // Score
        this.ctx.fillStyle = '#2c3e50';
        this.ctx.font = 'bold 20px Poppins';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`Score: ${this.score}`, 10, 30);
        
        // Height indicator
        const height = Math.max(0, Math.floor((this.canvas.height - 100 - this.player.y) / 10));
        this.ctx.fillText(`Hauteur: ${height}m`, 10, 55);
        
        // Instructions
        if (this.score < 100) {
            this.ctx.fillStyle = '#7f8c8d';
            this.ctx.font = '14px Poppins';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('Utilisez les flèches ou touchez pour bouger', this.canvas.width / 2, this.canvas.height - 20);
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        
        if (typeof saveScore === 'function') {
            saveScore('doodlejump', this.score);
        }
        
        // Draw game over screen
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 24px Poppins';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('Game Over!', this.canvas.width / 2, this.canvas.height / 2 - 60);
        
        this.ctx.font = '18px Poppins';
        this.ctx.fillText(`Score Final: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 - 20);
        
        const height = Math.floor((this.canvas.height - 100 - this.highestY) / 10);
        this.ctx.fillText(`Hauteur Max: ${height}m`, this.canvas.width / 2, this.canvas.height / 2 + 10);
        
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
        this.player.x = this.canvas.width / 2 - 15;
        this.player.y = this.canvas.height - 100;
        this.player.velocityX = 0;
        this.player.velocityY = 0;
        this.player.direction = 1;
        
        this.camera.y = 0;
        this.score = 0;
        this.highestY = this.canvas.height - 100;
        this.isPaused = false;
        this.gameRunning = false;
        this.keys = {};
        this.touchActive = false;
        
        this.initPlatforms();
        updateScore(this.score);
        this.start();
    }
}

function initDoodleJumpGame() {
    doodleJumpGame = new DoodleJumpGame(gameCanvas, gameContext);
    doodleJumpGame.start();
    updateScore(0);
    return doodleJumpGame;
}
