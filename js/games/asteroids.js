// Asteroids Game Implementation
let asteroidsGame = null;

class AsteroidsGame {
    constructor(canvas, context) {
        this.canvas = canvas;
        this.ctx = context;
        
        // Ship
        this.ship = {
            x: this.canvas.width / 2,
            y: this.canvas.height / 2,
            angle: 0,
            velocity: { x: 0, y: 0 },
            radius: 8,
            thrust: false,
            invulnerable: 0
        };
        
        // Bullets
        this.bullets = [];
        this.maxBullets = 8;
        this.bulletSpeed = 5;
        this.bulletLifetime = 60;
        
        // Asteroids
        this.asteroids = [];
        this.asteroidSizes = [40, 25, 15];
        this.asteroidSpeeds = [1, 1.5, 2.5];
        
        // Particles
        this.particles = [];
        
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
            const touchY = e.touches[0].clientY - rect.top;
            
            // Calculate angle to touch point
            const dx = touchX - this.ship.x;
            const dy = touchY - this.ship.y;
            this.ship.angle = Math.atan2(dy, dx) + Math.PI / 2;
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
        this.asteroids = [];
        const numAsteroids = 4 + this.level;
        
        for (let i = 0; i < numAsteroids; i++) {
            this.createAsteroid(0, null);
        }
    }
    
    createAsteroid(size, position) {
        let x, y;
        
        if (position) {
            x = position.x;
            y = position.y;
        } else {
            // Create asteroid away from ship
            do {
                x = Math.random() * this.canvas.width;
                y = Math.random() * this.canvas.height;
            } while (this.distance(x, y, this.ship.x, this.ship.y) < 100);
        }
        
        const asteroid = {
            x: x,
            y: y,
            size: size,
            radius: this.asteroidSizes[size],
            velocity: {
                x: (Math.random() - 0.5) * this.asteroidSpeeds[size],
                y: (Math.random() - 0.5) * this.asteroidSpeeds[size]
            },
            rotation: 0,
            rotationSpeed: (Math.random() - 0.5) * 0.1,
            vertices: this.generateAsteroidVertices()
        };
        
        this.asteroids.push(asteroid);
    }
    
    generateAsteroidVertices() {
        const vertices = [];
        const numVertices = 8 + Math.floor(Math.random() * 4);
        
        for (let i = 0; i < numVertices; i++) {
            const angle = (i / numVertices) * Math.PI * 2;
            const radius = 0.8 + Math.random() * 0.4;
            vertices.push({
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius
            });
        }
        
        return vertices;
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
        // Update ship
        this.updateShip();
        
        // Update bullets
        this.updateBullets();
        
        // Update asteroids
        this.updateAsteroids();
        
        // Update particles
        this.updateParticles();
        
        // Check collisions
        this.checkCollisions();
        
        // Check level completion
        if (this.asteroids.length === 0) {
            this.nextLevel();
        }
        
        updateScore(this.score);
    }
    
