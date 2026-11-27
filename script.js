import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
let basementActive = true;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x938354);scene.fog=new THREE.FogExp2(0x938354,.055);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.05,100);camera.rotation.order='YXZ';camera.position.set(0,1.65,0);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.appendChild(renderer.domElement);

function texture(type) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;

    const x = c.getContext('2d');

    let seed = 17;

    const rand = () =>
        ((seed = Math.imul(seed, 1664525)
        + 1013904223 | 0) >>> 0)
        / 4294967296;

    // Base colors
    x.fillStyle =
        type === 'wall' ? '#c2af69' :
        type === 'floor' ? '#8e8054' :
        '#bdbba7';

    x.fillRect(0, 0, 256, 256);

    // Surface grain
    for (let i = 0; i < 24000; i++) {
        x.fillStyle = rand() > 0.5
            ? '#ffffff12'
            : '#30280b18';

        x.fillRect(
            rand() * 256,
            rand() * 256,
            1 + rand() * 2,
            1 + rand() * 2
        );
    }

    // Repeating yellow wallpaper
    if (type === 'wall') {
        x.strokeStyle = '#88743b55';
        x.lineWidth = 1.5;

        for (let a = 16; a < 256; a += 32) {
            x.beginPath();
            x.moveTo(a, 0);
            x.lineTo(a, 256);
            x.stroke();

            for (let b = 16; b < 256; b += 32) {
                x.beginPath();
                x.ellipse(
                    a, b, 7, 12,
                    0, 0, Math.PI * 2
                );
                x.stroke();
            }
        }
    }

    // Damp carpet discoloration
    if (type === 'floor') {
        for (let i = 0; i < 25; i++) {
            const px = rand() * 256;
            const py = rand() * 256;
            const r = 8 + rand() * 35;

            const stain = x.createRadialGradient(
                px, py, 0, px, py, r
            );

            stain.addColorStop(0, '#42391d35');
            stain.addColorStop(1, '#42391d00');

            x.fillStyle = stain;
            x.fillRect(0, 0, 256, 256);
        }
    }

    // Suspended ceiling tiles
    if (type === 'ceiling') {
        x.strokeStyle = '#777568';
        x.lineWidth = 3;
        x.strokeRect(0, 0, 256, 256);

        x.strokeStyle = '#e0ddc8';
        x.lineWidth = 2;
        x.strokeRect(4, 4, 248, 248);
    }

    const t = new THREE.CanvasTexture(c);

    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;

    return t;
}
/* BUILD 002 — ENDLESS WORLD */
// BUILD 005D — Level system

let currentLevel = 0;

const levelNames = {
    0: "THE LOBBY",
    1: "THE HABITABLE ZONE",
    2: "PIPE DREAMS"
};// BUILD 006A.2 — Jump physics

let verticalVelocity = 0;
const gravity = 18;
const jumpStrength = 5.5;
const standingHeight = 1.65;
// BUILD 006A.3 — The Roof Glitch

let spacePresses = 0;
let lastSpacePress = 0;
let roofActive = false;
let roofEnd = 0;

const roofScene = new THREE.Scene();
roofScene.background = new THREE.Color(0x030305);
roofScene.fog = new THREE.FogExp2(0x030305, 0.045);

roofScene.add(new THREE.AmbientLight(0xffffff, 0.4));

const roofFloor = new THREE.Mesh(
    new THREE.BoxGeometry(100, 0.2, 100),
    new THREE.MeshStandardMaterial({
        color: 0x333333
    })
);

roofFloor.position.y = -0.1;
roofScene.add(roofFloor);

const smilers = new THREE.Group();
roofScene.add(smilers);

// Generate glowing Smiler faces
const faceCanvas = document.createElement('canvas');
faceCanvas.width = 256;
faceCanvas.height = 256;

const faceCtx = faceCanvas.getContext('2d');

faceCtx.fillStyle = 'white';

// Eyes
faceCtx.beginPath();
faceCtx.ellipse(75, 85, 13, 19, 0, 0, Math.PI * 2);
faceCtx.ellipse(181, 85, 13, 19, 0, 0, Math.PI * 2);
faceCtx.fill();

// Grin
faceCtx.beginPath();
faceCtx.moveTo(45, 130);
faceCtx.quadraticCurveTo(128, 190, 211, 130);
faceCtx.quadraticCurveTo(128, 245, 45, 130);
faceCtx.fill();

const faceTexture = new THREE.CanvasTexture(faceCanvas);

const faceMaterial = new THREE.SpriteMaterial({
    map: faceTexture,
    transparent: true,
    fog: false
});

for (let i = 0; i < 12; i++) {

    const face = new THREE.Sprite(faceMaterial);

    const angle = i / 12 * Math.PI * 2;
    const distance = 7 + Math.random() * 12;

    face.position.set(
        Math.sin(angle) * distance,
        1.8 + Math.random() * 0.8,
        Math.cos(angle) * distance
    );

    face.scale.set(1.4, 1.4, 1);

    smilers.add(face);
}

function enterRoof() {

    roofActive = true;
    roofEnd = performance.now() + 20000;

    spacePresses = 0;
    verticalVelocity = 0;

    keys.clear();

    camera.position.set(0, 1.65, 0);
    camera.rotation.set(0, 0, 0);

    anomalyPrompt.style.display = 'none';

    document.querySelector('#hud').textContent =
        "LEVEL 1 — LOCATION UNKNOWN";
}
function updateJump(dt) {
    const ground = maintenanceGround();

    verticalVelocity -= gravity * dt;

    camera.position.y += verticalVelocity * dt;
if (camera.position.y <= standingHeight + ground) {
    camera.position.y = standingHeight + ground;
        verticalVelocity = 0;

    }

    if (camera.position.y >= 2.65) {

        camera.position.y = 2.65;
        verticalVelocity = Math.min(verticalVelocity, 0);

    }
}document.addEventListener('keydown', event => {

    if (event.code !== 'Space') return;
console.log("SPACEBAR DETECTED");

    if (event.repeat || !menu.hidden ||
        noclipping || caught) return;

    event.preventDefault();
if (roofActive) return;

if (currentLevel === 1) {

    const now = performance.now();

    if (now - lastSpacePress > 600) {
        spacePresses = 0;
    }

    spacePresses++;
    lastSpacePress = now;

    if (spacePresses >= 5) {
        enterRoof();
        return;
    }
}
if (camera.position.y <= standingHeight + maintenanceGround() + 0.01) {

        verticalVelocity = jumpStrength;

    }

});
const CHUNK_SIZE = 32;
const RENDER_DISTANCE = 1;
const loadedChunks = new Map();
const walls = [];

const wallMat = new THREE.MeshStandardMaterial({
    map: texture('wall')
});
// BUILD 005A — Abnormal wall material

const anomalyMat = new THREE.MeshStandardMaterial({
    map: texture('wall'),
    color: 0x71684a,
    roughness: 1
});

// LEVEL 1 — Concrete textures

function concreteTexture() {

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#898989';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 20000; i++) {

        const shade = Math.random() > 0.5
            ? '#ffffff18'
            : '#00000018';

        ctx.fillStyle = shade;

        ctx.fillRect(
            Math.random() * 256,
            Math.random() * 256,
            1 + Math.random() * 3,
            1 + Math.random() * 3
        );
    }

    const tex = new THREE.CanvasTexture(canvas);

    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;

    return tex;
}

const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTexture(),
    roughness: 1
});

const concreteFloorTex = concreteTexture();
concreteFloorTex.repeat.set(16, 16);

const concreteFloorMat = new THREE.MeshStandardMaterial({
    map: concreteFloorTex,
    color: 0x999999,
    roughness: 0.95
});// BUILD 006A.1 — Garage materials

const garageYellow = new THREE.MeshStandardMaterial({
    color: 0xb5a044,
    roughness: 1
});

const garageBlack = new THREE.MeshStandardMaterial({
    color: 0x222222,
    roughness: 1
});

const garagePipe = new THREE.MeshStandardMaterial({
    color: 0x555b5e,
    roughness: 0.8,
    metalness: 0.3
});

const garageWhite = new THREE.MeshStandardMaterial({
    color: 0xbcbcbc,
    roughness: 1
});

const garageSignCache = new Map();

function garageSign(text) {

    if (garageSignCache.has(text)) {
        return garageSignCache.get(text);
    }

    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;

    const ctx = c.getContext('2d');

    ctx.fillStyle = '#303638';
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = '#aaaaaa';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 246, 118);

    ctx.fillStyle = '#dddddd';
    ctx.font = 'bold 32px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 64);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    const mat = new THREE.MeshStandardMaterial({
        map: tex
    });

    garageSignCache.set(text, mat);

    return mat;
}// BUILD 006B — Supply crates

const openedCrates = new Set();
// BUILD 006C — Inventory storage

const lootedCrates = new Set();
// BUILD 006D — Player statistics

let health = 100;
let hydration = 100;
let hunger = 100;
let energy = 100;
let battery = 100;
let survivalWarning = "";
function useItem(item) {
    if (!inventory[item]) return;

    if (item === "Almond Water") {
        if (hydration === 100 && health === 100) return;
        hydration = Math.min(100, hydration + 30);
        health = Math.min(100, health + 10);
    }

    else if (item === "Energy Bar") {
        if (hunger === 100 && energy === 100) return;
        hunger = Math.min(100, hunger + 35);
        energy = Math.min(100, energy + 25);
    }

    else if (item === "Flashlight Batteries") {
        if (battery === 100) return;
        battery = 100;
    }

    else return;

    inventory[item]--;
    updateInventory();
    updateSurvivalHUD();
}
const inventory = {
    "Almond Water": 0,
    "Flashlight Batteries": 0,
    "Energy Bar": 0
};

const itemIcons = {
    "Almond Water": "🥛",
    "Flashlight Batteries": "🔋",
    "Energy Bar": "🍫"
};

function collectItem(item) {

    if (!(item in inventory)) return;

    inventory[item]++;

    updateInventory();
}
const crateWood = new THREE.MeshStandardMaterial({
    color: 0x80603b,
    roughness: 1
});

const crateTrim = new THREE.MeshStandardMaterial({
    color: 0x49351f,
    roughness: 1
});

const crateRay = new THREE.Raycaster();
crateRay.far = 3;

let activeCrate = null;
const anomalies = [];

// BUILD 005B — Anomaly interaction

const anomalyRay = new THREE.Raycaster();
anomalyRay.far = 3;

