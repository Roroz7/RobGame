// Centipede Game Implementation
let centipedeGame = null;

class CentipedeGame {
    constructor(canvas, context) {
        this.canvas = canvas;
        this.ctx = context;
        
        // Player
        this.player = {
            x: this.canvas.width / 2,
            y: this.canvas.height - 40,
            width: 20,
            height: 20,
            speed: 4
        };
        
        // Bullets
        this.bullets = [];
        this.bulletSpeed = 8;
        this.lastShot = 0;
        this.shootCooldown = 150;
        
        // Centipede
        this.centipede = [];
        this.centipedeLength = 12;
        this.centipedeSpeed = 1;
        this.centipedeDirection = 1;
        
        // Mushrooms
        this.mushrooms = [];
        this.mushroomGrid = [];
        this.gridSize = 20;
        
        // Spiders and fleas
        this.spiders = [];
        this.fleas = [];
        
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.gameRunning = false;
        this.isPaused = false;
        
        // Controls
        this.keys = {};
        this.setupControls();
        this.initLevel();
    }
    
    setupControls() {
        this.keyDownHandler = (e) => {
            this.keys[e.key] = true;
            
            if (e.key === ' ' || e.key === 'Spacebar') {
                e.preventDefault();
                if (this.gameRunning && !this.isPaused) {
                    this.shoot();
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
        this.touchStartY = 0;
        
        this.touchStartHandler = (e) => {
            e.preventDefault();
            this.touchStartX = e.touches[0].clientX;
            this.touchStartY = e.touches[0].clientY;
        };
        
        this.touchMoveHandler = (e) => {
            e.preventDefault();
            if (!this.gameRunning || this.isPaused) return;
            
            const rect = this.canvas.getBoundingClientRect();
            const touchX = e.touches[0].clientX - rect.left;
            
            this.player.x = touchX - this.player.width / 2;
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
    
    initLevel() {
        this.createCentipede();
        this.createMushrooms();
        this.bullets = [];
        this.spiders = [];
        this.fleas = [];
    }
    
    createCentipede() {
        this.centipede = [];
        for (let i = 0; i < this.centipedeLength; i++) {
            this.centipede.push({
                x: i * this.gridSize,
                y: 0,
                width: this.gridSize - 2,
                height: this.gridSize - 2,
                isHead: i === 0
            });
        }
    }
    
    createMushrooms() {
        this.mushrooms = [];
        this.mushroomGrid = [];
        
        // Initialize grid
        const cols = Math.floor(this.canvas.width / this.gridSize);
        const rows = Math.floor(this.canvas.height / this.gridSize);
        
        for (let row = 0; row < rows; row++) {
            this.mushroomGrid[row] = [];
            for (let col = 0; col < cols; col++) {
                this.mushroomGrid[row][col] = false;
            }
        }
        
        // Create random mushrooms
        const numMushrooms = 30 + this.level * 5;
        for (let i = 0; i < numMushrooms; i++) {
            const col = Math.floor(Math.random() * cols);
            const row = Math.floor(Math.random() * (rows - 5)) + 2; // Not in bottom area
            
            if (!this.mushroomGrid[row][col]) {
                this.mushroomGrid[row][col] = true;
                this.mushrooms.push({
                    x: col * this.gridSize,
                    y: row * this.gridSize,
                    width: this.gridSize - 2,
                    height: this.gridSize - 2,
                    hits: 0,
                    maxHits: 4
                });
            }
        }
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
        // Move player
        this.updatePlayer();
        
        // Update bullets
        this.updateBullets();
        
        // Update centipede
        this.updateCentipede();
        
        // Update enemies
        this.updateEnemies();
        
        // Spawn enemies
        this.spawnEnemies();
        
        // Check collisions
        this.checkCollisions();
        
        // Check win condition
        if (this.centipede.length === 0) {
            this.nextLevel();
        }
        
        updateScore(this.score);
    }
    
    updatePlayer() {
        if ((this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) && this.player.x > 0) {
            this.player.x -= this.player.speed;
        }
        if ((this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) && 
            this.player.x < this.canvas.width - this.player.width) {
            this.player.x += this.player.speed;
        }
        if ((this.keys['ArrowUp'] || this.keys['w'] || this.keys['W']) && 
            this.player.y > this.canvas.height - 120) {
            this.player.y -= this.player.speed;
        }
        if ((this.keys['ArrowDown'] || this.keys['s'] || this.keys['S']) && 
            this.player.y < this.canvas.height - this.player.height) {
            this.player.y += this.player.speed;
        }
    }
    
    updateBullets() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.y -= this.bulletSpeed;
            
            if (bullet.y < 0) {
                this.bullets.splice(i, 1);
            }
        }
    }
    
    updateCentipede() {
        if (this.centipede.length === 0) return;
        
        let changeDirection = false;
        
        // Move centipede
        for (let i = 0; i < this.centipede.length; i++) {
            const segment = this.centipede[i];
            
            if (segment.isHead) {
                // Check for collision with mushrooms or screen edge
                const nextX = segment.x + this.centipedeDirection * this.centipedeSpeed;
                
                if (nextX < 0 || nextX >= this.canvas.width - segment.width || 
                    this.checkMushroomCollision(nextX, segment.y)) {
                    changeDirection = true;
                }
            }
        }
        
        if (changeDirection) {
            this.centipedeDirection *= -1;
            for (let segment of this.centipede) {
                segment.y += this.gridSize;
            }
        } else {
            for (let segment of this.centipede) {
                segment.x += this.centipedeDirection * this.centipedeSpeed;
            }
        }
        
        // Check if centipede reached player area
        for (let segment of this.centipede) {
            if (segment.y >= this.canvas.height - 100) {
                this.playerHit();
                return;
            }
        }
    }
    
    updateEnemies() {
        // Update spiders
        for (let i = this.spiders.length - 1; i >= 0; i--) {
            const spider = this.spiders[i];
            spider.x += spider.velocity.x;
            spider.y += spider.velocity.y;
            
            // Bounce off edges
            if (spider.x < 0 || spider.x > this.canvas.width - spider.width) {
                spider.velocity.x *= -1;
            }
            if (spider.y < this.canvas.height - 150 || spider.y > this.canvas.height - spider.height) {
                spider.velocity.y *= -1;
            }
            
            // Remove if off screen
            if (spider.x < -50 || spider.x > this.canvas.width + 50) {
                this.spiders.splice(i, 1);
            }
        }
        
        // Update fleas
        for (let i = this.fleas.length - 1; i >= 0; i--) {
            const flea = this.fleas[i];
            flea.y += flea.speed;
            
            // Create mushrooms as flea falls
            if (Math.random() < 0.02) {
                this.createMushroomAt(flea.x, flea.y);
            }
            
            if (flea.y > this.canvas.height) {
                this.fleas.splice(i, 1);
            }
        }
    }
    
    spawnEnemies() {
        // Spawn spider
        if (Math.random() < 0.002) {
            this.spiders.push({
                x: Math.random() < 0.5 ? -20 : this.canvas.width + 20,
                y: this.canvas.height - 100,
                width: 15,
                height: 15,
                velocity: {
                    x: (Math.random() - 0.5) * 3,
                    y: (Math.random() - 0.5) * 2
                }
            });
        }
        
        // Spawn flea
        if (Math.random() < 0.001) {
            this.fleas.push({
                x: Math.random() * this.canvas.width,
                y: 0,
                width: 10,
                height: 15,
                speed: 2 + Math.random() * 2
            });
        }
    }
    
    shoot() {
        const now = Date.now();
        if (now - this.lastShot > this.shootCooldown) {
            this.bullets.push({
                x: this.player.x + this.player.width / 2 - 2,
                y: this.player.y,
                width: 4,
                height: 8
            });
            this.lastShot = now;
        }
    }
    
    checkCollisions() {
        // Bullets vs Centipede
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            for (let j = this.centipede.length - 1; j >= 0; j--) {
                const segment = this.centipede[j];
                
                if (this.collision(bullet, segment)) {
                    this.bullets.splice(i, 1);
                    this.hitCentipedeSegment(j);
                    break;
                }
            }
        }
        
        // Bullets vs Mushrooms
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            for (let j = this.mushrooms.length - 1; j >= 0; j--) {
                const mushroom = this.mushrooms[j];
                
                if (this.collision(bullet, mushroom)) {
                    this.bullets.splice(i, 1);
                    mushroom.hits++;
                    
                    if (mushroom.hits >= mushroom.maxHits) {
                        this.mushrooms.splice(j, 1);
                        this.score += 1;
                    }
                    break;
                }
            }
        }
        
        // Bullets vs Enemies
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            // vs Spiders
            for (let j = this.spiders.length - 1; j >= 0; j--) {
                const spider = this.spiders[j];
                if (this.collision(bullet, spider)) {
                    this.bullets.splice(i, 1);
                    this.spiders.splice(j, 1);
                    this.score += 300;
                    break;
                }
            }
            
            // vs Fleas
            for (let j = this.fleas.length - 1; j >= 0; j--) {
                const flea = this.fleas[j];
                if (this.collision(bullet, flea)) {
                    this.bullets.splice(i, 1);
                    this.fleas.splice(j, 1);
                    this.score += 200;
                    break;
                }
            }
        }
        
        // Player vs Enemies
        for (let spider of this.spiders) {
            if (this.collision(this.player, spider)) {
                this.playerHit();
                return;
            }
        }
        
        for (let flea of this.fleas) {
            if (this.collision(this.player, flea)) {
                this.playerHit();
                return;
            }
        }
    }
    
