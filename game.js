// ===============================
//  DUNGEON CRAWLER v2
//  Multiple rooms, enemies, combat
// ===============================

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const TILE = 32;
const ROWS = 15;
const COLS = 20;

// ===============================
// PLAYER
// ===============================
const player = {
    x: 1,
    y: 1,
    hp: 100,
    speed: 0.008,
    size: 0.8,    // hitbox
    attacking: false,
    attackTimer: 0
};

// ===============================
// INPUT
// ===============================
const keys = {};
document.addEventListener("keydown", e => keys[e.key] = true);
document.addEventListener("keyup", e => keys[e.key] = false);

document.addEventListener("keydown", e => {
    if (e.key === " ") startAttack();
});

// ===============================
// ENEMIES
// ===============================
class Enemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.hp = 20;
        this.speed = 0.004;
        this.size = 0.8;
    }

    update(dt) {
        // chase player
        let dx = player.x - this.x;
        let dy = player.y - this.y;
        let dist = Math.hypot(dx, dy);

        if (dist > 0.3) {
            this.x += (dx / dist) * this.speed * dt;
            this.y += (dy / dist) * this.speed * dt;
        }

        // damage player if touching
        if (Math.abs(player.x - this.x) < 0.7 &&
            Math.abs(player.y - this.y) < 0.7) {
            player.hp -= 0.02 * dt;
        }

        // player attack
        if (player.attacking) {
            const ax = player.x + attackDir.x;
            const ay = player.y + attackDir.y;

            if (Math.abs(ax - this.x) < 0.8 &&
                Math.abs(ay - this.y) < 0.8) {
                this.hp -= 5;
            }
        }
    }

    draw() {
        ctx.fillStyle = "red";
        ctx.fillRect(
            this.x * TILE - TILE / 2,
            this.y * TILE - TILE / 2,
            TILE, TILE
        );
    }
}

// ===============================
// ROOMS
// ===============================
class Room {
    constructor() {
        this.grid = generateRoomGrid();
        this.enemies = spawnEnemies();
    }

    draw() {
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (this.grid[r][c] === 1) {
                    ctx.fillStyle = "#333";
                } else {
                    ctx.fillStyle = "#1a1a1a";
                }
                ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
            }
        }
    }
}

function generateRoomGrid() {
    let room = [];

    for (let r = 0; r < ROWS; r++) {
        room[r] = [];
        for (let c = 0; c < COLS; c++) {
            if (r === 0 || r === ROWS - 1 ||
                c === 0 || c === COLS - 1) {
                room[r][c] = 1;
            } else {
                room[r][c] = Math.random() < 0.12 ? 1 : 0;
            }
        }
    }

    // carve space at doors
    room[7][0] = 0;
    room[7][COLS - 1] = 0;

    return room;
}

function spawnEnemies() {
    let e = [];
    const count = Math.floor(Math.random() * 3) + 1;

    for (let i = 0; i < count; i++) {
        e.push(new Enemy(
            Math.random() * (COLS - 2) + 1,
            Math.random() * (ROWS - 2) + 1
        ));
    }

    return e;
}

// ===============================
// DUNGEON LAYOUT (LEFT/RIGHT ROOMS)
// ===============================
const dungeonRooms = [];
for (let i = 0; i < 5; i++) {
    dungeonRooms.push(new Room());
}

let currentRoomIndex = 2;
let currentRoom = dungeonRooms[currentRoomIndex];

// ===============================
// MOVEMENT + COLLISION
// ===============================
function movePlayer(dt) {
    let dx = 0, dy = 0;

    if (keys["w"] || keys["ArrowUp"]) dy = -1;
    if (keys["s"] || keys["ArrowDown"]) dy = 1;
    if (keys["a"] || keys["ArrowLeft"]) dx = -1;
    if (keys["d"] || keys["ArrowRight"]) dx = 1;

    const mag = Math.hypot(dx, dy);
    if (mag > 0) {
        dx /= mag;
        dy /= mag;
    }

    let newX = player.x + dx * player.speed * dt;
    let newY = player.y + dy * player.speed * dt;

    // collision with walls
    if (!isWall(newX, player.y)) player.x = newX;
    if (!isWall(player.x, newY)) player.y = newY;

    handleRoomTransitions();
}

function isWall(x, y) {
    const r = Math.floor(y);
    const c = Math.floor(x);
    return currentRoom.grid[r][c] === 1;
}

// ===============================
// ROOM TRANSITION (Left/Right)
// ===============================
function handleRoomTransitions() {
    if (player.x < 0.5) {
        if (currentRoomIndex > 0) {
            currentRoomIndex--;
            currentRoom = dungeonRooms[currentRoomIndex];
            player.x = COLS - 1.5;
        }
    }

    if (player.x > COLS - 0.5) {
        if (currentRoomIndex < dungeonRooms.length - 1) {
            currentRoomIndex++;
            currentRoom = dungeonRooms[currentRoomIndex];
            player.x = 1.5;
        }
    }
}

// ===============================
// ATTACK SYSTEM
// ===============================
let attackDir = { x: 1, y: 0 };

function startAttack() {
    if (!player.attacking) {
        player.attacking = true;
        player.attackTimer = 150; // ms
        attackDir = getFacingDirection();
    }
}

function getFacingDirection() {
    if (keys["w"] || keys["ArrowUp"]) return { x: 0, y: -1 };
    if (keys["s"] || keys["ArrowDown"]) return { x: 0, y: 1 };
    if (keys["a"] || keys["ArrowLeft"]) return { x: -1, y: 0 };
    if (keys["d"] || keys["ArrowRight"]) return { x: 1, y: 0 };
    return attackDir;
}

// ===============================
// UPDATE + DRAW
// ===============================
function update(dt) {
    movePlayer(dt);

    // update attack timer
    if (player.attacking) {
        player.attackTimer -= dt;
        if (player.attackTimer <= 0) player.attacking = false;
    }

    // update enemies
    currentRoom.enemies = currentRoom.enemies.filter(e => e.hp > 0);

    for (const e of currentRoom.enemies) {
        e.update(dt);
    }
}

function draw() {
    currentRoom.draw();

    // draw enemies
    for (const e of currentRoom.enemies) {
        e.draw();
    }

    // draw player
    ctx.fillStyle = "cyan";
    ctx.fillRect(
        player.x * TILE - TILE / 2,
        player.y * TILE - TILE / 2,
        TILE * player.size,
        TILE * player.size
    );

    // draw attack flash
    if (player.attacking) {
        ctx.fillStyle = "yellow";
        ctx.fillRect(
            (player.x + attackDir.x) * TILE - TILE / 2,
            (player.y + attackDir.y) * TILE - TILE / 2,
            TILE, TILE
        );
    }

    // HUD
    ctx.fillStyle = "white";
    ctx.font = "20px monospace";
    ctx.fillText("HP: " + Math.floor(player.hp), 10, 20);
    ctx.fillText("Room: " + currentRoomIndex, 10, 45);
}

// ===============================
// GAME LOOP
// ===============================
let last = 0;
function loop(t) {
    let dt = t - last;
    last = t;

    update(dt);
    draw();

    if (player.hp <= 0) {
        ctx.fillStyle = "white";
        ctx.font = "40px monospace";
        ctx.fillText("GAME OVER", canvas.width / 2 - 100, canvas.height / 2);
    } else {
        requestAnimationFrame(loop);
    }
}
requestAnimationFrame(loop);