let activeAnomaly = null;
let investigatedAnomaly = null;

// BUILD 005C — Noclip transition

let noclipping = false;

const noclipScreen = document.createElement('div');

noclipScreen.style.cssText = `
    position: fixed;
    inset: 0;
    background: black;
    color: white;
    z-index: 9998;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: monospace;
    opacity: 0;
    pointer-events: none;
    transition: opacity 1s;
`;

document.body.appendChild(noclipScreen);

function beginNoclip() {

    if (noclipping) return;

    noclipping = true;
    keys.clear();

    anomalyPrompt.style.display = 'none';

    noclipScreen.textContent = "SIGNAL UNSTABLE";

    renderer.domElement.style.transition =
        'filter 1s';

    renderer.domElement.style.filter =
        'blur(8px) contrast(1.8)';

    noclipScreen.style.opacity = '1';

setTimeout(() => {

    switchLevel(1);

    noclipScreen.textContent =
        "LEVEL 1 — THE HABITABLE ZONE";

}, 1500);
    setTimeout(() => {

        renderer.domElement.style.filter = 'none';
        noclipScreen.style.opacity = '0';

    }, 3000);

    setTimeout(() => {

        noclipping = false;
        keys.clear();

    }, 4000);
}

const anomalyPrompt = document.createElement('div');

anomalyPrompt.style.cssText = `
    position: fixed;
    bottom: 18%;
    left: 50%;
    transform: translateX(-50%);
    color: white;
    background: rgba(0,0,0,0.65);
    padding: 12px 20px;
    font-family: monospace;
    text-align: center;
    z-index: 20;
    pointer-events: none;
    display: none;
`;

document.body.appendChild(anomalyPrompt);

function updateAnomalyInteraction() {

    activeAnomaly = null;
    anomalyPrompt.style.display = 'none';
if (!menu.hidden || noclipping) return;

    camera.updateMatrixWorld(true);

    anomalyRay.setFromCamera(
        new THREE.Vector2(0, 0),
        camera
    );

    const groups = Array.from(
        loadedChunks.values(),
        chunk => chunk.group
    );

    const hits = anomalyRay.intersectObjects(
        groups, true
    );

    if (hits.length === 0) return;

    activeAnomaly = anomalies.find(
        anomaly => anomaly.mesh === hits[0].object
    ) || null;

    if (activeAnomaly) {

        anomalyPrompt.style.display = 'block';

        anomalyPrompt.textContent =
            investigatedAnomaly === activeAnomaly
            ? "[E] Noclip through anomaly"
            : "[E] Investigate anomaly";
    }
}

document.addEventListener('keydown', event => {

    if (event.code !== 'KeyE') return;
    if (event.repeat || !menu.hidden) return;


    updateAnomalyInteraction();

    if (!activeAnomaly) return;
if (noclipping) return;

if (investigatedAnomaly === activeAnomaly) {
    beginNoclip();
    return;
}
    investigatedAnomaly = activeAnomaly;

    anomalyPrompt.textContent =
        "[E] Noclip through anomaly";
});

const floorTex = texture('floor');
floorTex.repeat.set(16, 16);

const ceilingTex = texture('ceiling');
ceilingTex.repeat.set(16, 16);

const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex
});

const ceilingMat = new THREE.MeshStandardMaterial({
    map: ceilingTex
});

const lampMat = new THREE.MeshBasicMaterial({
    color: 0xfff6d5
});

function getChunk(x, z) {
    return {
        x: Math.floor(x / CHUNK_SIZE),
        z: Math.floor(z / CHUNK_SIZE)
    };
}

function generateChunk(cx, cz) {
    const key = `${cx},${cz}`;

    if (loadedChunks.has(key)) return;

    const group = new THREE.Group();
    const chunkWalls = [];
const chunkAnomalies = [];

const hasAnomaly =
    (Math.imul(cx, 73856093) ^
     Math.imul(cz, 19349663)) % 8 === 0
    && !(cx === 0 && cz === 0);

let anomalyPlaced = false;
    let seed = (
        Math.imul(cx, 73856093) ^
        Math.imul(cz, 19349663) ^
        93
    ) >>> 0;

    function random() {
        seed = (
            Math.imul(seed, 1664525) +
            1013904223
        ) >>> 0;

        return seed / 4294967296;
    }

    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;

    function box(w, h, d, x, y, z, mat) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            mat
        );

        mesh.position.set(x, y, z);
        group.add(mesh);

        return mesh;
    }

function wall(x, z, w, d) {

const abnormal =
    currentLevel === 0 &&
    hasAnomaly &&
    !anomalyPlaced;


    const mesh = box(
        w, 3, d, x, 1.5, z,
 currentLevel === 1
    ? concreteMat
    : (abnormal ? anomalyMat : wallMat)
    );

    if (abnormal) {

        anomalyPlaced = true;

        const anomaly = { x, z, w, d, mesh };

        anomalies.push(anomaly);
        chunkAnomalies.push(anomaly);
    }

    const collider = { x, z, w, d };

    walls.push(collider);
    chunkWalls.push(collider);
}
// BUILD 006H — Pipe Dreams

if (currentLevel === 2) {

    // Main tunnel runs along the Z axis.
    const branch = cz % 3 === 1 || cz % 3 === -1;
    const branchRight = cz % 2 === 0;

    box(32,0.15,32,startX+16,-0.075,startZ+16,concreteFloorMat);
    box(32,0.15,32,startX+16,3.075,startZ+16,concreteMat);

    // Solid industrial walls with occasional openings.
    for (let x = 0; x < 32; x += 2) {
        for (let z = 0; z < 32; z += 2) {

            const wx = startX + x + 1;
            const wz = startZ + z + 1;

            const mainTunnel = Math.abs(wx) < 2;

            const sideTunnel =
                branch &&
                Math.abs(z - 16) <= 1 &&
                (branchRight ? wx > 0 : wx < 0);

            if (mainTunnel || sideTunnel) {

                // Ceiling lights
                if (z % 8 === 0 && mainTunnel) {
                    box(
                        0.7,0.08,0.35,
                        wx,2.95,wz,
                        lampMat
                    );
                }

                continue;
            }

            box(2,3,2,wx,1.5,wz,concreteMat);

            const collider = {
                x: wx,
                z: wz,
                w: 2,
                d: 2
            };

            walls.push(collider);
            chunkWalls.push(collider);
        }
    }

    // Pipes along the main tunnel walls.
    for (const side of [-1,1]) {
        if (Math.floor(side / 32) !== cx) continue;

        for (const height of [0.5,1.2,2.5]) {

            const pipe = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.13,0.13,32,8
                ),
                garagePipe
            );

            pipe.rotation.x = Math.PI / 2;

            pipe.position.set(
                side * 1.85,
                height,
                startZ + 16
            );

            group.add(pipe);
        }
    }

    scene.add(group);

    loadedChunks.set(key,{
        group,
        walls: chunkWalls,
        anomalies: chunkAnomalies,
        cx,
        cz
    });

    return;
}// BUILD 006H.1 — Maintenance facility

if (currentLevel === 1 && cx === 0 && cz === 0) {

    function slab(x1,x2,z1,z2) {
        box(
            x2-x1, .15, z2-z1,
            (x1+x2)/2, -.075, (z1+z2)/2,
            concreteFloorMat
        );
    }

    slab(0,32,0,4);
    slab(0,32,16,32);
    slab(0,4,4,16);
    slab(11,32,4,16);
    slab(8,11,4,12);

    // Descending ramp
    const ramp = box(
        4,.15,Math.hypot(8,2),
        6,-1.075,8,
        concreteFloorMat
    );

    ramp.rotation.x = Math.atan2(2,8);

    // Lower landing and employee passage
    box(
        7,.15,4,
        7.5,-2.075,14,
        concreteFloorMat
    );

    function barrier(x,z,w,d) {

        box(w,5,d,x,.5,z,concreteMat);

        const b = {x,z,w,d};

        walls.push(b);
        chunkWalls.push(b);
    }

    barrier(3.9,10,.2,12);
    barrier(8.1,8,.2,8);
    barrier(9.5,11.9,3,.2);
    barrier(9.5,16.1,3,.2);

    box(32,.15,32,16,3.075,16,concreteMat);

    scene.add(group);

    loadedChunks.set(key,{
        group,
        walls:chunkWalls,
        anomalies:chunkAnomalies,
        cx,
        cz
    });

    return;
}
    // Floor
    box(
        CHUNK_SIZE, 0.15, CHUNK_SIZE,
        startX + CHUNK_SIZE / 2,
        -0.075,
        startZ + CHUNK_SIZE / 2,
        currentLevel === 1 ? concreteFloorMat : floorMat
    );

    // Ceiling
    box(
        CHUNK_SIZE, 0.15, CHUNK_SIZE,
        startX + CHUNK_SIZE / 2,
        3.075,
        startZ + CHUNK_SIZE / 2,
        currentLevel === 1 ? concreteMat : ceilingMat
    );

    // Generate walls and lights
    for (let x = 4; x < CHUNK_SIZE; x += 8) {
        for (let z = 4; z < CHUNK_SIZE; z += 8) {

            const wx = startX + x;
            const wz = startZ + z;

            if (currentLevel === 0 && random() < 0.72) {
                wall(
                    wx + 2, wz,
                    0.22, 3 + random() * 3
                );
            }

           if (currentLevel === 0 && random() < 0.72) {
                wall(
                    wx, wz + 2,
                    3 + random() * 3, 0.22
                );
            }

            box(
                2.5, 0.06, 0.65,
                wx, 2.96, wz,
                lampMat
            );
        }
    }
// LEVEL 1 — Support pillars

if (currentLevel === 1) {

    for (let x = 8; x < CHUNK_SIZE; x += 16) {

        for (let z = 8; z < CHUNK_SIZE; z += 16) {

            const px = startX + x;
            const pz = startZ + z;

            box(
                0.9, 3, 0.9,
                px, 1.5, pz,
                concreteMat
            );

            const collider = {
                x: px,
                z: pz,
                w: 0.9,
                d: 0.9
            };

            walls.push(collider);
            chunkWalls.push(collider);
        }
    }
}
// BUILD 006A.1 — Parking garage generation