    hitCentipedeSegment(index) {
        this.score += 10;
        
        // Create mushroom where segment was hit
        this.createMushroomAt(this.centipede[index].x, this.centipede[index].y);
        
        // Split centipede
        const leftPart = this.centipede.slice(0, index);
        const rightPart = this.centipede.slice(index + 1);
        
        this.centipede = [];
        
        // Add left part
        if (leftPart.length > 0) {
            leftPart[0].isHead = true;
            this.centipede = this.centipede.concat(leftPart);
        }
        
        // Add right part
        if (rightPart.length > 0) {
            rightPart[0].isHead = true;
            this.centipede = this.centipede.concat(rightPart);
        }
    }
    
    createMushroomAt(x, y) {
        const gridX = Math.floor(x / this.gridSize) * this.gridSize;
        const gridY = Math.floor(y / this.gridSize) * this.gridSize;
        
        // Check if mushroom already exists
        for (let mushroom of this.mushrooms) {
            if (mushroom.x === gridX && mushroom.y === gridY) {
                return;
            }
        }
        
        this.mushrooms.push({
            x: gridX,
            y: gridY,
            width: this.gridSize - 2,
            height: this.gridSize - 2,
            hits: 0,
            maxHits: 4
        });
    }
    
    checkMushroomCollision(x, y) {
        for (let mushroom of this.mushrooms) {
            if (x < mushroom.x + mushroom.width && x + this.gridSize > mushroom.x &&
                y < mushroom.y + mushroom.height && y + this.gridSize > mushroom.y) {
                return true;
            }
        }
        return false;
    }
    
