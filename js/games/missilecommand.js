// Missile Command Game Implementation
let missileCommandGame = null;

class MissileCommandGame {
    constructor(canvas, context) {
        this.canvas = canvas;
        this.ctx = context;
        
        // Cities
        this.cities = [];
        this.cityWidth = 40;
        this.cityHeight = 30;
        this.initCities();
        
        // Missile bases
        this.bases = [
            { x: 50, y: this.canvas.height - 40, missiles: 10, active: true },
            { x: this.canvas.width / 2 - 20, y: this.canvas.height - 40, missiles: 10, active: true },
            { x: this.canvas.width - 90, y: this.canvas.height - 40, missiles: 10, active: true }
        ];
        
        // Enemy missiles
        this.enemyMissiles = [];
        this.enemyMissileSpeed = 1;
        
        // Player missiles
        this.playerMissiles = [];
        this.playerMissileSpeed = 8;
        
        // Explosions
        this.explosions = [];
        
        this.score = 0;
        this.level = 1;
        this.gameRunning = false;
        this.isPaused = false;
        this.waveActive = false;
        this.waveTimer = 0;
        this.nextWaveDelay = 180; // 3 seconds at 60fps
        
        this.setupControls();
    }
    
    initCities() {
        this.cities = [];
        const citySpacing = this.canvas.width / 7;
        
        for (let i = 0; i < 6; i++) {
            // Skip positions where missile bases are
            if (i === 1 || i === 4) continue;
            
            this.cities.push({
                x: (i + 1) * citySpacing - this.cityWidth / 2,
                y: this.canvas.height - this.cityHeight - 10,
                width: this.cityWidth,
                height: this.cityHeight,
                alive: true
            });
        }
    }
    
    setupControls() {
        this.mouseClickHandler = (e) => {
            if (!this.gameRunning || this.isPaused) return;
            
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            this.fireMissile(mouseX, mouseY);
        };
        
        this.touchEndHandler = (e) => {
            e.preventDefault();
            if (!this.gameRunning || this.isPaused) return;
            
            const rect = this.canvas.getBoundingClientRect();
            const touchX = e.changedTouches[0].clientX - rect.left;
            const touchY = e.changedTouches[0].clientY - rect.top;
            
            this.fireMissile(touchX, touchY);
        };
        
        addGameEventListener(this.canvas, 'click', this.mouseClickHandler);
        addGameEventListener(this.canvas, 'touchend', this.touchEndHandler);
    }
    
    fireMissile(targetX, targetY) {
        // Find closest active base with missiles
        let closestBase = null;
        let closestDistance = Infinity;
        
        for (let base of this.bases) {
            if (base.active && base.missiles > 0) {
                const distance = Math.sqrt((base.x - targetX) ** 2 + (base.y - targetY) ** 2);
                if (distance < closestDistance) {
                    closestDistance = distance;
                    closestBase = base;
                }
            }
        }
        
        if (closestBase) {
            const angle = Math.atan2(targetY - closestBase.y, targetX - closestBase.x);
            
            this.playerMissiles.push({
                x: closestBase.x + 20,
                y: closestBase.y,
                targetX: targetX,
                targetY: targetY,
                velocity: {
                    x: Math.cos(angle) * this.playerMissileSpeed,
                    y: Math.sin(angle) * this.playerMissileSpeed
                },
                trail: []
            });
            
            closestBase.missiles--;
        }
    }
    
    start() {
        this.gameRunning = true;
        this.startWave();
        this.gameLoop();
    }
    
    startWave() {
        this.waveActive = true;
        this.waveTimer = 0;
        
        // Spawn enemy missiles
        const numMissiles = 5 + this.level * 2;
        
        for (let i = 0; i < numMissiles; i++) {
            setTimeout(() => {
                if (this.gameRunning) {
                    this.spawnEnemyMissile();
                }
            }, i * 500 + Math.random() * 1000);
        }
    }
    