if (currentLevel === 1) {

    // Parking spaces and wheel stops
    for (let x = 2; x <= 30; x += 4) {

        for (const z of [4, 28]) {

            box(
                0.09, 0.012, 5,
                startX + x, 0.008, startZ + z,
                garageYellow
            );

            if (x < 30) {

                box(
                    2.2, 0.12, 0.25,
                    startX + x + 2,
                    0.06,
                    startZ + z + (z === 4 ? -2 : 2),
                    concreteMat
                );

            }
        }
    }

    // Directional floor arrows
    for (const x of [8, 24]) {

        const ax = startX + x;
        const az = startZ + 16;

        box(
            2.5, 0.012, 0.18,
            ax, 0.008, az,
            garageWhite
        );

        for (const side of [-1, 1]) {

            const arrow = box(
                1, 0.012, 0.18,
                ax + 1,
                0.008,
                az + side * 0.32,
                garageWhite
            );

            arrow.rotation.y =
                side * Math.PI / 4;
        }
    }

    // Pillar safety stripes and numbers
    for (let x = 8; x < CHUNK_SIZE; x += 16) {

        for (let z = 8; z < CHUNK_SIZE; z += 16) {

            const px = startX + x;
            const pz = startZ + z;

            for (let i = 0; i < 6; i++) {

                box(
                    0.92, 0.16, 0.92,
                    px, 0.35 + i * 0.16, pz,
                    i % 2 === 0
                        ? garageYellow
                        : garageBlack
                );

            }

            const number =
                1 + Math.floor(x / 16) * 2
                + Math.floor(z / 16);

            box(
                0.65, 0.32, 0.025,
                px, 1.85, pz + 0.47,
                garageSign("P-" + number)
            );

        }
    }

    // Exposed ceiling pipes
    for (const z of [12, 20]) {

        const pipe = new THREE.Mesh(
            new THREE.CylinderGeometry(
                0.09, 0.09, CHUNK_SIZE, 8
            ),
            garagePipe
        );

        pipe.rotation.z = Math.PI / 2;

        pipe.position.set(
            startX + CHUNK_SIZE / 2,
            2.78,
            startZ + z
        );

        group.add(pipe);
    }

    // Occasional dividing walls
    if (random() < 0.35) {

        const wx = startX + 16;
        const wz = startZ + 5;

        box(
            6, 3, 0.25,
            wx, 1.5, wz,
            concreteMat
        );

        const collider = {
            x: wx,
            z: wz,
            w: 6,
            d: 0.25
        };

        walls.push(collider);
        chunkWalls.push(collider);
    }

    // Overhead parking signs
    if (random() < 0.5) {

        box(
            2.4, 0.45, 0.06,
            startX + 16,
            2.55,
            startZ + 12,
            garageSign("PARKING >")
        );

    }

    // Occasional blocked parking ramps
    if (random() < 0.15) {

        const rx = startX + 27;
        const rz = startZ + 16;

        const ramp = box(
            4, 0.2, 6,
            rx, 0.65, rz,
            concreteMat
        );

        ramp.rotation.x = -0.2;

        box(
            4, 2.2, 0.25,
            rx, 1.1, rz - 3,
            concreteMat
        );

        const collider = {
            x: rx,
            z: rz,
            w: 4,
            d: 6
        };

        walls.push(collider);
        chunkWalls.push(collider);

        box(
            3, 0.45, 0.08,
            rx, 2.4, rz + 3,
            garageSign("CLOSED")
        );

    }

}// Generate Level 1 supply crates

if (currentLevel === 1 &&
(random() < 0.4 || (cx === 0 && cz === -1))) {

    const x = startX + 12;
    const z = startZ + 8;

    const crate = new THREE.Group();

    crate.position.set(x, 0, z);

    crate.userData.crate = true;
    crate.userData.id = key;

    const supplies = [
        "Almond Water",
        "Flashlight Batteries",
        "Energy Bar",
        "Empty"
    ];

    crate.userData.loot =
        supplies[Math.floor(random() * supplies.length)];

    function plank(w, h, d, px, py, pz, mat) {

        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            mat
        );

        mesh.position.set(px, py, pz);
        crate.add(mesh);

        return mesh;
    }

    // Wooden base and sides
    plank(1, 0.12, 1, 0, 0.06, 0, crateWood);

    for (const side of [-1, 1]) {

        plank(1, 0.8, 0.12,
            0, 0.45, side * 0.44, crateWood);

        plank(0.12, 0.8, 1,
            side * 0.44, 0.45, 0, crateWood);

        for (const h of [0.15, 0.7]) {

            plank(1.04, 0.1, 0.04,
                0, h, side * 0.51, crateTrim);
        }
    }

    const lid = plank(
        1.06, 0.12, 1.06,
        0, 0.9, 0, crateWood
    );

    crate.userData.lid = lid;
// Physical crate contents

const loot = crate.userData.loot;

if (loot !== "Empty") {

    const itemModel = new THREE.Group();

    const itemMaterial = new THREE.MeshStandardMaterial({
        color:
            loot === "Almond Water" ? 0xe3dfc8 :
            loot === "Flashlight Batteries" ? 0x444444 :
            0xb77932
    });

    const geometry =
        loot === "Energy Bar"
        ? new THREE.BoxGeometry(0.32, 0.09, 0.14)
        : new THREE.CylinderGeometry(
            0.09, 0.09, 0.32, 12
        );

    const itemMesh = new THREE.Mesh(
        geometry,
        itemMaterial
    );

    itemMesh.position.y = 0.3;

    itemModel.add(itemMesh);

    if (loot === "Almond Water") {

        const cap = new THREE.Mesh(
            new THREE.CylinderGeometry(
                0.055, 0.055, 0.05, 12
            ),
            new THREE.MeshStandardMaterial({
                color: 0x4488aa
            })
        );

        cap.position.y = 0.48;

        itemModel.add(cap);
    }

    itemModel.visible =
        openedCrates.has(key) &&
        !lootedCrates.has(key);

    crate.userData.itemModel = itemModel;

    crate.add(itemModel);
}
    lid.visible = !openedCrates.has(key);

    group.add(crate);

    const collider = {
        x: x,
        z: z,
        w: 1.06,
        d: 1.06
    };

    walls.push(collider);
    chunkWalls.push(collider);
}
scene.add(group);
loadedChunks.set(key, {
    group,
    walls: chunkWalls,
    anomalies: chunkAnomalies,
    cx,
    cz
});
}

function unloadChunk(key) {
    const chunk = loadedChunks.get(key);

    if (!chunk) return;

    scene.remove(chunk.group);

    chunk.group.traverse(object => {
        if (object.isMesh) {
            object.geometry.dispose();
        }
    });

    for (const collider of chunk.walls) {
        const index = walls.indexOf(collider);

        if (index !== -1) {
            walls.splice(index, 1);
        }
    }
for (const anomaly of chunk.anomalies) {

    const index = anomalies.indexOf(anomaly);

    if (index !== -1) {
        anomalies.splice(index, 1);
    }
}
    loadedChunks.delete(key);
}

function updateChunks() {
    const current = getChunk(
        camera.position.x,
        camera.position.z
    );

    // Load nearby chunks
    for (
        let x = -RENDER_DISTANCE;
        x <= RENDER_DISTANCE;
        x++
    ) {
        for (
            let z = -RENDER_DISTANCE;
            z <= RENDER_DISTANCE;
            z++
        ) {
            generateChunk(
                current.x + x,
                current.z + z
            );
        }
    }

    // Unload distant chunks
    for (const [key, chunk] of loadedChunks) {
        if (
            Math.abs(chunk.cx - current.x)
                > RENDER_DISTANCE ||
            Math.abs(chunk.cz - current.z)
                > RENDER_DISTANCE
        ) {
            unloadChunk(key);
        }
    }
}

// BUILD 005D — Switch levels

function switchLevel(level) {

    if (!(level in levelNames)) return;

    for (const key of Array.from(loadedChunks.keys())) {
        unloadChunk(key);
    }

    currentLevel = level;

    camera.position.set(0, 1.65, 0);
    camera.rotation.set(0, 0, 0);

    bacteria.visible = false;
    bacteriaState = "WANDERING";

    activeAnomaly = null;
    investigatedAnomaly = null;

    if (level === 2) {

    scene.background.set(0x211b16);
    scene.fog.color.set(0x211b16);
    scene.fog.density = 0.09;

    light.color.set(0xff9944);

} else if (level === 1) {

        scene.background.set(0x45494b);
        scene.fog.color.set(0x45494b);
        scene.fog.density = 0.065;

        light.color.set(0xe1e8ff);

    } else {

        scene.background.set(0x938354);
        scene.fog.color.set(0x938354);
        scene.fog.density = 0.055;

        light.color.set(0xffefc2);
    }

    updateChunks();

    previousChunk = getChunk(
        camera.position.x,
        camera.position.z
    );

    const hud = document.querySelector('#hud');

    hud.innerHTML =
        `LEVEL ${currentLevel} · ${levelNames[currentLevel]}
        <span id="pos"></span>`;
}

// Global lighting
scene.add(
    new THREE.HemisphereLight(
        0xfff4cd,
        0x70613c,
        1.6
    )
);

// Generate starting environment
updateChunks();

let previousChunk = getChunk(
    camera.position.x,
    camera.position.z
);
const light=new THREE.PointLight(0xffefc2,14,13,1.5);scene.add(light);
// BUILD 006A — Flashlight

let flashlightOn = false;

const flashlight = new THREE.SpotLight(
    0xfff8e7,
    45,
    35,
    Math.PI / 7,
    0.45,
    1.5
);

flashlight.position.set(0.15, -0.15, 0);

flashlight.target.position.set(0, 0, -10);

camera.add(flashlight);
camera.add(flashlight.target);

scene.add(camera);

flashlight.visible = false;
const flashlightIndicator =
    document.createElement('div');

flashlightIndicator.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    color: white;
    background: rgba(0,0,0,0.5);
    padding: 10px;
    font-family: monospace;
    z-index: 20;
    pointer-events: none;