    playerHit() {
        this.lives--;
        if (this.lives <= 0) {
            this.gameOver();
        } else {
            // Reset player position
            this.player.x = this.canvas.width / 2;
            this.player.y = this.canvas.height - 40;
        }
    }
    
    nextLevel() {
        this.level++;
        this.score += 1000;
        this.centipedeSpeed += 0.5;
        this.initLevel();
    }
    
    collision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw player area
        this.ctx.strokeStyle = '#00ff00';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.canvas.height - 120);
        this.ctx.lineTo(this.canvas.width, this.canvas.height - 120);
        this.ctx.stroke();
        
        // Draw player
        this.drawPlayer();
        
        // Draw bullets
        this.drawBullets();
        
        // Draw centipede
        this.drawCentipede();
        
        // Draw mushrooms
        this.drawMushrooms();
        
        // Draw enemies
        this.drawEnemies();
        
        // Draw UI
        this.drawUI();
    }
    
    drawPlayer() {
        this.ctx.fillStyle = '#00ff00';
        this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
        
        // Player cannon
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(this.player.x + 8, this.player.y - 5, 4, 8);
    }
    
    drawBullets() {
        this.ctx.fillStyle = '#ffffff';
        for (let bullet of this.bullets) {
            this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        }
    }
    
    drawCentipede() {
        for (let i = 0; i < this.centipede.length; i++) {
            const segment = this.centipede[i];
            
            if (segment.isHead) {
                this.ctx.fillStyle = '#ff6b6b';
            } else {
                this.ctx.fillStyle = '#ffff00';
            }
            
            this.ctx.fillRect(segment.x, segment.y, segment.width, segment.height);
            
            // Segment details
            this.ctx.fillStyle = '#000000';
            this.ctx.fillRect(segment.x + 2, segment.y + 2, segment.width - 4, segment.height - 4);
        }
    }
    
    drawMushrooms() {
        for (let mushroom of this.mushrooms) {
            const alpha = 1 - (mushroom.hits / mushroom.maxHits) * 0.7;
            this.ctx.fillStyle = `rgba(139, 69, 19, ${alpha})`;
            this.ctx.fillRect(mushroom.x, mushroom.y, mushroom.width, mushroom.height);
            
            // Mushroom cap
            this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            this.ctx.fillRect(mushroom.x + 2, mushroom.y + 2, mushroom.width - 4, 6);
        }
    }
    
    drawEnemies() {
        // Draw spiders
        this.ctx.fillStyle = '#ff00ff';
        for (let spider of this.spiders) {
            this.ctx.fillRect(spider.x, spider.y, spider.width, spider.height);
            
            // Spider legs
            this.ctx.strokeStyle = '#ff00ff';
            this.ctx.lineWidth = 1;
            for (let i = 0; i < 4; i++) {
                const legX = spider.x + (i * 4);
                this.ctx.beginPath();
                this.ctx.moveTo(legX, spider.y);
                this.ctx.lineTo(legX - 2, spider.y - 3);
                this.ctx.moveTo(legX, spider.y + spider.height);
                this.ctx.lineTo(legX - 2, spider.y + spider.height + 3);
                this.ctx.stroke();
            }
        }
        
        // Draw fleas
        this.ctx.fillStyle = '#00ffff';
        for (let flea of this.fleas) {
            this.ctx.fillRect(flea.x, flea.y, flea.width, flea.height);
            
            // Flea antennae
            this.ctx.strokeStyle = '#00ffff';
            this.ctx.lineWidth = 1;
            this.ctx.beginPath();
            this.ctx.moveTo(flea.x + 2, flea.y);
            this.ctx.lineTo(flea.x, flea.y - 3);
            this.ctx.moveTo(flea.x + 8, flea.y);
            this.ctx.lineTo(flea.x + 10, flea.y - 3);
            this.ctx.stroke();
        }
    }
    
    drawUI() {
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '16px Poppins';
        this.ctx.fillText(`Vies: ${this.lives}`, 8, 20);
        this.ctx.fillText(`Niveau: ${this.level}`, 8, 40);
    }
    
    gameOver() {
        this.gameRunning = false;
        
        if (typeof saveScore === 'function') {
            saveScore('centipede', this.score);
        }
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 24px Poppins';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('Game Over!', this.canvas.width / 2, this.canvas.height / 2 - 40);
        
        this.ctx.font = '18px Poppins';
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
        this.player.x = this.canvas.width / 2;
        this.player.y = this.canvas.height - 40;
        
        this.bullets = [];
        this.spiders = [];
        this.fleas = [];
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.centipedeSpeed = 1;
        this.isPaused = false;
        this.gameRunning = false;
        this.keys = {};
        
        this.initLevel();
        updateScore(this.score);
        this.start();
    }
}

function initCentipedeGame() {
    centipedeGame = new CentipedeGame(gameCanvas, gameContext);
    centipedeGame.start();
    updateScore(0);
    return centipedeGame;
}