    spawnEnemyMissile() {
        const startX = Math.random() * this.canvas.width;
        const startY = 0;
        
        // Target cities or bases
        const targets = [];
        
        // Add alive cities
        for (let city of this.cities) {
            if (city.alive) {
                targets.push({ x: city.x + city.width / 2, y: city.y + city.height });
            }
        }
        
        // Add active bases
        for (let base of this.bases) {
            if (base.active) {
                targets.push({ x: base.x + 20, y: base.y + 20 });
            }
        }
        
        if (targets.length > 0) {
            const target = targets[Math.floor(Math.random() * targets.length)];
            const angle = Math.atan2(target.y - startY, target.x - startX);
            
            this.enemyMissiles.push({
                x: startX,
                y: startY,
                targetX: target.x,
                targetY: target.y,
                velocity: {
                    x: Math.cos(angle) * this.enemyMissileSpeed,
                    y: Math.sin(angle) * this.enemyMissileSpeed
                },
                trail: []
            });
        }
    }
    
    gameLoop() {
        if (!this.gameRunning || this.isPaused) return;
        
        this.update();
        this.draw();
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        // Update enemy missiles
        this.updateEnemyMissiles();
        
        // Update player missiles
        this.updatePlayerMissiles();
        
        // Update explosions
        this.updateExplosions();
        
        // Check wave completion
        if (this.waveActive && this.enemyMissiles.length === 0) {
            this.waveActive = false;
            this.waveTimer = this.nextWaveDelay;
        }
        
        // Start next wave
        if (!this.waveActive && this.waveTimer > 0) {
            this.waveTimer--;
            if (this.waveTimer === 0) {
                this.nextLevel();
            }
        }
        
        // Check game over
        this.checkGameOver();
        
        updateScore(this.score);
    }
    
    updateEnemyMissiles() {
        for (let i = this.enemyMissiles.length - 1; i >= 0; i--) {
            const missile = this.enemyMissiles[i];
            
            // Add to trail
            missile.trail.push({ x: missile.x, y: missile.y });
            if (missile.trail.length > 10) {
                missile.trail.shift();
            }
            
            missile.x += missile.velocity.x;
            missile.y += missile.velocity.y;
            
            // Check if missile reached target
            const distToTarget = Math.sqrt(
                (missile.x - missile.targetX) ** 2 + 
                (missile.y - missile.targetY) ** 2
            );
            
            if (distToTarget < 5 || missile.y >= this.canvas.height - 50) {
                this.createExplosion(missile.x, missile.y, 50, true);
                this.enemyMissiles.splice(i, 1);
            }
        }
    }
    
    updatePlayerMissiles() {
        for (let i = this.playerMissiles.length - 1; i >= 0; i--) {
            const missile = this.playerMissiles[i];
            
            // Add to trail
            missile.trail.push({ x: missile.x, y: missile.y });
            if (missile.trail.length > 8) {
                missile.trail.shift();
            }
            
            missile.x += missile.velocity.x;
            missile.y += missile.velocity.y;
            
            // Check if missile reached target
            const distToTarget = Math.sqrt(
                (missile.x - missile.targetX) ** 2 + 
                (missile.y - missile.targetY) ** 2
            );
            
            if (distToTarget < 10) {
                this.createExplosion(missile.x, missile.y, 80, false);
                this.playerMissiles.splice(i, 1);
            }
            
            // Remove if off screen
            if (missile.x < 0 || missile.x > this.canvas.width || 
                missile.y < 0 || missile.y > this.canvas.height) {
                this.playerMissiles.splice(i, 1);
            }
        }
    }
    