`;

flashlightIndicator.textContent =
    "[F] FLASHLIGHT: OFF";

document.body.appendChild(flashlightIndicator);
document.addEventListener('keydown', event => {

    if (event.code !== 'KeyF') return;

    if (event.repeat || !menu.hidden ||
        noclipping || caught) return;
if (battery <= 0) return;
    flashlightOn = !flashlightOn;

    flashlight.visible = flashlightOn;

    flashlightIndicator.textContent =
        "[F] FLASHLIGHT: " +
        (flashlightOn ? "ON" : "OFF");

});
// BUILD 004 — THE BACTERIA V2

const bacteria = new THREE.Group();

const bacteriaMat = new THREE.MeshStandardMaterial({
    color: 0x080908,
    roughness: 1
});

function strand(points, radius) {
    const curve = new THREE.CatmullRomCurve3(
        points.map(p => new THREE.Vector3(...p))
    );

    const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(
            curve, 24, radius, 5, false
        ),
        bacteriaMat
    );

    bacteria.add(mesh);
}

// Main body structure
const skeleton = [
    [[0,1.1,0],[-0.18,1.7,0],[0.1,2.4,0]],
    [[0,1.1,0],[-0.4,0.6,0.1],[-0.3,0,0]],
    [[0,1.1,0],[0.4,0.7,-0.1],[0.5,0,0]],
    [[-0.18,1.7,0],[-0.8,1.3,0],[-0.9,0.3,0.2]],
    [[-0.18,1.7,0],[0.7,1.5,0],[1.0,0.6,-0.2]]
];

// Wrap each limb in tangled strands
for (const limb of skeleton) {
    for (let i = 0; i < 9; i++) {
        const points = limb.map(p => [
            p[0] + (Math.random()-0.5)*0.16,
            p[1] + (Math.random()-0.5)*0.12,
            p[2] + (Math.random()-0.5)*0.16
        ]);

        strand(points, 0.012 + Math.random()*0.018);
    }
}

// Irregular tangled head
for (let i = 0; i < 35; i++) {
    strand([
        [0.1,2.25,0],
        [
            (Math.random()-0.5)*0.55,
            2.4+Math.random()*0.25,
            (Math.random()-0.5)*0.4
        ],
        [
            (Math.random()-0.5)*0.4,
            2.2+Math.random()*0.4,
            (Math.random()-0.5)*0.4
        ]
    ], 0.015);
}

bacteria.position.set(0,0,-5);

scene.add(bacteria);

// BUILD 004D — Rare encounters

bacteria.visible = false;

let encounterTimer = 10 + Math.random() * 15;

function updateEncounter(dt) {

    encounterTimer -= dt;

    if (encounterTimer > 0) return;

    if (bacteria.visible) {

        bacteria.visible = false

        encounterTimer = 10 + Math.random() * 15;

    } else {

        // Find an open spawn location
        for (let i = 0; i < 30; i++) {

            const angle = Math.random() * Math.PI * 2;
          const distance = 6 + Math.random() * 4;

            const x = camera.position.x +
                Math.sin(angle) * distance;

            const z = camera.position.z +
                Math.cos(angle) * distance;

            if (!blocked(x, z)) {

                bacteria.position.set(x, 0, z);

                bacteria.visible = true;

                encounterTimer =
                    40 + Math.random() * 20;

                return;
            }
        }

        // Try again if no open location was found
        encounterTimer = 5;
    }
}
// BUILD 004F — Encounter consequences

let caught = false;
let encounterCount = 0;

const encounterScreen = document.createElement('div');

encounterScreen.style.cssText = `
    position: fixed;
    inset: 0;
    background: black;
    color: white;
    z-index: 9999;
    display: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-family: monospace;
`;

encounterScreen.innerHTML = `
    <h1>SIGNAL LOST</h1>
    <p id="encounterCount"></p>
    <button id="restartExploration">
        Restart exploration
    </button>
`;

document.body.appendChild(encounterScreen);

function updateConsequences() {

    if (caught || !bacteria.visible) return;

    const distance = Math.hypot(
        camera.position.x - bacteria.position.x,
        camera.position.z - bacteria.position.z
    );

    if (distance <= 2) {

        caught = true;
        encounterCount++;

        bacteria.visible = false;

        document.exitPointerLock();

        encounterScreen.style.display = 'flex';

        document.querySelector('#encounterCount')
            .textContent = "Failed attempts: " + encounterCount;
    }
}

document.querySelector('#restartExploration')
    .addEventListener('click', () => {

        switchLevel(0);

        encounterTimer = 10 + Math.random() * 15;

        caught = false;

        encounterScreen.style.display = 'none';

        renderer.domElement.requestPointerLock();
    });
// BUILD 004C — Bacteria movement AI

let bacteriaDirection = Math.random() * Math.PI * 2;
let bacteriaTimer = 0;
let bacteriaState = "WANDERING";

function updateBacteria(dt) {

    const p = bacteria.position;

    const dx = camera.position.x - p.x;
    const dz = camera.position.z - p.z;

    const distance = Math.hypot(dx, dz);

    let speed = 0.8;

    if (distance < 12 && distance > 2) {

        // Follow nearby player
        bacteriaState = "FOLLOWING";

        bacteriaDirection = Math.atan2(dx, dz);

        speed = 2.4;

    } else if (distance <= 2) {

        bacteriaState = "IDLE";
        speed = 0;

    } else {

        // Wander through the Backrooms
        bacteriaState = "WANDERING";

        bacteriaTimer -= dt;

        if (bacteriaTimer <= 0) {

            bacteriaDirection +=
                (Math.random() - 0.5) * Math.PI;

            bacteriaTimer = 2 + Math.random() * 4;
        }
    }

    const nextX =
        p.x + Math.sin(bacteriaDirection) * speed * dt;

    const nextZ =
        p.z + Math.cos(bacteriaDirection) * speed * dt;

    if (!blocked(nextX, nextZ)) {

        p.x = nextX;
        p.z = nextZ;

    } else {

        bacteriaDirection += Math.PI / 2;
        bacteriaTimer = 0;
    }

    bacteria.rotation.y = bacteriaDirection;
}
// BUILD 004B — Bacteria animation

function animateBacteria(now) {
    const t = now / 1000;

    // Irregular body swaying
    bacteria.rotation.z =
        Math.sin(t * 1.7) * 0.045;

    bacteria.rotation.x =
        Math.sin(t * 2.3) * 0.035;

    // Uneven body movement
    bacteria.scale.y =
        1 + Math.sin(t * 3) * 0.025;

    // Sudden twitches
    const twitch =
        Math.pow(Math.max(0, Math.sin(t * 1.2)), 20);

    bacteria.rotation.z += twitch * 0.09;

    // Individual strand movement
    bacteria.children.forEach((mesh, i) => {
        mesh.rotation.x =
            Math.sin(t * 2 + i) * 0.018;

        mesh.rotation.z =
            Math.cos(t * 1.5 + i) * 0.018;
    });
}



// BUILD 004E — AUDIO OVERHAUL

let audioContext;
let masterGain;
let humGain;
let creatureGain;
let creaturePan;
let noiseBuffer;

let footstepTimer = 0;
let previousAudioPosition = camera.position.clone();

// Volume control
const volumeLabel = document.createElement('p');
volumeLabel.textContent = 'Game volume: ';

const volumeSlider = document.createElement('input');
volumeSlider.type = 'range';
volumeSlider.min = 0;
volumeSlider.max = 100;
volumeSlider.value = 20;

volumeLabel.appendChild(volumeSlider);
document.querySelector('#menu').appendChild(volumeLabel);

volumeSlider.addEventListener('input', () => {
    if (masterGain) {
        masterGain.gain.value = volumeSlider.value / 100;
    }
});

function startAmbience() {

    if (audioContext) {
        audioContext.resume();
        return;
    }

    audioContext = new AudioContext();

    masterGain = audioContext.createGain();
    masterGain.gain.value = volumeSlider.value / 100;
    masterGain.connect(audioContext.destination);

    // Fluorescent hum
    humGain = audioContext.createGain();
    humGain.gain.value = 0;
    humGain.connect(masterGain);

    [120, 240, 360].forEach(frequency => {
        const oscillator = audioContext.createOscillator();

        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;

        oscillator.connect(humGain);
        oscillator.start();
    });

    // Noise generator for footsteps
    noiseBuffer = audioContext.createBuffer(
        1,
        audioContext.sampleRate,
        audioContext.sampleRate
    );

    const data = noiseBuffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    // Bacteria growl
    creatureGain = audioContext.createGain();
    creatureGain.gain.value = 0;

    creaturePan = audioContext.createStereoPanner();

    creatureGain.connect(creaturePan);
    creaturePan.connect(masterGain);

    [55, 83, 117].forEach(frequency => {

        const growl = audioContext.createOscillator();

        growl.type = 'sawtooth';
        growl.frequency.value = frequency;

        const filter = audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 650;

        growl.connect(filter);
        filter.connect(creatureGain);

        growl.start();
    });

    audioContext.resume();
}

function playFootstep() {

    const source = audioContext.createBufferSource();
    source.buffer = noiseBuffer;

    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 450;

    const gain = audioContext.createGain();
    const t = audioContext.currentTime;

    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    source.start();
    source.stop(t + 0.16);
}

function updateAudio(dt, now) {

    if (!audioContext) return;

    const playing =
        document.pointerLockElement === renderer.domElement;

    const t = audioContext.currentTime;

    // Ambient fluorescent hum
    humGain.gain.setTargetAtTime(
        playing ? 0.035 : 0,
        t,
        0.05
    );

    // Creature sound ONLY when following
    const following =
        playing &&
        bacteria.visible &&
        bacteriaState === "FOLLOWING";

    const distance =
        camera.position.distanceTo(bacteria.position);

    const volume = following
        ? 0.12 / (1 + distance * 0.25)
        : 0;

    creatureGain.gain.setTargetAtTime(
        volume * (0.8 + Math.sin(now * 0.015) * 0.2),
        t,
        0.05
    );

    // Directional creature audio
    const dx = bacteria.position.x - camera.position.x;
    const dz = bacteria.position.z - camera.position.z;
    const angle = camera.rotation.y;

    creaturePan.pan.value = THREE.MathUtils.clamp(
        (dx * Math.cos(angle) - dz * Math.sin(angle))
        / Math.max(distance, 1),
        -1, 1
    );

    // Footsteps only during actual movement
    const moved =
        camera.position.distanceTo(previousAudioPosition);

    previousAudioPosition.copy(camera.position);

    if (playing && moved > 0.001) {

        footstepTimer -= dt;

        if (footstepTimer <= 0) {
            playFootstep();
            footstepTimer = 0.42;
        }

    } else {
        footstepTimer = 0;
    }
}

document.querySelector('#start')
    .addEventListener('click', startAmbience);

// Silence everything when leaving gameplay
document.addEventListener('pointerlockchange', () => {

    if (!audioContext) return;

    const playing =
        document.pointerLockElement === renderer.domElement;

    masterGain.gain.setTargetAtTime(
        playing ? volumeSlider.value / 100 : 0,
        audioContext.currentTime,
        0.03
    );
});

// END OF AUDIO SYSTEM

// BUILD 006B — Crate interaction

const cratePrompt = document.createElement('div');

cratePrompt.style.cssText = `
    position: fixed;
    bottom: 18%;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0,0,0,0.75);
    color: white;
    padding: 12px 20px;
    font-family: monospace;
    z-index: 20;
    pointer-events: none;
    display: none;