    updateShip() {
        // Decrease invulnerability
        if (this.ship.invulnerable > 0) {
            this.ship.invulnerable--;
        }
        
        // Rotation
        if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) {
            this.ship.angle -= 0.15;
        }
        if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) {
            this.ship.angle += 0.15;
        }
        
        // Thrust
        this.ship.thrust = this.keys['ArrowUp'] || this.keys['w'] || this.keys['W'];
        
        if (this.ship.thrust) {
            const thrustPower = 0.3;
            this.ship.velocity.x += Math.sin(this.ship.angle) * thrustPower;
            this.ship.velocity.y -= Math.cos(this.ship.angle) * thrustPower;
        }
        
        // Apply friction
        this.ship.velocity.x *= 0.98;
        this.ship.velocity.y *= 0.98;
        
        // Limit speed
        const maxSpeed = 8;
        const speed = Math.sqrt(this.ship.velocity.x ** 2 + this.ship.velocity.y ** 2);
        if (speed > maxSpeed) {
            this.ship.velocity.x = (this.ship.velocity.x / speed) * maxSpeed;
            this.ship.velocity.y = (this.ship.velocity.y / speed) * maxSpeed;
        }
        
        // Update position
        this.ship.x += this.ship.velocity.x;
        this.ship.y += this.ship.velocity.y;
        
        // Wrap around screen
        this.wrapPosition(this.ship);
    }
    
    updateBullets() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            bullet.x += bullet.velocity.x;
            bullet.y += bullet.velocity.y;
            bullet.lifetime--;
            
            this.wrapPosition(bullet);
            
            if (bullet.lifetime <= 0) {
                this.bullets.splice(i, 1);
            }
        }
    }
    
    updateAsteroids() {
        for (let asteroid of this.asteroids) {
            asteroid.x += asteroid.velocity.x;
            asteroid.y += asteroid.velocity.y;
            asteroid.rotation += asteroid.rotationSpeed;
            
            this.wrapPosition(asteroid);
        }
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            
            particle.x += particle.velocity.x;
            particle.y += particle.velocity.y;
            particle.lifetime--;
            particle.alpha = particle.lifetime / particle.maxLifetime;
            
            if (particle.lifetime <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    shoot() {
        if (this.bullets.length < this.maxBullets) {
            this.bullets.push({
                x: this.ship.x + Math.sin(this.ship.angle) * this.ship.radius,
                y: this.ship.y - Math.cos(this.ship.angle) * this.ship.radius,
                velocity: {
                    x: Math.sin(this.ship.angle) * this.bulletSpeed + this.ship.velocity.x,
                    y: -Math.cos(this.ship.angle) * this.bulletSpeed + this.ship.velocity.y
                },
                lifetime: this.bulletLifetime
            });
        }
    }
    
    checkCollisions() {
        // Bullets vs Asteroids
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            for (let j = this.asteroids.length - 1; j >= 0; j--) {
                const asteroid = this.asteroids[j];
                
                if (this.distance(bullet.x, bullet.y, asteroid.x, asteroid.y) < asteroid.radius) {
                    // Hit asteroid
                    this.bullets.splice(i, 1);
                    this.destroyAsteroid(j);
                    break;
                }
            }
        }
        
        // Ship vs Asteroids
        if (this.ship.invulnerable === 0) {
            for (let asteroid of this.asteroids) {
                if (this.distance(this.ship.x, this.ship.y, asteroid.x, asteroid.y) < asteroid.radius + this.ship.radius) {
                    this.shipDestroyed();
                    break;
                }
            }
        }
    }
    
    destroyAsteroid(index) {
        const asteroid = this.asteroids[index];
        
        // Add score
        this.score += (3 - asteroid.size) * 20;
        
        // Create explosion particles
        this.createExplosion(asteroid.x, asteroid.y, '#ffffff');
        
        // Split asteroid if not smallest
        if (asteroid.size < 2) {
            for (let i = 0; i < 2; i++) {
                this.createAsteroid(asteroid.size + 1, { x: asteroid.x, y: asteroid.y });
            }
        }
        
        this.asteroids.splice(index, 1);
    }
    
    shipDestroyed() {
        this.lives--;
        this.ship.invulnerable = 120; // 2 seconds of invulnerability
        
        // Create explosion
        this.createExplosion(this.ship.x, this.ship.y, '#ff6b6b');
        
        // Reset ship position and velocity
        this.ship.x = this.canvas.width / 2;
        this.ship.y = this.canvas.height / 2;
        this.ship.velocity.x = 0;
        this.ship.velocity.y = 0;
        this.ship.angle = 0;
        
        if (this.lives <= 0) {
            this.gameOver();
        }
    }
    
    createExplosion(x, y, color) {
        for (let i = 0; i < 8; i++) {
            this.particles.push({
                x: x,
                y: y,
                velocity: {
                    x: (Math.random() - 0.5) * 6,
                    y: (Math.random() - 0.5) * 6
                },
                color: color,
                lifetime: 30,
                maxLifetime: 30,
                alpha: 1
            });
        }
    }
    
    nextLevel() {
        this.level++;
        this.score += 1000;
        this.initLevel();
    }
    
    wrapPosition(obj) {
        if (obj.x < 0) obj.x = this.canvas.width;
        if (obj.x > this.canvas.width) obj.x = 0;
        if (obj.y < 0) obj.y = this.canvas.height;
        if (obj.y > this.canvas.height) obj.y = 0;
    }
    
    distance(x1, y1, x2, y2) {
        return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw stars
        this.drawStars();
        
        // Draw ship
        this.drawShip();
        
        // Draw bullets
        this.drawBullets();
        
        // Draw asteroids
        this.drawAsteroids();
        
        // Draw particles
        this.drawParticles();
        
        // Draw UI
        this.drawUI();
    }
    
    drawStars() {
        this.ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 100; i++) {
            const x = (i * 37) % this.canvas.width;
            const y = (i * 23) % this.canvas.height;
            if (Math.random() > 0.5) {
                this.ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    
    drawShip() {
        if (this.ship.invulnerable > 0 && Math.floor(this.ship.invulnerable / 5) % 2) {
            return; // Flashing effect
        }
        
        this.ctx.save();
        this.ctx.translate(this.ship.x, this.ship.y);
        this.ctx.rotate(this.ship.angle);
        
        // Ship body
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(0, -this.ship.radius);
        this.ctx.lineTo(-this.ship.radius * 0.6, this.ship.radius);
        this.ctx.lineTo(0, this.ship.radius * 0.6);
        this.ctx.lineTo(this.ship.radius * 0.6, this.ship.radius);
        this.ctx.closePath();
        this.ctx.stroke();
        
        // Thrust flame
        if (this.ship.thrust) {
            this.ctx.strokeStyle = '#ff6b6b';
            this.ctx.beginPath();
            this.ctx.moveTo(-this.ship.radius * 0.3, this.ship.radius);
            this.ctx.lineTo(0, this.ship.radius * 1.5);
            this.ctx.lineTo(this.ship.radius * 0.3, this.ship.radius);
            this.ctx.stroke();
        }
        
        this.ctx.restore();
    }
    
    drawBullets() {
        this.ctx.fillStyle = '#ffffff';
        for (let bullet of this.bullets) {
            this.ctx.beginPath();
            this.ctx.arc(bullet.x, bullet.y, 2, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    drawAsteroids() {
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        
        for (let asteroid of this.asteroids) {
            this.ctx.save();
            this.ctx.translate(asteroid.x, asteroid.y);
            this.ctx.rotate(asteroid.rotation);
            this.ctx.scale(asteroid.radius, asteroid.radius);
            
            this.ctx.beginPath();
            for (let i = 0; i < asteroid.vertices.length; i++) {
                const vertex = asteroid.vertices[i];
                if (i === 0) {
                    this.ctx.moveTo(vertex.x, vertex.y);
                } else {
                    this.ctx.lineTo(vertex.x, vertex.y);
                }
            }
            this.ctx.closePath();
            this.ctx.stroke();
            
            this.ctx.restore();
        }
    }
    
    drawParticles() {
        for (let particle of this.particles) {
            this.ctx.save();
            this.ctx.globalAlpha = particle.alpha;
            this.ctx.fillStyle = particle.color;
            this.ctx.fillRect(particle.x - 1, particle.y - 1, 2, 2);
            this.ctx.restore();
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
            saveScore('asteroids', this.score);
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
        this.ship.x = this.canvas.width / 2;
        this.ship.y = this.canvas.height / 2;
        this.ship.angle = 0;
        this.ship.velocity = { x: 0, y: 0 };
        this.ship.invulnerable = 0;
        
        this.bullets = [];
        this.particles = [];
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.isPaused = false;
        this.gameRunning = false;
        this.keys = {};
        
        this.initLevel();
        updateScore(this.score);
        this.start();
    }
}

function initAsteroidsGame() {
    asteroidsGame = new AsteroidsGame(gameCanvas, gameContext);
    asteroidsGame.start();
    updateScore(0);
    return asteroidsGame;
}