    updateExplosions() {
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            const explosion = this.explosions[i];
            
            explosion.timer++;
            
            if (explosion.timer < explosion.growTime) {
                explosion.radius = (explosion.timer / explosion.growTime) * explosion.maxRadius;
            } else if (explosion.timer < explosion.growTime + explosion.holdTime) {
                explosion.radius = explosion.maxRadius;
            } else {
                const fadeTime = explosion.timer - explosion.growTime - explosion.holdTime;
                explosion.radius = explosion.maxRadius * (1 - fadeTime / explosion.fadeTime);
                
                if (explosion.radius <= 0) {
                    this.explosions.splice(i, 1);
                    continue;
                }
            }
            
            // Check collisions with enemy missiles
            if (!explosion.isEnemy) {
                for (let j = this.enemyMissiles.length - 1; j >= 0; j--) {
                    const missile = this.enemyMissiles[j];
                    const dist = Math.sqrt(
                        (missile.x - explosion.x) ** 2 + 
                        (missile.y - explosion.y) ** 2
                    );
                    
                    if (dist < explosion.radius) {
                        this.createExplosion(missile.x, missile.y, 60, false);
                        this.enemyMissiles.splice(j, 1);
                        this.score += 25;
                    }
                }
            }
            
            // Check collisions with cities and bases
            if (explosion.isEnemy) {
                // Check cities
                for (let city of this.cities) {
                    if (city.alive) {
                        const dist = Math.sqrt(
                            (city.x + city.width / 2 - explosion.x) ** 2 + 
                            (city.y + city.height / 2 - explosion.y) ** 2
                        );
                        
                        if (dist < explosion.radius) {
                            city.alive = false;
                        }
                    }
                }
                
                // Check bases
                for (let base of this.bases) {
                    if (base.active) {
                        const dist = Math.sqrt(
                            (base.x + 20 - explosion.x) ** 2 + 
                            (base.y + 20 - explosion.y) ** 2
                        );
                        
                        if (dist < explosion.radius) {
                            base.active = false;
                        }
                    }
                }
            }
        }
    }
    
    createExplosion(x, y, maxRadius, isEnemy) {
        this.explosions.push({
            x: x,
            y: y,
            radius: 0,
            maxRadius: maxRadius,
            timer: 0,
            growTime: 20,
            holdTime: 30,
            fadeTime: 20,
            isEnemy: isEnemy
        });
    }
    
    nextLevel() {
        // Bonus points for surviving cities and bases
        for (let city of this.cities) {
            if (city.alive) {
                this.score += 100;
            }
        }
        
        for (let base of this.bases) {
            if (base.active) {
                this.score += 100;
                base.missiles = 10; // Reload missiles
            }
        }
        
        this.level++;
        this.enemyMissileSpeed += 0.2;
        this.startWave();
    }
    
    checkGameOver() {
        // Check if all cities are destroyed
        const aliveCities = this.cities.filter(city => city.alive).length;
        const activeBases = this.bases.filter(base => base.active).length;
        
        if (aliveCities === 0 || activeBases === 0) {
            this.gameOver();
        }
    }
    
    draw() {
        // Clear canvas with gradient
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, '#000033');
        gradient.addColorStop(1, '#000000');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw ground
        this.ctx.fillStyle = '#654321';
        this.ctx.fillRect(0, this.canvas.height - 50, this.canvas.width, 50);
        
        // Draw cities
        this.drawCities();
        
        // Draw missile bases
        this.drawBases();
        
        // Draw missiles
        this.drawMissiles();
        
        // Draw explosions
        this.drawExplosions();
        
        // Draw UI
        this.drawUI();
    }
    
    drawCities() {
        for (let city of this.cities) {
            if (city.alive) {
                // City buildings
                this.ctx.fillStyle = '#4a90e2';
                this.ctx.fillRect(city.x, city.y, city.width, city.height);
                
                // Building details
                this.ctx.fillStyle = '#ffffff';
                for (let i = 0; i < 3; i++) {
                    for (let j = 0; j < 2; j++) {
                        this.ctx.fillRect(
                            city.x + 5 + i * 10, 
                            city.y + 5 + j * 10, 
                            6, 6
                        );
                    }
                }
            }
        }
    }
    
    drawBases() {
        for (let base of this.bases) {
            if (base.active) {
                // Base structure
                this.ctx.fillStyle = '#00ff00';
                this.ctx.fillRect(base.x, base.y, 40, 40);
                
                // Missile count
                this.ctx.fillStyle = '#ffffff';
                this.ctx.font = '12px Poppins';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(base.missiles.toString(), base.x + 20, base.y + 25);
            }
        }
    }
    
    drawMissiles() {
        // Draw enemy missiles
        this.ctx.strokeStyle = '#ff0000';
        this.ctx.lineWidth = 2;
        
        for (let missile of this.enemyMissiles) {
            // Draw trail
            this.ctx.beginPath();
            for (let i = 0; i < missile.trail.length; i++) {
                const point = missile.trail[i];
                const alpha = i / missile.trail.length;
                this.ctx.globalAlpha = alpha;
                
                if (i === 0) {
                    this.ctx.moveTo(point.x, point.y);
                } else {
                    this.ctx.lineTo(point.x, point.y);
                }
            }
            this.ctx.stroke();
            this.ctx.globalAlpha = 1;
            
            // Draw missile head
            this.ctx.fillStyle = '#ff0000';
            this.ctx.beginPath();
            this.ctx.arc(missile.x, missile.y, 3, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        // Draw player missiles
        this.ctx.strokeStyle = '#00ff00';
        
        for (let missile of this.playerMissiles) {
            // Draw trail
            this.ctx.beginPath();
            for (let i = 0; i < missile.trail.length; i++) {
                const point = missile.trail[i];
                const alpha = i / missile.trail.length;
                this.ctx.globalAlpha = alpha;
                
                if (i === 0) {
                    this.ctx.moveTo(point.x, point.y);
                } else {
                    this.ctx.lineTo(point.x, point.y);
                }
            }
            this.ctx.stroke();
            this.ctx.globalAlpha = 1;
            
            // Draw missile head
            this.ctx.fillStyle = '#00ff00';
            this.ctx.beginPath();
            this.ctx.arc(missile.x, missile.y, 2, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    drawExplosions() {
        for (let explosion of this.explosions) {
            const alpha = explosion.timer < explosion.growTime + explosion.holdTime ? 1 : 
                         1 - (explosion.timer - explosion.growTime - explosion.holdTime) / explosion.fadeTime;
            
            this.ctx.globalAlpha = alpha;
            
            // Explosion colors
            const gradient = this.ctx.createRadialGradient(
                explosion.x, explosion.y, 0,
                explosion.x, explosion.y, explosion.radius
            );
            
            if (explosion.isEnemy) {
                gradient.addColorStop(0, '#ffffff');
                gradient.addColorStop(0.3, '#ff6600');
                gradient.addColorStop(1, '#ff0000');
            } else {
                gradient.addColorStop(0, '#ffffff');
                gradient.addColorStop(0.3, '#00ff00');
                gradient.addColorStop(1, '#0066ff');
            }
            
            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.arc(explosion.x, explosion.y, explosion.radius, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.globalAlpha = 1;
        }
    }
    
    drawUI() {
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '16px Poppins';
        this.ctx.textAlign = 'left';
        
        this.ctx.fillText(`Niveau: ${this.level}`, 8, 20);
        
        const aliveCities = this.cities.filter(city => city.alive).length;
        this.ctx.fillText(`Villes: ${aliveCities}`, 8, 40);
        
        if (!this.waveActive && this.waveTimer > 0) {
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`Prochaine vague dans: ${Math.ceil(this.waveTimer / 60)}`, 
                            this.canvas.width / 2, 30);
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        
        if (typeof saveScore === 'function') {
            saveScore('missilecommand', this.score);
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
        this.initCities();
        
        // Reset bases
        for (let base of this.bases) {
            base.active = true;
            base.missiles = 10;
        }
        
        this.enemyMissiles = [];
        this.playerMissiles = [];
        this.explosions = [];
        this.score = 0;
        this.level = 1;
        this.enemyMissileSpeed = 1;
        this.waveActive = false;
        this.waveTimer = 0;
        this.isPaused = false;
        this.gameRunning = false;
        
        updateScore(this.score);
        this.start();
    }
}

function initMissileCommandGame() {
    missileCommandGame = new MissileCommandGame(gameCanvas, gameContext);
    missileCommandGame.start();
    updateScore(0);
    return missileCommandGame;
}