`;

document.body.appendChild(cratePrompt);

function updateCrateInteraction() {

    activeCrate = null;
    cratePrompt.style.display = 'none';

    if (currentLevel !== 1 ||
        !menu.hidden ||
        noclipping ||
        roofActive ||
        caught) return;

    camera.updateMatrixWorld(true);

    crateRay.setFromCamera(
        new THREE.Vector2(0, 0),
        camera
    );

    const groups = Array.from(
        loadedChunks.values(),
        chunk => chunk.group
    );

    const hits = crateRay.intersectObjects(groups, true)
        .filter(hit => hit.object.visible);

    if (!hits.length) return;

    let object = hits[0].object;

    while (object && !object.userData.crate) {
        object = object.parent;
    }

    if (!object) return;

    activeCrate = object;

    cratePrompt.style.display = 'block';

const id = object.userData.id;

if (lootedCrates.has(id)) {

    cratePrompt.textContent = "CRATE EMPTY";

} else if (openedCrates.has(id)) {

    cratePrompt.textContent =
        object.userData.loot === "Empty"
        ? "CRATE EMPTY"
        : "[E] Collect " + object.userData.loot;

} else {

    cratePrompt.textContent =
        "[E] Open supply crate";
}
}

document.addEventListener('keydown', event => {

    if (event.code !== 'KeyE' || event.repeat) return;

    updateCrateInteraction();

    if (!activeCrate) return;

const crate = activeCrate;
const id = crate.userData.id;

if (!openedCrates.has(id)) {

    openedCrates.add(id);

    crate.userData.lid.visible = false;

    if (crate.userData.itemModel) {
        crate.userData.itemModel.visible = true;
    }

} else if (!lootedCrates.has(id)) {

    const item = crate.userData.loot;

    if (item !== "Empty") {

        collectItem(item);

        lootedCrates.add(id);

        if (crate.userData.itemModel) {
            crate.userData.itemModel.visible = false;
        }
    }
}

updateCrateInteraction();
});

const menu=document.querySelector('#menu'),status=document.querySelector('#status');status.textContent='Environment ready';document.querySelector('#start').onclick=()=>{renderer.domElement.requestPointerLock()};document.addEventListener('pointerlockchange',()=>{menu.hidden=document.pointerLockElement===renderer.domElement;keys.clear()});document.addEventListener('pointerlockerror',()=>status.textContent='Mouse capture failed. Open the game in a normal browser tab.');
const keys=new Set();addEventListener('keydown',e=>keys.add(e.code));addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());document.addEventListener('mousemove',e=>{if(!menu.hidden)return;camera.rotation.y-=e.movementX*.002;camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x-e.movementY*.002,-1.5,1.5)});
function blocked(x,z){return walls.some(b=>Math.abs(x-b.x)<b.w/2+.32&&Math.abs(z-b.z)<b.d/2+.32)}
let last=performance.now();function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.04);last=now;// Secret rooftop dimension
if (basementActive) {
    updateBasement(dt);
    return;
}
if (roofActive) {

    if (now >= roofEnd) {

        roofActive = false;
        verticalVelocity = 0;

        switchLevel(1);

    } else {

        smilers.children.forEach((face, i) => {

            face.visible =
                Math.sin(now * 0.004 + i * 2) > -0.8;

        });

        renderer.render(roofScene, camera);
        return;
    }
}if(menu.hidden && !noclipping){let f=Number(keys.has('KeyW'))-Number(keys.has('KeyS')),s=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));const len=Math.hypot(f,s)||1;f/=len;s/=len;const a=camera.rotation.y;const dx=(s*Math.cos(a)-f*Math.sin(a))*3.5*dt,dz=(-s*Math.sin(a)-f*Math.cos(a))*3.5*dt;const p=camera.position;if(!blocked(p.x+dx,p.z))p.x+=dx;if(!blocked(p.x,p.z+dz))p.z+=dz;const chunk = getChunk(p.x, p.z);

document.querySelector('#pos').textContent =
    `X ${p.x.toFixed(1)} / Z ${p.z.toFixed(1)}
    | CHUNK ${chunk.x}, ${chunk.z}
    | LOADED: ${loadedChunks.size}`;}const activeChunk = getChunk(
    camera.position.x,
    camera.position.z
);

if (
    activeChunk.x !== previousChunk.x ||
    activeChunk.z !== previousChunk.z
) {
    updateChunks();
    previousChunk = activeChunk;
}light.position.set(camera.position.x,2.7+maintenanceGround(),camera.position.z);// Irregular fluorescent fluctuations
const unstable =
    Math.sin(now * 0.0007) > 0.97;

const targetBrightness =
    unstable ? 8 : 14;

light.intensity +=
    (targetBrightness - light.intensity) * 0.04;

lampMat.color.setScalar(
    light.intensity / 14

);;if (menu.hidden && !noclipping && currentLevel === 0) {
    updateEncounter(dt);


 if (bacteria.visible) {
    updateBacteria(dt);
    updateConsequences();
}
}
updateAnomalyInteraction();
if (menu.hidden && !noclipping && !caught) {
    updateJump(dt);
} else {
    verticalVelocity = 0;
camera.position.y = standingHeight + maintenanceGround();
}updateCrateInteraction();
updatePower(dt);
updateGarageSmiler(dt);
updateMaintenance();
updateAudio(dt, now);
animateBacteria(now);
renderer.render(scene,camera)}requestAnimationFrame(frame);addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
// BUILD 006B.1 — EMPLOYEE ACCESS

const employeeDoor = new THREE.Group();

const doorMetal = new THREE.MeshStandardMaterial({
    color: 0x555b5c,
    roughness: 0.8
});

function doorPart(w, h, d, x, y, z, mat) {

    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        mat
    );

    mesh.position.set(x, y, z);
    employeeDoor.add(mesh);

    return mesh;
}

// Supporting wall
doorPart(5, 3, 0.25,
    0, 1.5, -0.2, wallMat);

// Metal frame
doorPart(1.6, 2.6, 0.2,
    0, 1.3, 0, garageBlack);

// Metal door
doorPart(1.4, 2.4, 0.15,
    0, 1.2, 0.12, doorMetal);

// Door handle
doorPart(0.08, 0.25, 0.12,
    0.5, 1.1, 0.25, garageWhite);

// Employee sign
doorPart(1.2, 0.5, 0.03,
    0, 1.95, 0.21,
    garageSign("EMPLOYEE ONLY"));

// Keypad body
doorPart(0.35, 0.5, 0.15,
    1.1, 1.45, 0.1, garageBlack);

// Keypad display
doorPart(0.27, 0.09, 0.02,
    1.1, 1.62, 0.19,
    new THREE.MeshBasicMaterial({
        color: 0x339944
    }));

// Physical keypad buttons
for (let i = 0; i < 12; i++) {

    doorPart(0.065, 0.05, 0.03,
        1.01 + (i % 3) * 0.09,
        1.51 - Math.floor(i / 3) * 0.08,
        0.19,
        garageWhite
    );
}

employeeDoor.position.set(0, 0, -3);

scene.add(employeeDoor);

// Door and wall collision
const originalBlocked = blocked;

blocked = function(x, z) {

    if (currentLevel === 0 && Math.abs(x) < 2.82 &&
        Math.abs(z + 3) < 0.55) {
        return true;
    }

    return originalBlocked(x, z);
};
// EMPLOYEE KEYPAD INTERFACE

let employeeCode = "";
let keypadOpen = false;

const employeePanel = document.createElement('div');

employeePanel.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.85);
    z-index: 10000;
    display: none;
    align-items: center;
    justify-content: center;
    font-family: monospace;
    color: white;
`;

employeePanel.innerHTML = `
    <div style="
        background:#303536;
        padding:25px;
        width:280px;
        border:5px solid #555;
        border-radius:8px;
        text-align:center;
    ">

        <h2 style="color:#e5c34b">
            EMPLOYEE ONLY ACCESS
        </h2>

        <div style="
            background:#101b12;
            color:#8ce594;
            padding:15px;
            margin-bottom:15px;
        ">
            <p id="employeeMessage">
                ENTER ACCESS CODE
            </p>

            <h1 id="employeeDisplay">
                _ _ _ _
            </h1>
        </div>

        <div id="employeeNumbers" style="
            display:grid;
            grid-template-columns:repeat(3,1fr);
            gap:8px;
        "></div>

        <button id="closeEmployee"
            style="margin-top:15px;padding:10px;">
            CANCEL
        </button>

    </div>
`;

document.body.appendChild(employeePanel);

const employeeDisplay =
    document.querySelector('#employeeDisplay');

const employeeMessage =
    document.querySelector('#employeeMessage');

function closeEmployeePanel() {

    keypadOpen = false;
    employeePanel.style.display = 'none';

    keys.clear();

    renderer.domElement.requestPointerLock();
}

const accessCodes = {
    "7000": 0,
    "7001": 1,
    "7002": 2,
    "7003": 3
};

for (const number of [
    "1","2","3",
    "4","5","6",
    "7","8","9",
    "CLR","0","ENT"
]) {

    const button = document.createElement('button');

    button.textContent = number;

    button.style.cssText = `
        padding:16px;
        font-size:20px;
        background:#555b5c;
        color:white;
        border:2px solid #777;
        cursor:pointer;
    `;

    button.onclick = () => {

        if (number === "CLR") {

            employeeCode = "";
            employeeMessage.textContent =
                "ENTER ACCESS CODE";

        } else if (number === "ENT") {

            const destination =
                accessCodes[employeeCode];

            if (destination === undefined) {

                employeeMessage.textContent =
                    "ACCESS DENIED";

            } else if (!(destination in levelNames)) {

                employeeMessage.textContent =
                    "DESTINATION UNAVAILABLE";

            } else {

                verticalVelocity = 0;
                spacePresses = 0;

                switchLevel(destination);

                closeEmployeePanel();
            }

        } else {

            employeeCode =
                (employeeCode + number).slice(0, 4);
        }

        employeeDisplay.textContent =
            employeeCode.padEnd(4, "_")
                .split("").join(" ");
    };

    document.querySelector('#employeeNumbers')
        .appendChild(button);
}

