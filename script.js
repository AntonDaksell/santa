const svg = document.querySelector('svg');
const characterBody = document.querySelector('.character-body');
let timer;

svg.classList.add('hand-drawn');

// =========================================
// CROSS-BROWSER SVG PATH MORPHING (Safari + Chrome)
// =========================================
const mouthEl = document.querySelector('.mouth');

const PATHS = {
    mouth: {
        normal:  "M 280 445 C 280 432, 420 432, 420 445 C 420 458, 280 458, 280 445 Z",
        grimace: "M 322 445 C 335 434, 365 434, 378 445 C 365 456, 335 456, 322 445 Z",
        shocked: "M 280 445 C 280 370, 420 370, 420 445 C 420 520, 280 520, 280 445 Z",
        yawning: "M 310 445 C 310 370, 390 370, 390 445 C 390 520, 310 520, 310 445 Z"
    }
};

const morphAnimations = new WeakMap();

let shakeAnim = null;

function triggerShake() {
    if (!characterBody) return;
    if (shakeAnim) {
        shakeAnim.cancel(); // Avbryter pågående skakning direkt vid spam-klick
    }

    shakeAnim = characterBody.animate([
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(-3deg)' },
        { transform: 'rotate(3deg)' },
        { transform: 'rotate(-3deg)' },
        { transform: 'rotate(3deg)' },
        { transform: 'rotate(-2deg)' },
        { transform: 'rotate(2deg)' },
        { transform: 'rotate(0deg)' }
    ], {
        duration: 600,
        easing: 'ease-in-out'
    });
}

function morphPath(element, targetPath, duration = 350) {
    if (!element) return;
    if (morphAnimations.has(element)) {
        cancelAnimationFrame(morphAnimations.get(element));
    }

    const currentPath = element.getAttribute('d') || targetPath;
    const numRegex = /-?\d*\.?\d+/g;
    const startNums = currentPath.match(numRegex).map(Number);
    const endNums = targetPath.match(numRegex).map(Number);
    const templateParts = targetPath.split(numRegex);

    if (startNums.length !== endNums.length) {
        element.setAttribute('d', targetPath);
        return;
    }

    const startTime = performance.now();

    function step(now) {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        const ease = 1 - Math.pow(1 - t, 3);

        let result = templateParts[0];
        for (let i = 0; i < endNums.length; i++) {
            const val = startNums[i] + (endNums[i] - startNums[i]) * ease;
            result += val.toFixed(2) + templateParts[i + 1];
        }

        element.setAttribute('d', result);

        if (t < 1) {
            morphAnimations.set(element, requestAnimationFrame(step));
        }
    }

    morphAnimations.set(element, requestAnimationFrame(step));
}

// =========================================
// FACIAL EXPRESSIONS (Shocked / Yawning)
// =========================================
const leftEye = document.getElementById('left-eye');
const rightEye = document.getElementById('right-eye');
const leftBrow = document.getElementById('left-brow');
const rightBrow = document.getElementById('right-brow');
const pokeHint = document.querySelector('.poke-hint');

function showExpression(expression, duration) {
    clearTimeout(timer);
    stopIdleGaze();

    svg.classList.remove('yawning', 'shocked');
    if (expression) {
        svg.classList.add(expression);
    }

    morphPath(mouthEl, PATHS.mouth[expression] || PATHS.mouth.normal, 350);

    if (expression === 'shocked') {
        eyes.forEach(eye => {
            eye.iris.classList.remove('returning');
            eye.iris.style.transform = 'translate(0px, 0px)';
        });
    }

    timer = setTimeout(() => {
        svg.classList.remove(expression);
        const isEyeClosed = leftEye.classList.contains('closed') || rightEye.classList.contains('closed');
        morphPath(mouthEl, isEyeClosed ? PATHS.mouth.grimace : PATHS.mouth.normal, 350);
        scheduleIdleGaze();
    }, duration);
}

// =========================================
// EYE POKE INTERACTION
// =========================================
const pokedHint = '<strong>WHAT ARE YOU DOING?!</strong> I TOLD YOU NOT TO POKE HIM!';
const bothEyesHint = '<strong>BOTH EYES?!</strong> ARE YOU OUT OF YOUR MIND?!';

const timers = {
    left: { open: null, white: null },
    right: { open: null, white: null }
};

function pokeEye(clickedEye, otherEye, clickedBrow, otherBrow, clickedKey, otherKey) {
    if (svg.classList.contains('yawning') || svg.classList.contains('shocked')) {
        return;
    }
    stopIdleGaze();
    triggerShake();
    clearTimeout(timers[clickedKey].open);
    clearTimeout(timers[clickedKey].white);
    clickedEye.classList.remove('squinting');

    clickedEye.classList.add('poked', 'closed');
    clickedBrow.classList.add('lowered');
    if (!svg.classList.contains('shocked') && !svg.classList.contains('yawning')) {
        morphPath(mouthEl, PATHS.mouth.grimace, 200);
    }

    if (otherEye.classList.contains('closed')) {
        pokeHint.innerHTML = bothEyesHint;
        clearTimeout(timers[otherKey].open);
        clearTimeout(timers[otherKey].white);

        timers[otherKey].open = setTimeout(() => {
            otherEye.classList.remove('closed');
            otherBrow.classList.remove('lowered');

            if (!clickedEye.classList.contains('closed') && !svg.classList.contains('shocked') && !svg.classList.contains('yawning')) {
                morphPath(mouthEl, PATHS.mouth.normal, 300);
            }

            timers[otherKey].white = setTimeout(() => {
                otherEye.classList.remove('poked');
            }, 3300);
        }, 1200);

    } else {
        if (pokeHint.innerHTML !== bothEyesHint) {
            pokeHint.innerHTML = pokedHint;
        }
        otherEye.classList.add('squinting');
    }

    timers[clickedKey].open = setTimeout(() => {
        clickedEye.classList.remove('closed');
        clickedBrow.classList.remove('lowered');
        otherEye.classList.remove('squinting');

        if (!otherEye.classList.contains('closed') && !svg.classList.contains('shocked') && !svg.classList.contains('yawning')) {
            morphPath(mouthEl, PATHS.mouth.normal, 300);
        }

        scheduleIdleGaze();

        timers[clickedKey].white = setTimeout(() => {
            clickedEye.classList.remove('poked');
        }, 3300);
    }, 1200);
}