document.querySelector('#closeEmployee')
    .onclick = closeEmployeePanel;
// EMPLOYEE DOOR INTERACTION

const employeePrompt = document.createElement('div');

employeePrompt.style.cssText = `
    position:fixed;
    bottom:18%;
    left:50%;
    transform:translateX(-50%);
    background:rgba(0,0,0,0.8);
    color:white;
    padding:12px 20px;
    font-family:monospace;
    z-index:25;
    pointer-events:none;
    display:none;
`;

employeePrompt.textContent = "[E] Use employee keypad";

document.body.appendChild(employeePrompt);

const employeeRay = new THREE.Raycaster();

employeeRay.far = 2.8;

function lookingAtEmployeeDoor() {
if (basementActive) return false;
if (currentLevel === 2) return false;
    if (!menu.hidden ||
        roofActive ||
        noclipping ||
        caught ||
        keypadOpen) return false;

    camera.updateMatrixWorld(true);

    employeeRay.setFromCamera(
        new THREE.Vector2(0, 0),
        camera
    );

    return employeeRay.intersectObject(
        employeeDoor, true
    ).length > 0;
}

function updateEmployeeDoor() {

    requestAnimationFrame(updateEmployeeDoor);

    employeePrompt.style.display =
        lookingAtEmployeeDoor()
            ? 'block'
            : 'none';
}

document.addEventListener('keydown', event => {

    if (event.code !== 'KeyE' ||
        event.repeat) return;

    if (!lookingAtEmployeeDoor()) return;

    keypadOpen = true;
    employeeCode = "";

    employeeDisplay.textContent = "_ _ _ _";

    employeeMessage.textContent =
        "ENTER ACCESS CODE";

    employeePanel.style.display = 'flex';

    keys.clear();

    document.exitPointerLock();
});

updateEmployeeDoor();
// BUILD 006C — Backpack interface

let inventoryOpen = false;

const inventoryPanel = document.createElement('div');

inventoryPanel.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.8);
    z-index: 10001;
    display: none;
    align-items: center;
    justify-content: center;
    font-family: monospace;
    color: white;
`;

inventoryPanel.innerHTML = `
    <div style="
        background:#202422;
        border:2px solid #606660;
        padding:25px;
        width:400px;
        max-width:85vw;
    ">

        <h1>INVENTORY</h1>

        <p>EXPLORATION SUPPLIES</p>

        <hr>

        <div id="inventoryItems"></div>

        <hr>

        <p id="inventoryTotal"></p>

        <button id="closeInventory">
            CLOSE BACKPACK
        </button>

        <p>[TAB] Toggle inventory</p>

    </div>
`;

document.body.appendChild(inventoryPanel);
function updateInventory() {
    const items = document.querySelector('#inventoryItems');
    items.innerHTML = "";
    let total = 0;

    for (const [item, quantity] of Object.entries(inventory)) {
        if (quantity === 0) continue;

        total += quantity;

        const row = document.createElement('div');

        row.style.cssText = `
            padding:15px;
            margin:8px 0;
            background:#303632;
            border:1px solid #505650;
            display:flex;
            justify-content:space-between;
        `;

        row.textContent =
            itemIcons[item] + " " + item + " ×" + quantity;

        const useButton = document.createElement("button");

        useButton.textContent =
            item === "Almond Water" ? "DRINK" :
            item === "Energy Bar" ? "EAT" : "REPLACE";

        useButton.onclick = () => useItem(item);

        row.appendChild(useButton);
        items.appendChild(row);
    }

    if (total === 0) {
        items.textContent = "BACKPACK EMPTY";
    }

    document.querySelector('#inventoryTotal')
        .textContent = "TOTAL ITEMS: " + total;
}

function openInventory() {

    inventoryOpen = true;

    keys.clear();

    updateInventory();

    inventoryPanel.style.display = 'flex';

    document.exitPointerLock();
}

function closeInventory() {

    inventoryOpen = false;

    inventoryPanel.style.display = 'none';

    keys.clear();

    renderer.domElement.requestPointerLock();
}

document.querySelector('#closeInventory')
    .onclick = closeInventory;

document.addEventListener('keydown', event => {

    if (event.code !== 'Tab') return;

    if (event.repeat ||
        keypadOpen ||
        roofActive ||
        noclipping ||
        caught) return;

    if (!inventoryOpen && !menu.hidden) return;

    event.preventDefault();

    if (inventoryOpen) {
        closeInventory();
    } else {
        openInventory();
    }
});

updateInventory();
// BUILD 006D — Survival HUD

const survivalHUD = document.createElement('div');

survivalHUD.style.cssText = `
    position:fixed;
    bottom:20px;
    left:20px;
    width:200px;
    padding:12px;
    background:rgba(0,0,0,0.65);
    color:white;
    font-family:monospace;
    z-index:20;
    pointer-events:none;
`;

document.body.appendChild(survivalHUD);

function updateSurvivalHUD() {

    function bar(name, value, color) {
        return `
        ${name}: ${Math.ceil(value)}%
        <div style="background:#333;height:6px;margin-bottom:8px">
            <div style="background:${color};
                        height:6px;width:${value}%">
            </div>
        </div>`;
    }

    survivalHUD.innerHTML =
        bar("HEALTH", health, "#58a765") +
        bar("HYDRATION", hydration, "#4488cc") +
        bar("HUNGER", hunger, "#cc9944") +
        bar("ENERGY", energy, "#ddcc44") +
        bar("BATTERY", battery, "#aaaaaa") +
        `<span style="color:#ff5555">${survivalWarning}</span>`;
}



updateSurvivalHUD();

setInterval(() => {

    if (!menu.hidden ||
        roofActive ||
        noclipping ||
        caught) return;

    hydration = Math.max(0, hydration - 0.5);

    updateSurvivalHUD();

}, 1000);
// BUILD 006F — Electrical blackouts

let blackout = false;
let powerTimer = 30;

const ambientLighting = scene.children.find(
    object => object.isHemisphereLight
);

function updatePower(dt) {

    if (currentLevel !== 1) {
        blackout = false;
        powerTimer = 30;
        ambientLighting.intensity = 1.6;
        return;
    }

    if (!menu.hidden || caught || roofActive) return;

    powerTimer -= dt;

    if (powerTimer <= 0) {

        blackout = !blackout;

        powerTimer = blackout
            ? 8 + Math.random() * 12
            : 30 + Math.random() * 40;
    }

    ambientLighting.intensity = blackout ? 0.015 : 1.6;

    if (blackout) {
        light.intensity = 0;
        lampMat.color.setHex(0x111111);
    }
}
setInterval(() => {

    if (!menu.hidden || caught || roofActive) return;

    if (flashlightOn) {

        battery = Math.max(0, battery - 0.5);

        if (battery === 0) {
            flashlightOn = false;
            flashlight.visible = false;

            flashlightIndicator.textContent =
                "[F] BATTERY EMPTY";
        }

        updateSurvivalHUD();
    }

}, 1000);
// BUILD 006G — Creepy Smilers

const creepyCanvas = document.createElement("canvas");
creepyCanvas.width = 512;
creepyCanvas.height = 512;

const ctxSmiler = creepyCanvas.getContext("2d");

ctxSmiler.fillStyle = "#d9dfcc";
ctxSmiler.shadowColor = "#ffffff";
ctxSmiler.shadowBlur = 12;

// Glowing eyes
ctxSmiler.beginPath();
ctxSmiler.ellipse(150,180,17,11,-0.2,0,Math.PI*2);
ctxSmiler.ellipse(350,174,15,12,0.2,0,Math.PI*2);
ctxSmiler.fill();

// Unnatural grin
for (let i = 0; i < 23; i++) {
    const x = 85 + i * 15;
    const y = 260 + Math.sin(i / 22 * Math.PI) * 85;

    ctxSmiler.beginPath();
    ctxSmiler.ellipse(x,y,6,10,0,0,Math.PI*2);
    ctxSmiler.fill();
}

const creepyMaterial = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(creepyCanvas),
    transparent: true,
    fog: false
});

const garageSmiler = new THREE.Sprite(creepyMaterial);

garageSmiler.scale.set(1.8,1.8,1);
garageSmiler.visible = false;

scene.add(garageSmiler);

let smilerTimer = 3;
let smilerAggression = 0;

function updateGarageSmiler(dt) {

    if (currentLevel !== 1 || !blackout) {
        garageSmiler.visible = false;
        smilerAggression = 0;
        smilerTimer = 3;
        return;
    }

    if (!menu.hidden || caught || roofActive || noclipping) return;

    if (!garageSmiler.visible) {

        smilerTimer -= dt;

        if (smilerTimer > 0) return;

        const angle = Math.random() * Math.PI * 2;
        const distance = 9 + Math.random() * 7;

        const x = camera.position.x + Math.sin(angle)*distance;
        const z = camera.position.z + Math.cos(angle)*distance;

        if (blocked(x,z)) {
            smilerTimer = 0.5;
            return;
        }

        garageSmiler.position.set(x,1.8,z);
        garageSmiler.visible = true;
    }

    const direction = garageSmiler.position.clone()
        .sub(camera.position);

    const distance = direction.length();

    direction.normalize();

    const view = new THREE.Vector3();
    camera.getWorldDirection(view);

    const watching = view.dot(direction) > 0.85;

    const moving = ["KeyW","KeyA","KeyS","KeyD"]
        .some(key => keys.has(key));

    if (flashlightOn) {
        smilerAggression += dt * 0.8;
    }

    if (!watching && moving) {
        smilerAggression += dt * 0.6;
    }

    if (watching && !flashlightOn) {
        smilerAggression -= dt * 0.4;
    }

    smilerAggression = Math.max(
        0, Math.min(4,smilerAggression)
    );

    creepyMaterial.opacity =
        0.75 + Math.sin(performance.now()*0.003)*0.2;

    if (smilerAggression > 1.5) {

        const speed = smilerAggression * 0.65;

        const x = garageSmiler.position.x
            - direction.x * speed * dt;

        const z = garageSmiler.position.z
            - direction.z * speed * dt;

        if (!blocked(x,z)) {
            garageSmiler.position.x = x;
            garageSmiler.position.z = z;
        }
    }

    if (distance < 1.5) {

        garageSmiler.visible = false;
        caught = true;
        encounterCount++;

        document.exitPointerLock();

        encounterScreen.style.display = "flex";

        document.querySelector("#encounterCount")
            .textContent = "SIGNAL INTERRUPTED — ENTITY 003";
    }
}
// BUILD 006H.1 — Maintenance access

function maintenanceGround() {

    if (currentLevel !== 1) return 0;

    const {x,z} = camera.position;

    if (x>=4 && x<=8 && z>=4 && z<=12) {
        return -(z-4)/4;
    }

    if (x>=4 && x<=11 && z>=12 && z<=16) {
        return -2;
    }

    return 0;
}

const maintenanceGate = new THREE.Group();

function gatePart(w,h,d,x,y,z,mat) {

    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w,h,d),
        mat
    );

    mesh.position.set(x,y,z);

    maintenanceGate.add(mesh);

    return mesh;
}

// Metal gate bars
for (let x=-1.85; x<=1.86; x+=.25) {

    gatePart(
        .055,2.65,.08,
        x,1.325,0,
        garagePipe
    );
}

// Horizontal supports
for (const y of [.08,1.25,2.6]) {

    gatePart(
        4,.12,.12,
        0,y,0,
        garagePipe
    );
}

// Maintenance sign
gatePart(
    2.6,.48,.1,
    0,2.05,0,
    garageSign("MAINTENANCE")
);

scene.add(maintenanceGate);

const gatePrompt = document.createElement("div");

gatePrompt.style.cssText = `
    position: fixed;
    bottom: 18%;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0,0,0,.8);
    color: white;
    padding: 12px 20px;
    font-family: monospace;
    z-index: 26;
    display: none;
    pointer-events: none;
`;

document.body.appendChild(gatePrompt);

const gateRay = new THREE.Raycaster();

gateRay.far = 2.8;

// Gate collisions

const beforeGateBlocked = blocked;

blocked = function(x,z) {

    if (currentLevel === 1 && (
        (Math.abs(x-6)<2.32 &&
         Math.abs(z-16)<.4) ||

        (Math.abs(x-11)<.45 &&
         Math.abs(z-14)<2.3)
    )) {
        return true;
    }

    if (currentLevel === 2 &&
        Math.abs(x)<2.32 &&
        Math.abs(z-2)<.4) {

        return true;
    }

    return beforeGateBlocked(x,z);
};

function lookingAtGate() {
if (basementActive) return false;
    if (
        currentLevel === 0 ||
        !menu.hidden ||
        caught ||
        noclipping ||
        roofActive
    ) return false;

    camera.updateMatrixWorld(true);
    maintenanceGate.updateMatrixWorld(true);

    gateRay.setFromCamera(
        new THREE.Vector2(0,0),
        camera
    );

    return gateRay.intersectObject(
        maintenanceGate,true
    ).length > 0;
}

function updateMaintenance() {

    employeeDoor.visible = currentLevel !== 2;

    if (currentLevel === 1) {

        // Employee door in the side passage
        employeeDoor.position.set(11,-2,14);
        employeeDoor.rotation.y = -Math.PI/2;

    } else {

        employeeDoor.position.set(0,0,-3);
        employeeDoor.rotation.y = 0;
    }

    maintenanceGate.visible =
        currentLevel === 1 ||
        currentLevel === 2;

    if (currentLevel === 1) {

        maintenanceGate.position.set(6,-2,16);

    } else {

        maintenanceGate.position.set(0,0,2);
    }

    gatePrompt.style.display =
        lookingAtGate() ? "block" : "none";

    gatePrompt.textContent =
        currentLevel === 1
        ? "[E] Open maintenance gate"
        : "[E] Return to Level 1";
}

// Two-way transition cutscene

document.addEventListener("keydown", event => {

    if (
        event.code !== "KeyE" ||
        event.repeat ||
        !lookingAtGate()
    ) return;

    const destination =
        currentLevel === 1 ? 2 : 1;

    noclipping = true;
    keys.clear();

    gatePrompt.style.display = "none";

    noclipScreen.textContent = "";
    noclipScreen.style.opacity = "1";

    setTimeout(() => {

        switchLevel(destination);

        verticalVelocity = 0;

        if (destination === 1) {

            camera.position.set(6,-.35,14);
            camera.rotation.set(0,0,0);

        } else {

            camera.position.set(0,1.65,0);
            camera.rotation.set(0,0,0);
        }

        updateChunks();

        previousChunk = getChunk(
            camera.position.x,
            camera.position.z
        );

        updateMaintenance();

    },1100);

    setTimeout(() => {

        noclipScreen.style.opacity = "0";

    },1600);

    setTimeout(() => {

        noclipping = false;
        keys.clear();

    },2600);
});

updateMaintenance();

 // BUILD 007B.1 — THE BASEMENT



const basementScene = new THREE.Scene();

basementScene.background = new THREE.Color(0x292722);

basementScene.add(
    new THREE.AmbientLight(0xffe8cc, 0.65)
);

const basementLight = new THREE.PointLight(
    0xffdfad, 25, 15
);

basementLight.position.set(0, 2.7, 0);
basementScene.add(basementLight);

// Basement materials

const basementWall = new THREE.MeshStandardMaterial({
    color: 0x99958a,
    roughness: 1
});

const basementFloor = new THREE.MeshStandardMaterial({
    color: 0x65645f,
    roughness: 1
});

const cardboard = new THREE.MeshStandardMaterial({
    color: 0x997449,
    roughness: 1
});

const packingTape = new THREE.MeshStandardMaterial({
    color: 0xbda174
});

const shelfMetal = new THREE.MeshStandardMaterial({
    color: 0x424746
});

const basementWood = new THREE.MeshStandardMaterial({
    color: 0x705039
});

const basementColliders = [];

function basementBox(w,h,d,x,y,z,material,solid=false) {

    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w,h,d),
        material
    );

    mesh.position.set(x,y,z);

    basementScene.add(mesh);

    if (solid) {
        basementColliders.push({x,z,w,d});
    }

    return mesh;
}

// Floor and ceiling

basementBox(8,.2,10,0,-.1,0,basementFloor);
basementBox(8,.2,10,0,3.1,0,basementWall);

// Four walls

basementBox(.2,3,10,-4,1.5,0,basementWall,true);
basementBox(.2,3,10,4,1.5,0,basementWall,true);

basementBox(8,3,.2,0,1.5,-5,basementWall,true);
basementBox(8,3,.2,0,1.5,5,basementWall,true);

// Wooden basement door

basementBox(1.1,2.2,.12,2.5,1.1,4.85,basementWood);

basementBox(.1,.1,.12,2.85,1.05,4.72,shelfMetal);

// Ceiling light

basementBox(
    .7,.12,.4,
    0,2.9,0,
    new THREE.MeshBasicMaterial({
        color: 0xffe8bb
    })
);

// Metal storage shelves

for (const side of [-1,1]) {

    const x = side * 3.25;

    for (const y of [.3,1.1,1.9]) {

        basementBox(
            1.1,.08,3.5,
            x,y,-2.5,
            shelfMetal
        );
    }

    for (const dx of [-.5,.5]) {

        for (const dz of [-1.7,1.7]) {

            basementBox(
                .07,2.3,.07,
                x+dx,1.15,-2.5+dz,
                shelfMetal
            );
        }
    }

    basementColliders.push({
        x:x,
        z:-2.5,
        w:1.1,
        d:3.5
    });
}

// Cardboard storage boxes

const movableBoxes = [];

function storageBox(x,y,z,w,h,d,solid=false) {

    const group = new THREE.Group();

    const box = new THREE.Mesh(
        new THREE.BoxGeometry(w,h,d),
        cardboard
    );

    box.position.y = h/2;
    group.add(box);

    const tape = new THREE.Mesh(
        new THREE.BoxGeometry(.09,.005,d),
        packingTape
    );

    tape.position.y = h+.003;
    group.add(tape);

    group.position.set(x,y,z);

    basementScene.add(group);

    const collider = {x,z,w,d};

    if (solid) {
        basementColliders.push(collider);
    }

    movableBoxes.push({
        group,
        collider,
        solid,
        w,h,d
    });

    return group;
}

// Boxes on shelves

for (const side of [-1,1]) {

    for (const y of [.34,1.14,1.94]) {

        for (const z of [-3.6,-2.5,-1.4]) {

            storageBox(
                side*3.25,y,z,
                .7,.5,.8
            );
        }
    }
}

// Boxes on the floor

storageBox(-2.7,0,2,.8,.65,.7,true);
storageBox(-2.7,.65,2,.65,.5,.6);

storageBox(-2.7,0,3,.9,.7,.8,true);
storageBox(2.8,0,1,.7,.6,.8,true);

storageBox(0,0,-4,.8,.7,.8,true);
storageBox(1,0,-4,.9,.6,.8,true);

// Objective display

const basementObjective = document.createElement("div");

basementObjective.style.cssText = `
    position:fixed;
    top:70px;
    left:20px;
    color:white;
    background:rgba(0,0,0,.5);
    padding:12px 18px;
    font:14px monospace;
    z-index:25;
    pointer-events:none;