leftEye.addEventListener('click', () => pokeEye(leftEye, rightEye, leftBrow, rightBrow, 'left', 'right'));
rightEye.addEventListener('click', () => pokeEye(rightEye, leftEye, rightBrow, leftBrow, 'right', 'left'));

// =========================================
// GAZE TRACKING (Mouse, Touch & Idle)
// =========================================
const eyes = [
    {
        group: document.getElementById('left-eye'),
        iris: document.querySelector('#left-eye .iris-and-pupil')
    },
    {
        group: document.getElementById('right-eye'),
        iris: document.querySelector('#right-eye .iris-and-pupil')
    }
];

const maxDistance = 40;
let idleStartTimer = null;
let idleMoveTimer = null;

function updateGaze(clientX, clientY) {
    stopIdleGaze();
    scheduleIdleGaze();

    if (svg.classList.contains('shocked')) {
        eyes.forEach(eye => {
            eye.iris.classList.remove('returning');
            eye.iris.style.transform = 'translate(0px, 0px)';
        });
        return;
    }

    eyes.forEach(eye => {
        eye.iris.classList.remove('returning');

        const rect = eye.group.getBoundingClientRect();
        const eyeCenterX = rect.left + rect.width / 2;
        const eyeCenterY = rect.top + rect.height / 2;

        const deltaX = clientX - eyeCenterX;
        const deltaY = clientY - eyeCenterY;

        const angle = Math.atan2(deltaY, deltaX);
        const distance = Math.min(maxDistance, Math.hypot(deltaX, deltaY) * .25);

        const moveX = Math.cos(angle) * distance;
        const moveY = Math.sin(angle) * distance;

        eye.iris.style.transform = `translate(${moveX}px, ${moveY}px)`;
    });
}

function resetGaze() {
    eyes.forEach(eye => {
        eye.iris.classList.add('returning');
        eye.iris.style.transform = 'translate(0px, 0px)';
    });
    scheduleIdleGaze();
}

// =========================================
// IDLE GAZE (När skärmen är orörd)
// =========================================
function stopIdleGaze() {
    clearTimeout(idleStartTimer);
    clearTimeout(idleMoveTimer);
}

function scheduleIdleGaze(delay = 2500) {
    clearTimeout(idleStartTimer);
    idleStartTimer = setTimeout(runIdleLook, delay);
}

function runIdleLook() {
    // Vänta om tomten gäspar, är chockad eller blundar
    if (
        svg.classList.contains('shocked') ||
        svg.classList.contains('yawning') ||
        leftEye.classList.contains('closed') ||
        rightEye.classList.contains('closed')
    ) {
        scheduleIdleGaze(1500);
        return;
    }

    // 35 % chans att han bara tittar rakt fram igen, annars väljer han en slumpmässig punkt
    const lookCenter = Math.random() < .2;
    let moveX = 0;
    let moveY = 0;

    if (!lookCenter) {
        const angle = Math.random() * Math.PI * 2;
        const distance = 14 + Math.random() * 22; // Lagom nyfiken blick (14-36 px)
        moveX = Math.cos(angle) * distance;
        moveY = Math.sin(angle) * distance;
    }

    // Använd 'returning'-klassen för en mjuk, naturlig ögonrörelse
    eyes.forEach(eye => {
        eye.iris.classList.add('returning');
        eye.iris.style.transform = `translate(${moveX.toFixed(1)}px, ${moveY.toFixed(1)}px)`;
    });

    // Håll blicken i 1,2 till 2,8 sekunder innan nästa rörelse
    const nextPause = 1200 + Math.random() * 1600;
    idleMoveTimer = setTimeout(runIdleLook, nextPause);
}

// Starta idle-schemat direkt när sidan laddas
scheduleIdleGaze(1500);

// Lyssna på både mus och pekskärm
window.addEventListener('mousemove', (event) => updateGaze(event.clientX, event.clientY));
document.addEventListener('mouseleave', resetGaze);

window.addEventListener('touchstart', (event) => {
    if (event.touches.length > 0) {
        updateGaze(event.touches[0].clientX, event.touches[0].clientY);
    }
}, { passive: true });

window.addEventListener('touchmove', (event) => {
    if (event.touches.length > 0) {
        updateGaze(event.touches[0].clientX, event.touches[0].clientY);
    }
}, { passive: true });

window.addEventListener('touchend', resetGaze);