`;

basementObjective.textContent =
    "OBJECTIVE: Clean out the storage room.";

document.body.appendChild(basementObjective);

// Basement collision detection

function basementBlocked(x,z) {

    return basementColliders.some(b =>
        Math.abs(x-b.x) < b.w/2+.32 &&
        Math.abs(z-b.z) < b.d/2+.32
    );
}

// Basement movement

function updateBasement(dt) {

    if (menu.hidden) {

        let f = Number(keys.has("KeyW"))
              - Number(keys.has("KeyS"));

        let s = Number(keys.has("KeyD"))
              - Number(keys.has("KeyA"));

        const len = Math.hypot(f,s) || 1;

        f /= len;
        s /= len;

        const a = camera.rotation.y;

        const dx =
            (s*Math.cos(a)-f*Math.sin(a))*3*dt;

        const dz =
            (-s*Math.sin(a)-f*Math.cos(a))*3*dt;

        const p = camera.position;

        if (!basementBlocked(p.x+dx,p.z)) {
            p.x += dx;
        }

        if (!basementBlocked(p.x,p.z+dz)) {
            p.z += dz;
        }
    }

    camera.position.y = 1.65;
updateBasementBoxes();
    renderer.render(basementScene,camera);
}

// Start in the basement

camera.position.set(0,1.65,3);
camera.rotation.set(0,0,0);

document.querySelector("#hud").textContent =
    "HOME — BASEMENT STORAGE ROOM";

survivalHUD.style.display = "none";
flashlightIndicator.style.display = "none";

// Temporary development shortcut

document.addEventListener("keydown",event=>{

    if (event.code !== "KeyP" ||
        !basementActive ||
        !menu.hidden) return;

    basementActive = false;

    basementObjective.style.display = "none";
    survivalHUD.style.display = "block";
    flashlightIndicator.style.display = "block";

    keys.clear();

    switchLevel(0);
});
// Disable Backrooms controls during the prologue

window.addEventListener("keydown",event=>{

    if (!basementActive) return;

    if (["KeyF","Tab","Space"].includes(event.code)) {

        event.preventDefault();
        event.stopImmediatePropagation();

    }

},true);

// BUILD 007B.2 — Moving boxes

let carriedBox = null;
let targetedBox = null;

const basementRay = new THREE.Raycaster();
basementRay.far = 2.5;

const carryDirection = new THREE.Vector3();

const boxPrompt = document.createElement("div");

boxPrompt.style.cssText = `
    position:fixed;
    bottom:18%;
    left:50%;
    transform:translateX(-50%);
    background:rgba(0,0,0,.7);
    color:white;
    padding:12px 20px;
    font:14px monospace;
    z-index:30;
    pointer-events:none;
    display:none;
`;

document.body.appendChild(boxPrompt);

function updateBasementBoxes() {

    boxPrompt.style.display = "none";
    targetedBox = null;

    if (!basementActive || !menu.hidden) return;

    // Carry the selected box

    if (carriedBox) {

        camera.getWorldDirection(carryDirection);

        carryDirection.y = 0;
        carryDirection.normalize();

        carriedBox.group.position.set(
            camera.position.x + carryDirection.x * 1.1,
            .75,
            camera.position.z + carryDirection.z * 1.1
        );

        carriedBox.group.rotation.y = camera.rotation.y;

        boxPrompt.textContent = "[E] Put down box";
        boxPrompt.style.display = "block";

        return;
    }

    // Detect the box the player is looking at

    camera.updateMatrixWorld(true);
    basementScene.updateMatrixWorld(true);

    basementRay.setFromCamera(
        new THREE.Vector2(0,0),
        camera
    );

    const hits = basementRay.intersectObjects(
        basementScene.children,
        true
    );

    if (!hits.length) return;

    let object = hits[0].object;

    while (object) {

        targetedBox = movableBoxes.find(
            item => item.group === object
        ) || null;

        if (targetedBox) break;

        object = object.parent;
    }

    if (targetedBox) {

        boxPrompt.textContent = "[E] Pick up box";
        boxPrompt.style.display = "block";
    }
}

// Pick up and put down boxes

window.addEventListener("keydown", event => {

    if (!basementActive || event.code !== "KeyE") return;

    event.preventDefault();
    event.stopImmediatePropagation();

    if (event.repeat || !menu.hidden) return;

    if (carriedBox) {

        const p = carriedBox.group.position;

        // Prevent placing boxes inside walls or furniture

        const obstructed = basementColliders.some(b =>
            Math.abs(p.x-b.x) <
                (b.w+carriedBox.w)/2+.05 &&
            Math.abs(p.z-b.z) <
                (b.d+carriedBox.d)/2+.05
        );

        if (obstructed) return;

        p.y = 0;

        carriedBox.group.rotation.y = 0;

        carriedBox.collider.x = p.x;
        carriedBox.collider.z = p.z;

        basementColliders.push(
            carriedBox.collider
        );

        carriedBox.solid = true;

        carriedBox = null;

        return;
    }

    if (!targetedBox) return;

    carriedBox = targetedBox;

    const index = basementColliders.indexOf(
        carriedBox.collider
    );

    if (index !== -1) {

        basementColliders.splice(index,1);
    }

    carriedBox.solid = false;

    targetedBox = null;

},true);

// BUILD 007B.4A — THE PROTAGONIST

const protagonist = new THREE.Group();

basementScene.add(protagonist);

// Character materials

const humanSkin = new THREE.MeshStandardMaterial({
    color: 0xcda486,
    roughness: .85
});

const humanShirt = new THREE.MeshStandardMaterial({
    color: 0x626b70,
    roughness: 1
});

const humanJeans = new THREE.MeshStandardMaterial({
    color: 0x354e6e,
    roughness: 1
});

const humanShoes = new THREE.MeshStandardMaterial({
    color: 0x292929,
    roughness: .8
});

const humanSoles = new THREE.MeshStandardMaterial({
    color: 0xc9c7bf
});

const humanHair = new THREE.MeshStandardMaterial({
    color: 0x45362c,
    roughness: 1
});

// Body part creation

function humanPart(parent,geometry,material,x,y,z) {

    const mesh = new THREE.Mesh(
        geometry,
        material
    );

    mesh.position.set(x,y,z);

    parent.add(mesh);

    return mesh;
}

// Movable joints

function humanJoint(parent,x,y,z) {

    const joint = new THREE.Group();

    joint.position.set(x,y,z);

    parent.add(joint);

    return joint;
}

// Pelvis

const humanPelvis = humanJoint(
    protagonist,0,.93,0
);

humanPart(
    humanPelvis,
    new THREE.BoxGeometry(.32,.20,.22),
    humanJeans,
    0,0,0
);

// Torso

const humanTorso = humanJoint(
    humanPelvis,0,.10,0
);

humanPart(
    humanTorso,
    new THREE.CylinderGeometry(.23,.17,.43,12),
    humanShirt,
    0,.215,0
).scale.z = .65;

// Neck

humanPart(
    humanTorso,
    new THREE.CylinderGeometry(.065,.075,.12,12),
    humanSkin,
    0,.47,0
);

// Head

const humanHead = humanJoint(
    humanTorso,0,.60,0
);

humanPart(
    humanHead,
    new THREE.SphereGeometry(.135,16,12),
    humanSkin,
    0,0,0
).scale.set(.85,1.15,.9);

// Hair

humanPart(
    humanHead,
    new THREE.SphereGeometry(
        .139,16,12,
        0,Math.PI*2,
        0,Math.PI*.48
    ),
    humanHair,
    0,.025,0
).scale.set(.88,1.1,.94);

// Eyes

const humanEye = new THREE.MeshStandardMaterial({
    color: 0x302b27
});

for (const side of [-1,1]) {

    humanPart(
        humanHead,
        new THREE.SphereGeometry(.012,8,8),
        humanEye,
        side*.043,.015,.112
    );
}

// Nose

humanPart(
    humanHead,
    new THREE.SphereGeometry(.025,8,8),
    humanSkin,
    0,-.015,.12
).scale.set(.7,1,.9);

// Arms

function createHumanArm(side) {

    const shoulder = humanJoint(
        humanTorso,side*.235,.37,0
    );

    // T-shirt sleeve

    humanPart(
        shoulder,
        new THREE.CylinderGeometry(.085,.075,.17,12),
        humanShirt,
        0,-.065,0
    );

    // Upper arm

    humanPart(
        shoulder,
        new THREE.CylinderGeometry(.06,.05,.15,12),
        humanSkin,
        0,-.205,0
    );

    // Elbow

    const elbow = humanJoint(
        shoulder,0,-.28,0
    );

    // Forearm

    humanPart(
        elbow,
        new THREE.CylinderGeometry(.052,.037,.25,12),
        humanSkin,
        0,-.125,0
    );

    // Hand

    const hand = humanJoint(
        elbow,0,-.28,0
    );

    humanPart(
        hand,
        new THREE.SphereGeometry(.06,12,10),
        humanSkin,
        0,-.015,0
    ).scale.set(.65,1.25,.55);

    // Relaxed arm position

    shoulder.rotation.z = side*.12;

    return {shoulder,elbow,hand};
}

const humanLeftArm = createHumanArm(-1);
const humanRightArm = createHumanArm(1);

// Legs

function createHumanLeg(side) {

    const hip = humanJoint(
        humanPelvis,side*.095,-.08,0
    );

    // Thigh

    humanPart(
        hip,
        new THREE.CylinderGeometry(.095,.075,.40,12),
        humanJeans,
        0,-.20,0
    );

    // Knee

    const knee = humanJoint(
        hip,0,-.40,0
    );

    // Lower leg

    humanPart(
        knee,
        new THREE.CylinderGeometry(.075,.06,.35,12),
        humanJeans,
        0,-.175,0
    );

    // Foot

    const foot = humanJoint(
        knee,0,-.35,0
    );

    humanPart(
        foot,
        new THREE.BoxGeometry(.145,.075,.25),
        humanShoes,
        0,-.045,.055
    );

    humanPart(
        foot,
        new THREE.BoxGeometry(.15,.025,.255),
        humanSoles,
        0,-.085,.055
    );

    return {hip,knee,foot};
}

const humanLeftLeg = createHumanLeg(-1);
const humanRightLeg = createHumanLeg(1);

// Temporary display position

protagonist.position.set(0,0,0);
protagonist.rotation.y = 0;

// END BUILD 007B.4A
// BUILD 007B.4A.3 — Imported protagonist

const humanLoader = new GLTFLoader();

let importedHuman = null;
let humanMixer = null;
let humanAnimations = [];

humanLoader.load(

    "models/protagonist.glb",

    function(gltf) {

        importedHuman = gltf.scene;

        // Automatically resize the character

        const bounds = new THREE.Box3()
            .setFromObject(importedHuman);

        const size = bounds.getSize(
            new THREE.Vector3()
        );

        importedHuman.scale.setScalar(
            1.8 / size.y
        );

        // Align feet with the floor

        bounds.setFromObject(importedHuman);

        importedHuman.position.y = -bounds.min.y;

        // Add character to basement

        basementScene.add(importedHuman);

        // Hide the old mannequin

        protagonist.visible = false;

        // Prepare animations

        humanMixer = new THREE.AnimationMixer(
            importedHuman
        );

        humanAnimations = gltf.animations;

        console.log("PROTAGONIST LOADED!");

        console.log(
            "Available animations:",
            humanAnimations.map(a => a.name)
        );

    },

    undefined,

    function(error) {

        console.error(
            "Protagonist failed to load:",
            error
        );

    }

);

// END BUILD 007B.4A.3
